// VM-004-FR-035 (research R-06): a stacked bar of counts this module already defines. The bar repeats the legend for
// sighted users; the legend carries every number as text with its share, and each entry opens the list it counts
// (SC-001). Colour is never the only cue. No chart library (constitution II).

export interface Segment {
  key: string;
  label: string;
  value: number;
  href: string;
  tone: string;
}

export function SegmentBar({ title, segments, footer }: { title: string; segments: Segment[]; footer?: React.ReactNode }) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const share = (value: number) => (total === 0 ? 0 : Math.round((value / total) * 100));
  return (
    <div className="segment-chart">
      <h3 className="eyebrow">{title}</h3>
      <div className="segment-bar" aria-hidden="true">
        {segments.filter((segment) => segment.value > 0).map((segment) => (
          <a key={segment.key} className={`segment tone-${segment.tone}`} href={segment.href} tabIndex={-1} style={{ flexGrow: segment.value }}>
            {share(segment.value) >= 8 ? segment.value : ''}
          </a>
        ))}
      </div>
      <ul className="segment-legend">
        {segments.map((segment) => (
          <li key={segment.key}>
            <a href={segment.href}>
              <span className={`segment-swatch tone-${segment.tone}`} aria-hidden="true" />
              <span className="segment-label">{segment.label}</span>
              <strong>{segment.value}</strong>
              <span className="segment-share">{share(segment.value)}%</span>
            </a>
          </li>
        ))}
      </ul>
      {footer}
    </div>
  );
}
