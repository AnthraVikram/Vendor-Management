import { render, screen } from '@testing-library/react';
import { StatusPill, STATUS_TONES, toneOf } from '../src/badges';

// VM-005-FR-003 (T006): one fixed map from status to treatment, covering the three tables. The text always shows
// (FR-025); the pill adds no state of its own.
describe('status pill treatments (VM-005-FR-003)', () => {
  it.each([
    // VM-001, VM-002 and VM-004 statuses
    ['neutral', ['NOT_STARTED', 'PLANNED', 'ON_HOLD', 'NO_MILESTONES', 'ARCHIVED']],
    ['underway', ['IN_PROGRESS', 'ACTIVE', 'ONGOING']],
    ['complete', ['DONE', 'COMPLETED']],
    ['late', ['OVERDUE', 'DELAYED']],
    ['refused', ['ERROR']],
  ])('%s: VM-001/002/004 statuses', (tone, statuses) => {
    for (const status of statuses) expect(toneOf(status)).toBe(tone);
  });

  it.each([
    // VM-001 account and invitation statuses and marks, including Replaced
    ['neutral', ['PENDING', 'REPLACED', 'REVOKED']],
    ['underway', ['ACCEPTED', 'ACTIVE', 'AWAITING_VERIFICATION']],
    ['late', ['EXPIRED', 'REQUIRES_CONTACT_CORRECTION', 'PASSWORD_CHANGE_REQUIRED']],
  ])('%s: VM-001 account and invitation statuses', (tone, statuses) => {
    for (const status of statuses) expect(toneOf(status)).toBe(tone);
  });

  it.each([
    // VM-006 states and labels (SYNC-01: the "superseded" label is neutral)
    ['neutral', ['DRAFT', 'WITHDRAWN', 'CANCELLED', 'REVERSED', 'SUPERSEDED']],
    ['underway', ['SUBMITTED', 'UNDER_REVIEW']],
    ['complete', ['VERIFIED', 'APPROVED']],
    ['refused', ['REJECTED']],
  ])('%s: VM-006 financial states', (tone, statuses) => {
    for (const status of statuses) expect(toneOf(status)).toBe(tone);
  });

  it('uses only the five treatments, and treats an unknown status as neutral', () => {
    expect(new Set(Object.values(STATUS_TONES))).toEqual(new Set(['neutral', 'underway', 'complete', 'late', 'refused']));
    expect(toneOf('SOMETHING_NEW')).toBe('neutral');
  });

  it('shows the owning module\'s text with the treatment class', () => {
    render(<StatusPill status="SUBMITTED" label="Awaiting verification" />);
    const pill = screen.getByText('Awaiting verification');
    expect(pill).toHaveClass('status-badge', 'tone-underway');
  });

  it('can carry hidden context for screen readers', () => {
    const { container } = render(<StatusPill status="DELAYED" label="Delayed" context="Health" />);
    expect(container.querySelector('.status-badge.tone-late')).toHaveTextContent('Health: Delayed');
  });
});
