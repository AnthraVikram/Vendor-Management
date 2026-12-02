// VM-005-FR-023: when one part of a page fails to load, that part says so and offers retry; the rest keeps working.
export function LoadFailure({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="load-failure" role="alert">
      <p>{message}</p>
      <button type="button" className="secondary small" onClick={onRetry}>Try again</button>
    </div>
  );
}
