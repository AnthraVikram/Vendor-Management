import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api/client';
import { Skeleton } from './skeleton';

// VM-004-FR-034 (plan, The three bottom panels; research R-05, R-07): a fixed-height panel whose list scrolls on its
// own with no visible scrollbar, and fetches its next page automatically as the user nears the end. One request at a
// time; rows are appended so what is on screen keeps its place; an id already shown is dropped. The list viewport is a
// focusable, labelled region so keyboard users can scroll it, and loading, failure and the end are announced.

export interface FeedPage<T> {
  items: T[];
  next_cursor: string | null;
}

type State = 'first' | 'first-failed' | 'idle' | 'more' | 'failed' | 'end';

export function FeedPanel<T>({
  id,
  title,
  url,
  empty,
  rowKey,
  renderRows,
}: {
  id: string;
  title: string;
  url: string;
  empty: ReactNode;
  rowKey: (row: T) => string;
  renderRows: (rows: T[]) => ReactNode;
}) {
  const [rows, setRows] = useState<T[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [state, setState] = useState<State>('first');
  const [announcement, setAnnouncement] = useState('');
  const viewport = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const inFlight = useRef(false);
  const alive = useRef(true);
  const seen = useRef(new Set<string>());
  // Held in refs so a parent re-render (new function identities) never restarts the panel or refetches its first page.
  const rowKeyRef = useRef(rowKey);
  rowKeyRef.current = rowKey;
  const titleRef = useRef(title);
  titleRef.current = title;

  const fetchPage = useCallback(
    async (next: string | null) => {
      if (inFlight.current) return;
      inFlight.current = true;
      setState(next ? 'more' : 'first');
      if (next) setAnnouncement('Loading more');
      try {
        const page = await api<FeedPage<T>>(next ? `${url}?cursor=${encodeURIComponent(next)}` : url);
        if (!alive.current) return;
        const fresh = page.items.filter((row) => !seen.current.has(rowKeyRef.current(row)));
        for (const row of fresh) seen.current.add(rowKeyRef.current(row));
        setRows((previous) => [...previous, ...fresh]);
        setCursor(page.next_cursor);
        setState(page.next_cursor ? 'idle' : 'end');
        if (next) setAnnouncement(page.next_cursor ? `${fresh.length} more loaded` : `${fresh.length} more loaded. That's everything`);
      } catch {
        if (!alive.current) return;
        setState(next ? 'failed' : 'first-failed');
        setAnnouncement(next ? "Couldn't load more" : `Couldn't load ${titleRef.current.toLowerCase()}`);
      } finally {
        inFlight.current = false;
      }
    },
    [url],
  );

  useEffect(() => {
    alive.current = true;
    void fetchPage(null);
    return () => {
      alive.current = false;
    };
    // The first page loads once per mount (and per feed url); reloading the dashboard starts every panel from its newest
    // records.
  }, [url, fetchPage]);

  // Watch the end of the list while there is more to load. The observer is rooted on this panel's own viewport, so a
  // panel never loads because another one was scrolled. Without IntersectionObserver, scrolling the viewport does it.
  useEffect(() => {
    if (state !== 'idle' || !cursor || !sentinel.current || !viewport.current) return;
    const root = viewport.current;
    if (typeof IntersectionObserver === 'undefined') {
      const onScroll = () => {
        if (root.scrollTop + root.clientHeight >= root.scrollHeight - 160) void fetchPage(cursor);
      };
      root.addEventListener('scroll', onScroll);
      return () => root.removeEventListener('scroll', onScroll);
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) void fetchPage(cursor);
    }, { root, rootMargin: '0px 0px 160px 0px' });
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [state, cursor, fetchPage]);

  const headingId = `${id}-heading`;
  return (
    <section className="feed-panel" aria-labelledby={headingId}>
      <div className="feed-head">
        <h2 id={headingId}>{title}</h2>
      </div>
      <div
        className={`feed-viewport${state === 'idle' ? ' has-more' : ''}`}
        ref={viewport}
        tabIndex={0}
        role="region"
        aria-label={`${title}, scrollable list`}
        aria-busy={state === 'first' || state === 'more'}
      >
        {state === 'first' ? (
          <Skeleton label={`Loading ${title.toLowerCase()}`} rows={4} />
        ) : state === 'first-failed' ? (
          <div className="feed-state" role="alert">
            Couldn&apos;t load {title.toLowerCase()}. <button type="button" className="secondary" onClick={() => void fetchPage(null)}>Retry</button>
          </div>
        ) : rows.length === 0 ? (
          <div className="feed-empty">{empty}</div>
        ) : (
          renderRows(rows)
        )}
        {rows.length > 0 ? <div ref={sentinel} className="feed-sentinel" aria-hidden="true" /> : null}
        {state === 'more' ? <p className="feed-state"><span className="feed-spinner" aria-hidden="true" />Loading more</p> : null}
        {state === 'failed' ? (
          <p className="feed-state feed-failed">
            Couldn&apos;t load more. <button type="button" className="secondary" onClick={() => void fetchPage(cursor)}>Retry</button>
          </p>
        ) : null}
        {state === 'end' && rows.length > 0 ? <p className="feed-state">That&apos;s everything</p> : null}
        {state === 'idle' ? <div className="feed-more" aria-hidden="true"><span>Scroll for more</span></div> : null}
      </div>
      <p className="visually-hidden" aria-live="polite">{announcement}</p>
    </section>
  );
}
