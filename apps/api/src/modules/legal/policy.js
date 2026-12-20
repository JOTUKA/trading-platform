export function countryAllowed(settings, code) {
  const c = String(code || "").toUpperCase();
  if (!c) return false;
  const allow = settings?.allowedCountries;
  if (Array.isArray(allow) && allow.length) return allow.includes(c);
  return !(settings?.blockedCountries ?? []).includes(c);
}

// Only trusted when the API sits behind Cloudflare (set TRUST_CLOUDFLARE=1)
export function ipCountry(req) {
  if (process.env.TRUST_CLOUDFLARE !== "1") return null;
  const c = String(req.headers["cf-ipcountry"] || "").toUpperCase();
  return /^[A-Z]{2}$/.test(c) && c !== "XX" ? c : null;
}
