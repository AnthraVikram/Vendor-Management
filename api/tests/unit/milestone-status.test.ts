import { describe, expect, it } from 'vitest';
import { milestoneProgress, milestoneStatus, overdueDays, projectProgress } from '../../src/lib/milestone-status';

// VM-002 T003: status and progress derived from non-archived tasks (FR-003, FR-025, FR-029 to FR-031, SET-18, SET-19).
const t = (status: 'NOT_STARTED' | 'IN_PROGRESS' | 'DONE', archived = false) => ({ status, archived });

describe('milestone status (FR-025)', () => {
  it('is Not Started with no tasks, and never Completed while empty (FR-003)', () => {
    expect(milestoneStatus([])).toBe('NOT_STARTED');
  });

  it('is Not Started when every task is Not Started', () => {
    expect(milestoneStatus([t('NOT_STARTED'), t('NOT_STARTED')])).toBe('NOT_STARTED');
  });

  it('is In Progress when any task is In Progress and not all are Done', () => {
    expect(milestoneStatus([t('IN_PROGRESS'), t('NOT_STARTED')])).toBe('IN_PROGRESS');
    expect(milestoneStatus([t('IN_PROGRESS'), t('DONE')])).toBe('IN_PROGRESS');
  });

  it('is In Progress when some are Done and others Not Started, none In Progress', () => {
    expect(milestoneStatus([t('DONE'), t('NOT_STARTED')])).toBe('IN_PROGRESS');
  });

  it('is Completed when every task is Done, with at least one', () => {
    expect(milestoneStatus([t('DONE')])).toBe('COMPLETED');
    expect(milestoneStatus([t('DONE'), t('DONE')])).toBe('COMPLETED');
  });

  it('ignores archived tasks; all archived follows the empty rule (SET-19)', () => {
    expect(milestoneStatus([t('DONE'), t('NOT_STARTED', true)])).toBe('COMPLETED');
    expect(milestoneStatus([t('DONE', true), t('IN_PROGRESS', true)])).toBe('NOT_STARTED');
  });
});

describe('milestone progress (FR-029)', () => {
  it('is Done over total, rounded to a whole percentage', () => {
    expect(milestoneProgress([t('DONE'), t('DONE'), t('NOT_STARTED'), t('IN_PROGRESS'), t('NOT_STARTED')])).toEqual({ done: 2, total: 5, percent: 40 });
    expect(milestoneProgress([t('DONE'), t('DONE'), t('DONE'), t('DONE')])).toEqual({ done: 4, total: 4, percent: 100 });
    expect(milestoneProgress([t('DONE'), t('NOT_STARTED'), t('NOT_STARTED')])).toEqual({ done: 1, total: 3, percent: 33 });
  });

  it('is 0% for an empty milestone and counts only non-archived tasks', () => {
    expect(milestoneProgress([])).toEqual({ done: 0, total: 0, percent: 0 });
    expect(milestoneProgress([t('DONE', true), t('NOT_STARTED')])).toEqual({ done: 0, total: 1, percent: 0 });
  });
});

describe('project progress (FR-030, SET-18)', () => {
  it('counts every non-archived task equally, standalone included', () => {
    const tasks = [
      { ...t('DONE'), milestoneArchived: false },
      { ...t('DONE'), milestoneArchived: false },
      { ...t('NOT_STARTED'), milestoneArchived: false },
      { ...t('IN_PROGRESS'), milestoneArchived: null },
      { ...t('NOT_STARTED'), milestoneArchived: null },
    ];
    expect(projectProgress(tasks)).toEqual({ done: 2, total: 5, percent: 40 });
  });

  it('excludes archived tasks and tasks under an archived milestone', () => {
    const tasks = [
      { ...t('DONE'), milestoneArchived: false },
      { ...t('DONE', true), milestoneArchived: false },
      { ...t('NOT_STARTED'), milestoneArchived: true },
      { ...t('DONE'), milestoneArchived: true },
    ];
    expect(projectProgress(tasks)).toEqual({ done: 1, total: 1, percent: 100 });
  });

  it('is 0% for a project with no tasks, not 100%', () => {
    expect(projectProgress([])).toEqual({ done: 0, total: 0, percent: 0 });
  });
});

// VM-002 T004: overdue in India Standard Time, computed on read (FR-033 to FR-038).
describe('milestone overdue (FR-033 to FR-035)', () => {
  it('is overdue the day after its target date, with calendar days counted', () => {
    expect(overdueDays('2026-12-01', 'IN_PROGRESS', '2026-12-02')).toBe(1);
    expect(overdueDays('2026-11-20', 'NOT_STARTED', '2026-12-02')).toBe(12);
  });

  it('is not overdue on its target date or before', () => {
    expect(overdueDays('2026-12-02', 'IN_PROGRESS', '2026-12-02')).toBeNull();
    expect(overdueDays('2026-12-10', 'NOT_STARTED', '2026-12-02')).toBeNull();
  });

  it('is never overdue when Completed or without a target date', () => {
    expect(overdueDays('2026-11-01', 'COMPLETED', '2026-12-02')).toBeNull();
    expect(overdueDays(null, 'IN_PROGRESS', '2026-12-02')).toBeNull();
  });
});
