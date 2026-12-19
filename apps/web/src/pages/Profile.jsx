import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";

const COUNTRIES = [
  ["KE", "Kenya"], ["UG", "Uganda"], ["TZ", "Tanzania"], ["RW", "Rwanda"], ["ET", "Ethiopia"],
  ["NG", "Nigeria"], ["GH", "Ghana"], ["ZA", "South Africa"], ["ZM", "Zambia"], ["ZW", "Zimbabwe"], ["MW", "Malawi"],
];

function Details({ token }) {
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/profile", { token }).then((d) => setF(d.profile)).catch((e) => setErr(e.message));
  }, []);

  if (!f) return <p className="muted">{err || "Loading..."}</p>;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const locked = f.kycStatus === "verified";

  const save = async (e) => {
    e.preventDefault();
    setErr("");
    setMsg("");
    setBusy(true);
    try {
      const d = await api("/profile", {
        method: "PATCH",
        token,
        body: { fullName: f.fullName || "", phone: f.phone || "", country: f.country || "", dateOfBirth: f.dateOfBirth || "" },
      });
      setF(d.profile);
      setMsg("Profile saved");
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save}>
      {msg && <div className="toast won">{msg}</div>}
      {err && <div className="error">{err}</div>}
      <label className="field-label" style={{ marginTop: 0 }}>Email</label>
      <input className="input" value={f.email} disabled />
      <label className="field-label" style={{ marginTop: 0 }}>Full name (as on your ID)</label>
      <input className="input" value={f.fullName || ""} onChange={set("fullName")} disabled={locked} />
      <label className="field-label" style={{ marginTop: 0 }}>Phone</label>
      <input className="input" inputMode="tel" placeholder="+254712345678" value={f.phone || ""} onChange={set("phone")} />
      <label className="field-label" style={{ marginTop: 0 }}>Country</label>
      <select className="input" value={f.country || ""} onChange={set("country")} disabled={locked}>
        <option value="">Select country</option>
        {COUNTRIES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
      </select>
      <label className="field-label" style={{ marginTop: 0 }}>Date of birth (must be 18+)</label>
      <input className="input" type="date" value={f.dateOfBirth || ""} onChange={set("dateOfBirth")} disabled={locked} />
      <p className="muted" style={{ marginBottom: 14 }}>
        Identity verification: <strong>{f.kycStatus === "none" ? "Not verified" : f.kycStatus}</strong>
        {f.kycStatus === "none" && " (face verification is coming in a later phase)"}
      </p>
      <button className="btn" disabled={busy}>{busy ? "Saving..." : "Save changes"}</button>
    </form>
  );
}

