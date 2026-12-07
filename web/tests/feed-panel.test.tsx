import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FeedPanel } from '../src/ui/feed-panel';
import { SegmentBar } from '../src/ui/segment-bar';

// VM-004-FR-034 (T030): the bottom-panel list. IntersectionObserver is replaced by one the test triggers, so "the user
// reached the end" is exact.

type Row = { id: string; name: string };
let observed: { callback: IntersectionObserverCallback; disconnected: boolean }[] = [];

class FakeObserver {
  entry: { callback: IntersectionObserverCallback; disconnected: boolean };
  constructor(callback: IntersectionObserverCallback) {
    this.entry = { callback, disconnected: false };
    observed.push(this.entry);
  }
  observe() {}
  disconnect() { this.entry.disconnected = true; }
  unobserve() {}
  takeRecords() { return []; }
}

// The panel creates its end-of-list watcher in an effect just after a page renders, so wait for a live one before
// firing it: firing as soon as the rows appear raced that effect under load (2 in 30 runs, 2026-12-07).
async function reachEnd() {
  let live: (typeof observed)[number] | undefined;
  await waitFor(() => {
    live = observed.filter((entry) => !entry.disconnected).pop();
    expect(live).toBeDefined();
  });
  act(() => live!.callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));
}

function pages(responses: (() => { items: Row[]; next_cursor: string | null } | Error)[]) {
  const calls: string[] = [];
  const fetch = vi.fn(async (input: RequestInfo) => {
    calls.push(String(input));
    const next = responses.shift()!();
    if (next instanceof Error) return { ok: false, status: 500, headers: { get: () => 'application/json' }, json: async () => ({ message: 'Server error' }) };
    return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => next };
  });
  vi.stubGlobal('fetch', fetch);
  return calls;
}

const rows = (from: number, count: number) => Array.from({ length: count }, (_, index) => ({ id: `r${from + index}`, name: `Row ${from + index}` }));

function panel() {
  return render(
    <FeedPanel<Row>
      id="test-feed"
      title="Recent activity"
      url="/api/dashboard/feeds/activity"
      empty="Nothing has been recorded yet."
      rowKey={(row) => row.id}
      renderRows={(list) => <ul>{list.map((row) => <li key={row.id}><a href="#">{row.name}</a></li>)}</ul>}
    />,
  );
}

beforeEach(() => {
  observed = [];
  vi.stubGlobal('IntersectionObserver', FakeObserver);
});

