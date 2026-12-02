import { render, screen } from '@testing-library/react';
import { ProgressCue, taskDoneMessage } from '../src/ui/progress-cue';

// VM-005 T021 (FR-028, FR-030): light progress cues worked out from what VM-002 supplies. They store nothing and
// compare no people; VM-002 and VM-004 use them.
describe('progress cue (FR-028, FR-030)', () => {
  it('shows "N of M tasks done" with a bar that only repeats the text', () => {
    const { container } = render(<ProgressCue done={2} total={5} />);
    expect(screen.getByText('2 of 5 tasks done')).toBeInTheDocument();
    expect(container.querySelector('.progress-bar')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByText('All tasks done')).toBeNull();
  });

  it('shows "All tasks done" with a subtle mark only at 100% with at least one task', () => {
    render(<ProgressCue done={3} total={3} />);
    expect(screen.getByText('All tasks done')).toBeInTheDocument();
    expect(screen.getByText('3 of 3 tasks done')).toBeInTheDocument();
  });

  it('shows no cue for a project with no tasks', () => {
    const { container } = render(<ProgressCue done={0} total={0} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('removes "All tasks done" again when a task is reopened', () => {
    const { rerender } = render(<ProgressCue done={3} total={3} />);
    rerender(<ProgressCue done={2} total={3} />);
    expect(screen.queryByText('All tasks done')).toBeNull();
  });

  it('names the task and the project progress in the Done message, with no points or comparisons', () => {
    expect(taskDoneMessage('Order tiles', { done: 4, total: 5 })).toBe('Order tiles moved to Done. 4 of 5 tasks done.');
    expect(taskDoneMessage('Last one', { done: 5, total: 5 })).toBe('Last one moved to Done. All tasks done.');
  });
});
