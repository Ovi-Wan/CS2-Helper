export default function RaceBars({ t, ct }) {
  const max = Math.max(t ?? 0, ct ?? 0, 1);
  return (
    <dl className="bars">
      {[["T", t, "t"], ["CT", ct, "ct"]].map(([label, s, cls]) => (
        <div key={label} className={`bar bar-${cls}`}>
          <dt>{label}</dt>
          <dd>
            <span className="bar-fill" style={{ "--share": s ? s / max : 0 }} />
            <span className="bar-num">{s ? `${s.toFixed(1)} s` : "Drop or ladder only"}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