describe('feed panel (VM-004-FR-034, T030)', () => {
  it('loads the next page by cursor when the end is reached, appends it, and says when everything is shown', async () => {
    const calls = pages([() => ({ items: rows(1, 10), next_cursor: 'c1' }), () => ({ items: rows(11, 10), next_cursor: 'c2' }), () => ({ items: rows(21, 4), next_cursor: null })]);
    panel();
    expect(await screen.findByText('Row 1')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /load more/i })).toBeNull();
    await reachEnd();
    expect(await screen.findByText('Row 20')).toBeInTheDocument();
    await reachEnd();
    expect(await screen.findByText("That's everything")).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(24);
    expect(calls).toEqual(['/api/dashboard/feeds/activity', '/api/dashboard/feeds/activity?cursor=c1', '/api/dashboard/feeds/activity?cursor=c2']);
    // The first rows keep their place: new ones are only added below them.
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('Row 1');
  });

  it('asks for a page once however often the end is reached while it loads, and drops a row already shown', async () => {
    let release: () => void = () => {};
    const calls: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo) => {
      calls.push(String(input));
      if (calls.length === 2) await new Promise<void>((resolve) => { release = resolve; });
      const body = calls.length === 1 ? { items: rows(1, 10), next_cursor: 'c1' } : { items: [...rows(10, 1), ...rows(11, 3)], next_cursor: null };
      return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => body };
    }));
    panel();
    await screen.findByText('Row 1');
    // The same observer fires three times before the page arrives (fast scrolling): only one request is made.
    const live = observed.filter((entry) => !entry.disconnected).pop()!;
    act(() => {
      for (let index = 0; index < 3; index += 1) live.callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    });
    await act(async () => release());
    expect(await screen.findByText('Row 13')).toBeInTheDocument();
    expect(calls).toHaveLength(2);
    expect(screen.getAllByText('Row 10')).toHaveLength(1);
  });

  it('keeps the rows when a page fails, offers Retry with the same cursor, and announces both', async () => {
    const calls = pages([() => ({ items: rows(1, 10), next_cursor: 'c1' }), () => new Error('down'), () => ({ items: rows(11, 2), next_cursor: null })]);
    panel();
    await screen.findByText('Row 1');
    await reachEnd();
    expect(await screen.findByText(/Couldn't load more/, { selector: 'p.feed-failed' })).toBeInTheDocument();
    expect(screen.getByText('Row 10')).toBeInTheDocument();
    expect(screen.getByText("Couldn't load more", { selector: '[aria-live]' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Row 12')).toBeInTheDocument();
    expect(calls.slice(1)).toEqual(['/api/dashboard/feeds/activity?cursor=c1', '/api/dashboard/feeds/activity?cursor=c1']);
  });

  it('says the panel is empty in its own words, and offers Retry when the first page fails', async () => {
    pages([() => ({ items: [], next_cursor: null })]);
    const { unmount } = panel();
    expect(await screen.findByText('Nothing has been recorded yet.')).toBeInTheDocument();
    expect(screen.queryByText("That's everything")).toBeNull();
    unmount();
    pages([() => new Error('down'), () => ({ items: rows(1, 1), next_cursor: null })]);
    panel();
    await userEvent.click(await screen.findByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Row 1')).toBeInTheDocument();
  });

  it('is a labelled region that keyboard users can reach and scroll, with every row reachable by Tab', async () => {
    pages([() => ({ items: rows(1, 3), next_cursor: null })]);
    panel();
    const region = await screen.findByRole('region', { name: 'Recent activity, scrollable list' });
    await screen.findByText('Row 1');
    await userEvent.tab();
    expect(region).toHaveFocus();
    await userEvent.tab();
    expect(within(region).getByRole('link', { name: 'Row 1' })).toHaveFocus();
    expect(region).toHaveAttribute('tabindex', '0');
  });

  it('loads by scrolling when the browser has no IntersectionObserver', async () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const calls = pages([() => ({ items: rows(1, 10), next_cursor: 'c1' }), () => ({ items: rows(11, 1), next_cursor: null })]);
    panel();
    const region = await screen.findByRole('region', { name: 'Recent activity, scrollable list' });
    await screen.findByText('Row 1');
    Object.defineProperties(region, { scrollHeight: { value: 1000, configurable: true }, clientHeight: { value: 372, configurable: true }, scrollTop: { value: 600, configurable: true, writable: true } });
    act(() => { region.dispatchEvent(new Event('scroll')); });
    await waitFor(() => expect(calls).toHaveLength(2));
  });
});

describe('segment bar (VM-004-FR-035, T031)', () => {
  it('states every number and share as text and links each part to the list it counts', () => {
    render(<SegmentBar title="Project health" segments={[
      { key: 'ONGOING', label: 'Ongoing', value: 17, href: '#/projects?health=ONGOING', tone: 'neutral' },
      { key: 'DELAYED', label: 'Delayed', value: 3, href: '#/projects?health=DELAYED', tone: 'late' },
      { key: 'COMPLETED', label: 'Completed', value: 0, href: '#/projects?health=COMPLETED', tone: 'complete' },
    ]} />);
    const delayed = screen.getByRole('link', { name: /Delayed\s*3\s*15%/ });
    expect(delayed).toHaveAttribute('href', '#/projects?health=DELAYED');
    expect(screen.getByRole('link', { name: /Ongoing\s*17\s*85%/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Completed\s*0\s*0%/ })).toBeInTheDocument();
    // The bar repeats the legend for sighted users only, so screen readers hear each number once.
    expect(document.querySelector('.segment-bar')).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('feed panel stability (VM-004-FR-034)', () => {
  it('does not refetch or reset when its parent re-renders with new callbacks', async () => {
    const calls = pages([() => ({ items: rows(1, 10), next_cursor: 'c1' })]);
    const view = (key: string) => (
      <FeedPanel<Row> id="stable" title="Recent activity" url="/api/dashboard/feeds/activity" empty="Nothing" rowKey={(row) => `${key}${row.id}`} renderRows={(list) => <ul>{list.map((row) => <li key={row.id}>{row.name}</li>)}</ul>} />
    );
    const { rerender } = render(view('a'));
    await screen.findByText('Row 1');
    rerender(view('b'));
    rerender(view('c'));
    expect(screen.getByText('Row 10')).toBeInTheDocument();
    expect(calls).toHaveLength(1);
  });
});
