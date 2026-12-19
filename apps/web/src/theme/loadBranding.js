const API = import.meta.env.VITE_API_URL || "http://localhost:4000";

export async function loadBranding() {
  const res = await fetch(`${API}/api/tenant/branding`, {
    headers: { "x-tenant-domain": window.location.hostname },
  });
  if (!res.ok) throw new Error("Tenant not found");
  const data = await res.json();
  const root = document.documentElement;
  root.style.setProperty("--primary", data.branding.primaryColor);
  root.style.setProperty("--secondary", data.branding.secondaryColor);
  document.title = data.name;
  return data;
}
