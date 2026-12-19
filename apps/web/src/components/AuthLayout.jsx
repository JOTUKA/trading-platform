import { Outlet } from "react-router-dom";

export default function AuthLayout({ tenant }) {
  const { name, branding } = tenant;
  return (
    <div className="auth-wrap">
      <div className="auth-brand">
        {branding.logoUrl && <img src={branding.logoUrl} alt={name} />}
        <span>{name}</span>
      </div>
      <Outlet />
    </div>
  );
}
