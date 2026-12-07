import { z } from 'zod';
import { HttpError } from './http';

// VM-004-FR-034 (research R-05, data-model "Paging cursor"): an opaque, validated keyset cursor. It carries the feed name,
// the first page's `as_of` time (so later pages never shift or repeat), and the last row's sort key. Never stored.

export const FEED_PAGE_SIZE = 10;

export type FeedName = 'delays-issues' | 'activity' | 'recently-updated';

const cursorSchema = z
  .object({
    feed: z.enum(['delays-issues', 'activity', 'recently-updated']),
    as_of: z.string().datetime(),
    at: z.string().datetime(),
    id: z.string().uuid(),
    // delays-issues: 1 for a delay, 0 for a coordination issue; recently-updated: the project name.
    rank: z.number().int().min(0).max(1).optional(),
    name: z.string().max(500).optional(),
  })
  .strict();

export type Cursor = z.infer<typeof cursorSchema>;

export function encodeCursor(cursor: Cursor): string {
  return Buffer.from(JSON.stringify(cursor), 'utf8').toString('base64url');
}

// Undefined when there is no cursor (the first page). A cursor that does not decode, fails validation or belongs to
// another feed is refused with the reason.
export function decodeCursor(raw: unknown, feed: FeedName): Cursor | undefined {
  if (raw === undefined || raw === '') return undefined;
  if (typeof raw !== 'string' || raw.length > 2000) throw new HttpError(400, 'This page link is not valid. Reload the dashboard.', { code: 'BAD_CURSOR' });
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'));
  } catch {
    throw new HttpError(400, 'This page link is not valid. Reload the dashboard.', { code: 'BAD_CURSOR' });
  }
  const result = cursorSchema.safeParse(parsed);
  if (!result.success || result.data.feed !== feed) throw new HttpError(400, 'This page link is not valid. Reload the dashboard.', { code: 'BAD_CURSOR' });
  return result.data;
}
