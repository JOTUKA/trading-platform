const base = () =>
  process.env.MPESA_ENV === "production" ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke";

let cached = { token: null, exp: 0 };

async function getToken() {
  if (cached.token && cached.exp > Date.now()) return cached.token;
  const auth = Buffer.from(`${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`).toString("base64");
  const r = await fetch(`${base()}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` },
  });
  if (!r.ok) throw new Error("M-Pesa authentication failed");
  const d = await r.json();
  cached = { token: d.access_token, exp: Date.now() + (Number(d.expires_in) - 60) * 1000 };
  return cached.token;
}

// Daraja timestamp: YYYYMMDDHHmmss in East Africa Time
const timestamp = () => new Date(Date.now() + 3 * 3600 * 1000).toISOString().replace(/[-:T.Z]/g, "").slice(0, 14);

export async function initiateDeposit({ phone, amountKes }) {
  const token = await getToken();
  const ts = timestamp();
  const shortcode = process.env.MPESA_SHORTCODE;
  const password = Buffer.from(shortcode + process.env.MPESA_PASSKEY + ts).toString("base64");

  const r = await fetch(`${base()}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      BusinessShortCode: shortcode,
      Password: password,
      Timestamp: ts,
      TransactionType: "CustomerPayBillOnline", // use CustomerBuyGoodsOnline for a Till number
      Amount: amountKes,
      PartyA: phone,
      PartyB: shortcode,
      PhoneNumber: phone,
      CallBackURL: `${process.env.CALLBACK_BASE_URL}/hooks/mpesa/${process.env.MPESA_CALLBACK_SECRET}`,
      AccountReference: "Deposit",
      TransactionDesc: "Account deposit",
    }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.ResponseCode !== "0") throw new Error(d.errorMessage || d.ResponseDescription || "STK push failed");
  return { providerRef: d.CheckoutRequestID };
}
