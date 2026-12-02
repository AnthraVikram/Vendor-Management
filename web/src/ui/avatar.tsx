// VM-001-FR-032: a staff member's picture, or the default person avatar when there is none. Visual styling is VM-005's.
export function Avatar({ name, pictureUrl, size = 36 }: { name: string; pictureUrl?: string | null; size?: number }) {
  if (pictureUrl) {
    return <img className="avatar avatar-picture" src={pictureUrl} alt="" width={size} height={size} data-testid="avatar-picture" />;
  }
  return (
    <svg className="avatar avatar-default" viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" data-testid="avatar-default" data-name={name}>
      <circle cx="16" cy="16" r="16" fill="currentColor" opacity="0.15" />
      <circle cx="16" cy="12.5" r="5.5" fill="currentColor" opacity="0.7" />
      <path d="M6 27c1.6-5 5.5-7.5 10-7.5s8.4 2.5 10 7.5" fill="currentColor" opacity="0.7" />
    </svg>
  );
}
