export async function requireHuman(req, res, next) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    if (process.env.NODE_ENV === "production") return res.status(503).json({ error: "Verification unavailable" });
    return next();
  }
  const token = req.body?.captchaToken;
  if (!token) return res.status(400).json({ error: "Please complete the human check" });
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: String(token), remoteip: req.ip || "" }),
    });
    const d = await r.json();
    if (!d.success) return res.status(400).json({ error: "Human check failed. Please try again." });
    next();
  } catch {
    res.status(503).json({ error: "Verification service unavailable" });
  }
}
