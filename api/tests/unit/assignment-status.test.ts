import { describe, expect, it } from 'vitest';
import { assignmentStatus, type AssignmentMilestone } from '../../src/lib/assignment-status';

// VM-004-FR-011 (replaces the Feature 004 item-based cases, SC-005): worked out from the vendor's non-archived milestones
// on the project, using VM-002 milestone status and the separate overdue flag. The first rule that matches decides.
function milestone(status: AssignmentMilestone['status'], overdue = false): AssignmentMilestone {
  return { status, overdue };
}

describe('assignment status (VM-004-FR-011)', () => {
  it('is No milestones when the vendor is responsible for no milestone on the project', () => {
    expect(assignmentStatus([])).toBe('NO_MILESTONES');
  });

  it('is Delayed when any of its milestones is overdue, whatever the others are', () => {
    expect(assignmentStatus([milestone('COMPLETED'), milestone('IN_PROGRESS'), milestone('NOT_STARTED', true)])).toBe('DELAYED');
    expect(assignmentStatus([milestone('IN_PROGRESS', true)])).toBe('DELAYED');
  });

  it('is Completed when every milestone is Completed', () => {
    expect(assignmentStatus([milestone('COMPLETED'), milestone('COMPLETED')])).toBe('COMPLETED');
  });

  it('is In Progress when any milestone is In Progress or Completed and not all are Completed', () => {
    expect(assignmentStatus([milestone('NOT_STARTED'), milestone('IN_PROGRESS')])).toBe('IN_PROGRESS');
    expect(assignmentStatus([milestone('COMPLETED'), milestone('NOT_STARTED')])).toBe('IN_PROGRESS');
  });

  it('is Not Started when every milestone is Not Started, including a milestone with no tasks', () => {
    expect(assignmentStatus([milestone('NOT_STARTED'), milestone('NOT_STARTED')])).toBe('NOT_STARTED');
  });
});
