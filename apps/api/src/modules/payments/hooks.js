import { Router } from "express";
import crypto from "crypto";
import { completeDeposit, failDeposit } from "./service.js";

const router = Router();

// Safaricom calls this with no tenant header, so it lives outside /api.
// The secret in the URL stops anyone else from posting fake confirmations.
router.post("/mpesa/:secret", async (req, res) => {
  const expected = process.env.MPESA_CALLBACK_SECRET || "";
  const given = String(req.params.secret);
  const ok =
    expected.length > 0 &&
    given.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected));
  if (!ok) return res.status(403).json({});

  try {
    const cb = req.body?.Body?.stkCallback;
    if (cb?.CheckoutRequestID) {
      if (cb.ResultCode === 0) {
        const items = cb.CallbackMetadata?.Item || [];
        const get = (n) => items.find((i) => i.Name === n)?.Value;
        await completeDeposit({
          ref: cb.CheckoutRequestID,
          paidKes: get("Amount"),
          receipt: get("MpesaReceiptNumber"),
        });
      } else {
        await failDeposit({ ref: cb.CheckoutRequestID, reason: cb.ResultDesc });
      }
    }
  } catch (e) {
    console.error("mpesa callback error:", e.message);
  }
  res.json({ ResultCode: 0, ResultDesc: "Accepted" });
});

export default router;
