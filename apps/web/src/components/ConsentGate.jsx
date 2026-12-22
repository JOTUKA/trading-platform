import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";

export default function ConsentGate() {
  const { token } = useAuth();
  const [pending, setPending] = useState([]);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    api("/legal/status", { token }).then((d) => setPending(d.pending)).catch(console.error);
  }, []);

  if (!pending.length) return null;

  const accept = async () => {
    setErr("");
    setBusy(true);
    try {
      await api("/legal/accept", { method: "POST", token });
      setPending([]);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-back">
      <div className="modal">
        <h3 style={{ marginBottom: 10 }}>Please review and accept</h3>
        <p className="muted" style={{ marginBottom: 10 }}>We have new or updated documents. You need to accept them to keep trading.</p>
        <ul style={{ paddingLeft: 18, marginBottom: 12 }}>
          {pending.map((d) => (
            <li key={d.slug}><a href={`/legal/${d.slug}`} target="_blank" rel="noreferrer">{d.title}</a></li>
          ))}
        </ul>
        {err && <div className="error">{err}</div>}
        <label className="check">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span>I have read and accept these documents.</span>
        </label>
        <button className="btn" disabled={!agree || busy} onClick={accept}>{busy ? "Please wait..." : "Accept and continue"}</button>
      </div>
    </div>
  );
}
