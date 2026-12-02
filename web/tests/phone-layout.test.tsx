/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { VendorImport } from '../src/pages/vendor-import';
import { VendorImports } from '../src/pages/vendor-imports';

// T065: at phone width each table row stacks into a card, and each cell shows its column name from
// data-label. jsdom does not lay out CSS, so this checks the labels the stacked cards depend on.

function json(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, statusText: '', headers: { get: () => 'application/json' }, json: async () => body };
}

function expectLabelledCells(table: HTMLElement) {
  const headings = within(table).getAllByRole('columnheader').map((th) => th.textContent ?? '');
  const rows = within(table).getAllByRole('row').slice(1);
  expect(rows.length).toBeGreaterThan(0);
  for (const row of rows) {
    expect(Array.from(row.querySelectorAll('td')).map((td) => td.getAttribute('data-label'))).toEqual(headings);
  }
}

const run = {
  id: 'run1', file_name: 'vendors.csv', created_at: '2026-10-29T06:10:00.000Z', created_by: { id: 'u1', name: 'Omar Office' },
  imported_count: 1, skipped_count: 1, rejected_count: 1,
};

describe('tables that stack into cards at phone width (T065)', () => {
  it('labels every preview cell with its column, and gives each outcome its badge class', async () => {
    const preview = {
      id: 'pv1', file_name: 'vendors.csv', expires_at: '2026-10-29T06:30:00.000Z', status: 'OPEN', ignored_headings: [],
      counts: { ready: 1, rejected: 1, possible_duplicate: 1 },
      rows: [
        { row_number: 2, outcome: 'READY', name: 'Fresh Tiles', reasons: [], matches: [], cells: {} },
        { row_number: 3, outcome: 'REJECTED', name: 'No Phone Glass', reasons: ['Phone is required.'], matches: [], cells: {} },
        { row_number: 4, outcome: 'POSSIBLE_DUPLICATE', name: 'Repeat Tiles', reasons: ['Phone matches row 2.'], matches: [{ kind: 'ROW', row_number: 2 }], cells: {} },
      ],
    };
    vi.stubGlobal('fetch', vi.fn(async () => json(201, preview)));
    render(<VendorImport />);
    await userEvent.upload(screen.getByLabelText('Spreadsheet file'), new File(['Name\r\n'], 'vendors.csv', { type: 'text/csv' }));
    await userEvent.click(screen.getByRole('button', { name: 'Preview' }));
    const table = await screen.findByRole('table', { name: 'Preview' });
    expectLabelledCells(table);
    expect(within(table).getByText('Ready')).toHaveClass('flag', 'outcome-ready');
    expect(within(table).getByText('Rejected')).toHaveClass('flag', 'outcome-rejected');
    expect(within(table).getByText('Possible duplicate')).toHaveClass('flag', 'outcome-duplicate');
  });

  it('labels every cell of the import history and run tables', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo) =>
        String(input) === '/api/vendor-imports'
          ? json(200, [run])
          : json(200, { run, rows: [{ row_number: 2, outcome: 'IMPORTED', vendor_id: 'n1', reasons: [] }, { row_number: 3, outcome: 'REJECTED', vendor_id: null, reasons: ['Phone is required.'] }] }),
      ),
    );
    render(<VendorImports runId="run1" />);
    expectLabelledCells(await screen.findByRole('table', { name: 'Import runs' }));
    expectLabelledCells(await screen.findByRole('table', { name: 'Run rows' }));
  });
});

// Feature 004 T057 (FR-030): jsdom does not lay out CSS, so these check the rules that keep the new header,
// its panel, the confirmation and the dashboard group control inside a 375 px screen.
describe('profile menu and dashboard group control at phone width (Feature 004 T057)', () => {
  // Vitest does not load CSS into tests, so read the stylesheet itself.
  const css = readFileSync('src/styles.css', 'utf8');
  const phone = css.slice(css.indexOf('@media (max-width: 700px)'));

  function rule(source: string, selector: string): string {
    const start = source.indexOf(`${selector} {`);
    expect(start, `${selector} has a rule`).toBeGreaterThanOrEqual(0);
    return source.slice(start, source.indexOf('}', start));
  }

  it('keeps the profile panel and the confirmation inside the screen, and the profile button its own width', () => {
    expect(rule(css, '.profile-panel')).toMatch(/width: min\([^;]*100vw/);
    expect(rule(css, '.notice-region')).toMatch(/max-width: min\([^;]*100vw/);
    expect(rule(phone, '.profile-button')).toContain('width: auto');
  });

  it('wraps the deadline group choices and gives each a phone-sized touch target', () => {
    expect(rule(css, '.group-switch')).toContain('flex-wrap: wrap');
    expect(rule(phone, '.group-option')).toContain('min-height: 2.75rem');
  });
});

// Feature 005 T037 (FR-030, FR-045): the layouts Feature 005 added stay inside a 375 px screen. As above, these check
// the CSS rules; the pages themselves are looked at in a browser in T048.
describe('Feature 005 layouts at phone width (T037)', () => {
  const css = readFileSync('src/styles.css', 'utf8');
  const phone = css.slice(css.indexOf('@media (max-width: 700px)'));

  function rule(source: string, selector: string): string {
    const start = source.indexOf(`${selector} {`);
    expect(start, `${selector} has a rule`).toBeGreaterThanOrEqual(0);
    return source.slice(start, source.indexOf('}', start));
  }

  it('keeps the profile icon round and at least 44 px on phones, with its tooltip inside the screen', () => {
    const icon = rule(phone, '.profile-menu .profile-button');
    expect(icon).toContain('width: 2.75rem');
    expect(icon).toContain('height: 2.75rem');
    expect(rule(css, '.profile-menu .tooltip')).toContain('right: 0');
  });

  // SET-26 (approved board 8) supersedes the full-width switch: the chips sit in one row that scrolls sideways inside itself.
  it('stacks sectioned forms into one column and scrolls the filter chips inside their own row', () => {
    expect(rule(phone, '.form-section')).toContain('grid-template-columns: 1fr');
    expect(rule(phone, '.chip-row')).toContain('flex-wrap: nowrap');
    expect(rule(phone, '.chip-row')).toContain('overflow-x: auto');
  });

  it('wraps the dashboard counts, section cards and inline forms instead of overflowing', () => {
    // SET-26, VM-005-FR-041 supersedes the count tiles: the counts are one line of links that wraps.
    expect(rule(css, '.count-line')).toContain('flex-wrap: wrap');
    expect(rule(css, '.section-card-head')).toContain('flex-wrap: wrap');
    expect(rule(css, '.section-vendors li')).toContain('flex-wrap: wrap');
    expect(rule(css, '.inline-form')).toContain('flex-wrap: wrap');
  });

  it('keeps dialogs inside the screen', () => {
    expect(rule(css, '.confirm-dialog')).toMatch(/width: min\([^;]*100vw/);
  });
});
