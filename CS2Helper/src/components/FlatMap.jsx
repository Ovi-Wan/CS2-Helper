// Top-down SVG version of the model, used when the browser has no WebGL.
export default function FlatMap({ geo, theme, tints, throws = [], routes = [], onPickPlace }) {
  const [x0, y0, x1, y1] = geo.bounds;
  const pad = 80;
  const zs = geo.tiles.map((t) => t.z);
  const lo = Math.min(...zs);
  const hi = Math.max(...zs);
  return (
    <svg className="flat-map" viewBox={`${x0 - pad} ${-y1 - pad} ${x1 - x0 + pad * 2} ${y1 - y0 + pad * 2}`} role="img" aria-label="Floor plan">
      {[...geo.tiles].sort((a, b) => a.z - b.z).map((t) => {
        const area = geo.places[t.place]?.area;
        const k = Math.round(((t.z - lo) / (hi - lo || 1)) * 100);
        return (
          <rect key={t.i} x={t.x0} y={-t.y1} width={t.x1 - t.x0 + 1} height={t.y1 - t.y0 + 1} onClick={() => onPickPlace?.(area, t)}
            style={{ fill: tints?.[area] ?? `color-mix(in oklab, ${theme.high} ${k}%, ${theme.low})` }} />
        );
      })}
      {routes.map((r, i) => (
        <polyline key={i} points={r.points.map((p) => `${p[0]},${-p[1]}`).join(" ")} fill="none" stroke={r.color} strokeWidth="26" strokeLinejoin="round" />
      ))}
      {throws.filter((t) => t.to).map((t, i) => (
        <g key={i} stroke="#fff" strokeWidth="14" fill="none">
          {t.from && <line x1={t.from[0]} y1={-t.from[1]} x2={t.to[0]} y2={-t.to[1]} strokeDasharray="50 30" />}
          <circle cx={t.to[0]} cy={-t.to[1]} r="144" fill="#ffffffaa" />
        </g>
      ))}
    </svg>
  );
}
