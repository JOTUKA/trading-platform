import { API_URL } from "../lib/config";

export async function loadBranding() {
  const res = await fetch(`${API_URL}/api/tenant/branding`, {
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
