import http from "http";
import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { corsMw } from "./middleware/cors.js";
import { resolveTenant } from "./middleware/tenant.js";
import tenantRoutes from "./modules/tenants/routes.js";
import authRoutes from "./modules/auth/routes.js";
import walletRoutes from "./modules/wallet/routes.js";
import marketRoutes from "./modules/markets/routes.js";
import contractRoutes from "./modules/contracts/routes.js";
import referralRoutes from "./modules/referrals/routes.js";
import paymentRoutes from "./modules/payments/routes.js";
import hookRoutes from "./modules/payments/hooks.js";
import adminRoutes from "./modules/admin/routes.js";
import securityRoutes from "./modules/security/routes.js";
import profileRoutes from "./modules/profile/routes.js";
import legalRoutes from "./modules/legal/routes.js";
import siteRoutes from "./modules/site/routes.js";
import privacyRoutes from "./modules/privacy/routes.js";
import { seedLegal } from "./modules/legal/service.js";
import { registerSettlement } from "./modules/contracts/settlement.js";
import { startTicker } from "./services/ticker.js";

const app = express();
app.set("trust proxy", process.env.TRUST_PROXY === "1" ? 1 : false);
app.use(helmet());
app.use(corsMw);
app.use(express.json({ limit: "100kb" }));

const limiter = (windowMs, limit) =>
  rateLimit({ windowMs, limit, standardHeaders: true, legacyHeaders: false, message: { error: "Too many requests. Please slow down." } });

app.get("/health", (req, res) => res.json({ ok: true, service: "api" }));
app.use("/hooks", hookRoutes);

app.use("/api", limiter(60_000, 300));
app.use("/api/auth/login", limiter(15 * 60_000, 30));
app.use("/api/auth/signup", limiter(60 * 60_000, 20));
app.use("/api/auth/2fa", limiter(15 * 60_000, 30));
app.use("/api/security", limiter(15 * 60_000, 30));
app.use("/api/privacy", limiter(15 * 60_000, 20));
app.use("/api/payments/deposits", limiter(60_000, 10));
app.use("/api/payments/withdrawals", limiter(60_000, 5));

app.use("/api", resolveTenant);
app.use("/api/tenant", tenantRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/security", securityRoutes);
app.use("/api/legal", legalRoutes);
app.use("/api/site", siteRoutes);
app.use("/api/privacy", privacyRoutes);
app.use("/api/wallet", walletRoutes);
app.use("/api/markets", marketRoutes);
app.use("/api/contracts", contractRoutes);
app.use("/api/referrals", referralRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/admin", adminRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Server error" });
});

const server = http.createServer(app);
await seedLegal();
registerSettlement();
await startTicker(server);

const port = process.env.PORT || 4000;
server.listen(port, () => console.log(`API running on http://localhost:${port}`));






