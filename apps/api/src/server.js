import http from "http";
import express from "express";
import cors from "cors";
import helmet from "helmet";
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
import { registerSettlement } from "./modules/contracts/settlement.js";
import { startTicker } from "./services/ticker.js";

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => res.json({ ok: true, service: "api" }));

app.use("/hooks", hookRoutes);
app.use("/api", resolveTenant);
app.use("/api/tenant", tenantRoutes);
app.use("/api/auth", authRoutes);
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
registerSettlement();
await startTicker(server);

const port = process.env.PORT || 4000;
server.listen(port, () => console.log(`API running on http://localhost:${port}`));


