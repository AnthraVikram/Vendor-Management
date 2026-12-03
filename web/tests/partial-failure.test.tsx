import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DocumentsSection } from '../src/pages/documents-section';
import { HistoryPanel } from '../src/pages/history-panel';

// VM-005-FR-023 (T017): one part of a page that fails to load says so and offers retry while the rest works.
function json(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, statusText: '', headers: { get: () => 'application/json' }, json: async () => body };
}

afterEach(() => vi.restoreAllMocks());

describe('a part that fails to load (FR-023)', () => {
  it('names the problem, offers Try again, and loads on retry', async () => {
    let calls = 0;
    vi.stubGlobal('fetch', vi.fn(async () => {
      calls += 1;
      return calls === 1 ? json(500, { message: 'Documents could not be loaded.' }) : json(200, []);
    }));
    render(<DocumentsSection parent="projects" parentId="p1" parentArchived={false} />);
    // A server failure shows the client's plain message, never internal details (FR-017).
    expect(await screen.findByRole('alert')).toHaveTextContent('The action did not complete. Please try again.');
    // The rest of the part still works: the upload form is there.
    expect(screen.getByRole('heading', { name: 'Documents' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText(/No documents/)).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('offers Try again on a history panel that failed to load (T024)', async () => {
    let calls = 0;
    const history = { record: { created_at: '2026-11-10T05:00:00.000Z', created_by: { id: 'u1', name: 'Asha' }, updated_at: '2026-11-10T05:00:00.000Z', updated_by: { id: 'u1', name: 'Asha' } }, entries: [] };
    vi.stubGlobal('fetch', vi.fn(async () => {
      calls += 1;
      return calls === 1 ? json(500, {}) : json(200, history);
    }));
    render(<HistoryPanel target="project_id" id="p1" label="Project history" />);
    await userEvent.click(screen.getByRole('button', { name: 'Show history' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await screen.findByText(/^Created by Asha/);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
