export default function Sparkline({ data, up }) {
  if (data.length < 2) return <svg className="spark" />;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data
    .map((v, i) => `${(i / (data.length - 1)) * 100},${27 - ((v - min) / range) * 26}`)
    .join(" ");
  return (
    <svg className="spark" viewBox="0 0 100 28" preserveAspectRatio="none">
      <polyline points={pts} fill="none" stroke={up ? "#12b76a" : "#f04438"} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
