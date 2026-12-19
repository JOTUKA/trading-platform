import { Router } from "express";

const router = Router();

router.get("/branding", (req, res) => {
  const { name, slug, branding } = req.tenant;
  res.json({ name, slug, branding });
});

export default router;
