import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { currentDocs, pendingConsents, recordConsents, render } from "./service.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const docs = await currentDocs(req.tenant.id);
    res.json({ documents: docs.map(({ slug, title, version }) => ({ slug, title, version })) });
  } catch (e) {
    next(e);
  }
});

router.get("/status", requireAuth, async (req, res, next) => {
  try {
    res.json({ pending: await pendingConsents(req.tenant, req.user.id) });
  } catch (e) {
    next(e);
  }
});

router.post("/accept", requireAuth, async (req, res, next) => {
  try {
    await recordConsents(req, req.tenant, req.user.id);
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

router.get("/:slug", async (req, res, next) => {
  try {
    const d = (await currentDocs(req.tenant.id)).find((x) => x.slug === req.params.slug);
    if (!d) return res.status(404).json({ error: "Document not found" });
    const { text, missing } = render(d.body, req.tenant);
    res.json({
      slug: d.slug,
      title: d.title,
      version: d.version,
      body: text,
      draft: missing || !req.tenant.settings?.legal?.reviewedByLawyer,
    });
  } catch (e) {
    next(e);
  }
});

export default router;
