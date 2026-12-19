import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Header({ tenant }) {
  const { user, logout } = useAuth();
  const { name, branding } = tenant;
  return (
    <header className="header">
      <Link to="/" className="row">
        {branding.logoUrl && <img src={branding.logoUrl} alt={name} height={32} />}
        <strong>{name}</strong>
      </Link>
      <div className="row">
        {user ? (
          <>
            <span className="muted" style={{ color: "#fff" }}>{user.email}</span>
            <button className="btn btn-sm" style={{ background: "var(--secondary)", color: "#111" }} onClick={logout}>
              Log out
            </button>
          </>
        ) : (
          <>
            <Link to="/login">Log in</Link>
            <Link to="/signup">Sign up</Link>
          </>
        )}
      </div>
    </header>
  );
}
