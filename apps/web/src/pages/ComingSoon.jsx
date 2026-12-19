export default function ComingSoon({ title, text }) {
  return (
    <div>
      <h2 className="page-title">{title}</h2>
      <div className="panel empty">{text}</div>
    </div>
  );
}
