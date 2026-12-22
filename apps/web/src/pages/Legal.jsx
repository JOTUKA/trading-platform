import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Markdown from "react-markdown";
import { api } from "../lib/api";

const LINKS = [["terms", "Terms"], ["privacy", "Privacy"], ["risk", "Risk disclosure"], ["responsible", "Responsible trading"]];

export default function Legal({ tenant }) {
  const { slug } = useParams();
  const [doc, setDoc] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    setDoc(null);
    setErr("");
    api(`/legal/${slug}`).then(setDoc).catch((e) => setErr(e.message));
  }, [slug]);

  return (
    <div className="legal-wrap">
      <div className="legal-top">
        <Link to="/">&larr; {tenant.name}</Link>
        <nav>{LINKS.map(([s, n]) => <Link key={s} to={`/legal/${s}`}>{n}</Link>)}</nav>
      </div>
      <div className="panel legal">
        {err && <div className="error">{err}</div>}
        {import.meta.env.DEV && doc?.draft && (
          <div className="error">Developer note: this document is still marked as a draft (lawyer review or company details missing). Visitors do not see this message.</div>
        )}
        {doc && <Markdown>{doc.body}</Markdown>}
        {!doc && !err && <p className="muted">Loading...</p>}
      </div>
    </div>
  );
}
