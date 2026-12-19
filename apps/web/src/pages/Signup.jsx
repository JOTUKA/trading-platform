import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Captcha from "../components/Captcha";

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ fullName: "", email: "", password: "", ref: params.get("ref") || "" });
  const [captcha, setCaptcha] = useState("");
  const [reset, setReset] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await signup({ ...form, captchaToken: captcha });
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
      setReset((n) => n + 1);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card" onSubmit={submit}>
      <h2>Create account</h2>
      {error && <div className="error">{error}</div>}
      <label>Full name</label>
      <input className="input" value={form.fullName} onChange={set("fullName")} required />
      <label>Email</label>
      <input className="input" type="email" value={form.email} onChange={set("email")} required />
      <label>Password (min 8 characters)</label>
      <input className="input" type="password" value={form.password} onChange={set("password")} required minLength={8} />
      <label>Referral code (optional)</label>
      <input className="input" value={form.ref} onChange={set("ref")} />
      <Captcha onToken={setCaptcha} resetKey={reset} />
      <button className="btn" disabled={busy}>{busy ? "Please wait..." : "Sign up"}</button>
      <p className="muted" style={{ marginTop: 14 }}>Already registered? <Link to="/login">Log in</Link></p>
    </form>
  );
}