function TwoFactor({ token, status, reload }) {
  const [setup, setSetup] = useState(null);
  const [codes, setCodes] = useState(null);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async (fn) => {
    setErr("");
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const start = () => run(async () => setSetup(await api("/security/2fa/setup", { method: "POST", token })));
  const enable = () =>
    run(async () => {
      const d = await api("/security/2fa/enable", { method: "POST", token, body: { code } });
      setCodes(d.recoveryCodes);
      setSetup(null);
      setCode("");
      reload();
    });
  const disable = () =>
    run(async () => {
      await api("/security/2fa/disable", { method: "POST", token, body: { code, password } });
      setCode("");
      setPassword("");
      reload();
    });

  if (codes) {
    return (
      <div>
        <div className="toast won">Two-step verification is on.</div>
        <p style={{ marginBottom: 8 }}><strong>Save these recovery codes now.</strong> Each works once if you lose your phone. They will not be shown again.</p>
        <pre style={{ background: "#f2f4f7", padding: 14, borderRadius: 10, fontSize: 15, lineHeight: 1.8 }}>{codes.join("\n")}</pre>
        <button className="btn btn-sm" onClick={() => setCodes(null)}>I have saved them</button>
      </div>
    );
  }

  return (
    <div>
      {err && <div className="error">{err}</div>}
      {status.totpEnabled ? (
        <>
          <p style={{ marginBottom: 12 }}>Authenticator app is <strong className="pos">on</strong>. Recovery codes left: {status.recoveryCodesLeft}.</p>
          <label className="field-label" style={{ marginTop: 0 }}>Authenticator or recovery code</label>
          <input className="input" value={code} onChange={(e) => setCode(e.target.value)} />
          {status.hasPassword && (
            <>
              <label className="field-label" style={{ marginTop: 0 }}>Password</label>
              <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </>
          )}
          <button className="btn btn-sm btn-accent" disabled={busy || !code} onClick={disable}>Turn off</button>
        </>
      ) : setup ? (
        <>
          <p style={{ marginBottom: 10 }}>Scan this QR code with Google Authenticator, Authy or Microsoft Authenticator, then enter the 6-digit code.</p>
          <img src={setup.qr} alt="QR code" width={220} height={220} />
          <p className="muted" style={{ margin: "8px 0 14px", wordBreak: "break-all" }}>Can't scan? Enter this key manually: <strong>{setup.secret}</strong></p>
          <input className="input" inputMode="numeric" maxLength={6} placeholder="123456" value={code} onChange={(e) => setCode(e.target.value)} />
          <button className="btn btn-sm" disabled={busy || code.length !== 6} onClick={enable}>Confirm and turn on</button>
        </>
      ) : (
        <>
          <p className="muted" style={{ marginBottom: 12 }}>Protect your account and your money with a code from an authenticator app each time you log in.</p>
          <button className="btn btn-sm" disabled={busy} onClick={start}>Set up authenticator app</button>
        </>
      )}
    </div>
  );
}

function Password({ token, status }) {
  const [f, setF] = useState({ currentPassword: "", newPassword: "", code: "" });
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setErr("");
    setMsg("");
    setBusy(true);
    try {
      await api("/security/password", { method: "POST", token, body: f });
      setMsg("Password changed");
      setF({ currentPassword: "", newPassword: "", code: "" });
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save}>
      {msg && <div className="toast won">{msg}</div>}
      {err && <div className="error">{err}</div>}
      {status.hasPassword && (
        <>
          <label className="field-label" style={{ marginTop: 0 }}>Current password</label>
          <input className="input" type="password" value={f.currentPassword} onChange={set("currentPassword")} required />
        </>
      )}
      <label className="field-label" style={{ marginTop: 0 }}>New password (min 8 characters)</label>
      <input className="input" type="password" value={f.newPassword} onChange={set("newPassword")} required minLength={8} />
      {status.totpEnabled && (
        <>
          <label className="field-label" style={{ marginTop: 0 }}>Authenticator code</label>
          <input className="input" value={f.code} onChange={set("code")} required />
        </>
      )}
      <button className="btn btn-sm" disabled={busy}>Change password</button>
    </form>
  );
}

export default function Profile() {
  const { token } = useAuth();
  const [tab, setTab] = useState("details");
  const [status, setStatus] = useState(null);

  const reload = () => api("/security/status", { token }).then(setStatus).catch(console.error);
  useEffect(() => { reload(); }, []);

  return (
    <div>
      <h2 className="page-title">Profile and security</h2>
      <div className="panel" style={{ maxWidth: 520 }}>
        <div className="tabs" style={{ marginBottom: 18 }}>
          <button className={tab === "details" ? "on" : ""} onClick={() => setTab("details")}>Details</button>
          <button className={tab === "security" ? "on" : ""} onClick={() => setTab("security")}>Security</button>
        </div>
        {tab === "details" && <Details token={token} />}
        {tab === "security" && status && (
          <>
            <h4 style={{ marginBottom: 10 }}>Authenticator app</h4>
            <TwoFactor token={token} status={status} reload={reload} />
            <h4 style={{ margin: "26px 0 10px" }}>Password</h4>
            <Password token={token} status={status} />
          </>
        )}
      </div>
    </div>
  );
}
