import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";

export default function PrivacyTab({ status }) {
  const { token, logout } = useAuth();
  const [confirm, setConfirm] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setErr("");
    try {
      const d = await api("/privacy/export", { token });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: "application/json" }));
      a.download = "my-data.json";
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (e) {
      setErr(e.message);
    }
  };

  const close = async () => {
    if (!window.confirm("Close your account permanently? This cannot be undone.")) return;
    setErr("");
    setBusy(true);
    try {
      await api("/privacy/delete", { method: "POST", token, body: { confirm, password, code } });
      logout();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      {err && <div className="error">{err}</div>}
      <h4 style={{ marginBottom: 8 }}>Your data</h4>
      <p className="muted" style={{ marginBottom: 10 }}>Download a copy of your profile, trades, payments and account activity.</p>
      <button className="btn btn-sm" onClick={download}>Download my data</button>

      <h4 style={{ margin: "26px 0 8px" }}>Close account</h4>
      <p className="muted" style={{ marginBottom: 10 }}>
        Your balance must be zero and you must have no open trades. Personal details are erased; financial records are kept because the law requires it.
      </p>
      <input className="input" placeholder="Type DELETE to confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      {status?.hasPassword && <input className="input" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />}
      {status?.totpEnabled && <input className="input" placeholder="Authenticator code" value={code} onChange={(e) => setCode(e.target.value)} />}
      <button className="btn btn-sm btn-accent" disabled={busy || confirm !== "DELETE"} onClick={close}>Close my account</button>

      <p className="muted" style={{ marginTop: 22 }}>
        <Link to="/legal/privacy">Privacy Policy</Link> | <Link to="/legal/terms">Terms</Link>
      </p>
    </div>
  );
}
