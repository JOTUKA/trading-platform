import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Captcha from "../components/Captcha";

export default function Login() {
  const { login, verify2fa } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [captcha, setCaptcha] = useState("");
  const [reset, setReset] = useState(0);
  const [challenge, setChallenge] = useState(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const r = await login(email, password, captcha);
      if (r.requires2fa) setChallenge(r.challenge);
      else navigate("/dashboard");
    } catch (err) {
      setError(err.message);
      setReset((n) => n + 1);
    } finally {
      setBusy(false);
    }
  };

  const submit2fa = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await verify2fa(challenge, code);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (challenge) {
    return (
      <form className="card" onSubmit={submit2fa}>
        <h2>Two-step verification</h2>
        <p className="muted" style={{ marginBottom: 14 }}>
          Enter the 6-digit code from your authenticator app, or one of your recovery codes.
        </p>
        {error && <div className="error">{error}</div>}
        <input className="input" autoFocus autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} required />
        <button className="btn" disabled={busy || !code}>{busy ? "Please wait..." : "Verify"}</button>
      </form>
    );
  }

  return (
    <form className="card" onSubmit={submit}>
      <h2>Log in</h2>
      {error && <div className="error">{error}</div>}
      <label>Email</label>
      <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <label>Password</label>
      <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      <Captcha onToken={setCaptcha} resetKey={reset} />
      <button className="btn" disabled={busy}>{busy ? "Please wait..." : "Log in"}</button>
      <p className="muted" style={{ marginTop: 14 }}>No account? <Link to="/signup">Sign up</Link></p>
    </form>
  );
}
