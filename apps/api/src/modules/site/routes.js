import { Router } from "express";
import { quotePayout, CONTRACT_TYPES, SYMBOLS } from "@platform/engine";
import { tenantLimits } from "../contracts/service.js";
import { paymentSettings } from "../payments/service.js";

const router = Router();

const DEFAULT_CONTENT = {
  heroTitle: "Trade synthetic indices around the clock",
  heroSubtitle: "Pick a market, predict the last digit and see your result in seconds. Fund your account with M-Pesa.",
  whatsapp: "",
  phone: "",
};

router.get("/", (req, res) => {
  const s = req.tenant.settings || {};
  const { houseEdge, minStake, maxStake } = tenantLimits(s);
  const pay = paymentSettings(s);
  const l = s.legal || {};
  const currency = s.currency || "USD";

  // payout per 1 staked, computed from the same rules the trading engine uses
  const mult = (type, b) => quotePayout(type, b, 100, houseEdge) / 100;
  const contracts = Object.entries(CONTRACT_TYPES).map(([type, def]) => {
    const ms = [];
    if (!def.needsBarrier) ms.push(mult(type, null));
    else for (let b = def.barriers[0]; b <= def.barriers[1]; b++) ms.push(mult(type, b));
    return { type, label: def.label, minMultiplier: Math.min(...ms), maxMultiplier: Math.max(...ms) };
  });

  const level1 = Number(((s.referralRate ?? 0) * houseEdge * 100).toFixed(3));
  const paymentMethods = s.paymentMethods || [
    { id: "mpesa", name: "M-Pesa", region: "Kenya", status: "live", deposit: `${pay.minDeposit} - ${pay.maxDeposit}`, withdrawal: `from ${pay.minWithdrawal}`, depositTime: "On M-Pesa confirmation", withdrawalTime: "Reviewed before payout" },
    { id: "bank", name: "Bank transfer", region: "By country", status: "soon", deposit: "-", withdrawal: "-", depositTime: "-", withdrawalTime: "-" },
    { id: "crypto", name: "Cryptocurrency", region: "Worldwide", status: "soon", deposit: "-", withdrawal: "-", depositTime: "-", withdrawalTime: "-" },
    { id: "card", name: "Visa / Mastercard", region: "By country", status: "soon", deposit: "-", withdrawal: "-", depositTime: "-", withdrawalTime: "-" },
  ];

  res.json({
    name: req.tenant.name,
    branding: req.tenant.branding,
    content: { ...DEFAULT_CONTENT, ...(s.site || {}) },
    limits: { minDeposit: pay.minDeposit, maxDeposit: pay.maxDeposit, minWithdrawal: pay.minWithdrawal, minStake, maxStake, houseEdge, currency },
    contracts,
    markets: SYMBOLS.map(({ symbol, name, vol }) => ({ symbol, name, vol })),
    paymentMethods,
    referral: { levels: Math.min(Math.max(s.referralLevels ?? 1, 0), 2), level1Percent: level1, level2Percent: Number((level1 / 2).toFixed(3)) },
    company: { name: l.companyName || "", address: l.companyAddress || "", supportEmail: l.supportEmail || "", license: l.licenseDetails || "" },
  });
});

export default router;
