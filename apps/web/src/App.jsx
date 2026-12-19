import { useEffect, useState } from "react";
import { loadBranding } from "./theme/loadBranding";

export default function App() {
  const [tenant, setTenant] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadBranding().then(setTenant).catch((e) => setError(e.message));
  }, []);

  if (error) return <p style={{ padding: 24 }}>{error}</p>;
  if (!tenant) return <p style={{ padding: 24 }}>Loading...</p>;

  const { name, branding } = tenant;
  return (
    <div style={{ fontFamily: "system-ui, sans-serif" }}>
      <header style={{ background: "var(--primary)", color: "#fff", padding: 16, display: "flex", alignItems: "center", gap: 12 }}>
        {branding.logoUrl && <img src={branding.logoUrl} alt={name} height={32} />}
        <strong>{name}</strong>
      </header>
      <main style={{ padding: 24 }}>
        <button style={{ background: "var(--secondary)", border: 0, padding: "10px 18px", borderRadius: 6, cursor: "pointer" }}>
          Get started
        </button>
      </main>
    </div>
  );
}
