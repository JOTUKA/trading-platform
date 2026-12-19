export default function PriceChart({ ticks }) {
  if (ticks.length < 2) return <div className="empty">Loading chart...</div>;

  const W = 660, H = 260, padR = 76, padT = 12, padB = 12;
  const ps = ticks.map((t) => t.p);
  const min = Math.min(...ps);
  const max = Math.max(...ps);
  const range = max - min || 1;
  const x = (i) => (i / (ps.length - 1)) * (W - padR);
  const y = (p) => padT + (1 - (p - min) / range) * (H - padT - padB);
  const pts = ps.map((p, i) => `${x(i).toFixed(1)},${y(p).toFixed(1)}`).join(" ");
  const last = ps[ps.length - 1];
  const grid = [0, 1, 2, 3].map((i) => min + (range * i) / 3);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart">
      {grid.map((g, i) => (
        <g key={i}>
          <line x1="0" x2={W - padR} y1={y(g)} y2={y(g)} stroke="#eaecf0" />
          <text x={W - padR + 6} y={y(g) + 4} fontSize="11" fill="#667085">{g.toFixed(2)}</text>
        </g>
      ))}
      <polyline points={pts} fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinejoin="round" />
      <circle cx={x(ps.length - 1)} cy={y(last)} r="4" fill="var(--primary)" />
      <rect x={W - padR} y={y(last) - 10} width={padR} height="20" rx="4" fill="var(--primary)" />
      <text x={W - padR + 6} y={y(last) + 4} fontSize="11" fontWeight="700" fill="#fff">{last.toFixed(2)}</text>
    </svg>
  );
}
