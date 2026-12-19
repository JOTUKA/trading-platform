import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";

const fmt = (n) => new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

export default function Admin() {
  const { user, token } = useAuth();
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");

  const load = () =>
    api("/admin/withdrawals?status=pending", { token })
      .then((d) => setItems(d.withdrawals))
      .catch((e) => setError(e.message));

  useEffect(() => { load(); }, []);

  if (user.role === "user") return <Navigate to="/dashboard" replace />;

  const act = async (id, action) => {
    const msg = action === "approve" ? "Confirm you have paid this user via M-Pesa?" : "Reject and refund this withdrawal?";
    if (!window.confirm(msg)) return;
    setError("");
    try {
      await api(`/admin/withdrawals/${id}/${action}`, { method: "POST", token });
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div>
      <h2 className="page-title">Pending withdrawals</h2>
      {error && <div className="error">{error}</div>}
      <div className="panel">
        {items.length === 0 ? (
          <div className="empty" style={{ padding: 20 }}>No pending withdrawals.</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>User</th><th>Phone</th><th>USD</th><th>Pay out (KES)</th><th>Requested</th><th></th></tr></thead>
              <tbody>
                {items.map((w) => (
                  <tr key={w.id}>
                    <td>{w.email}</td>
                    <td>{w.phone}</td>
                    <td>{fmt(w.amountUsd)}</td>
                    <td><strong>{w.amountKes.toLocaleString()}</strong></td>
                    <td className="muted">{new Date(w.createdAt).toLocaleString()}</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <button className="btn btn-sm" onClick={() => act(w.id, "approve")}>Mark paid</button>{" "}
                      <button className="btn btn-sm btn-ghost" onClick={() => act(w.id, "reject")}>Reject</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="muted" style={{ marginTop: 12 }}>
        Send the KES amount to the phone number via M-Pesa, then press Mark paid. Automatic B2C payouts can replace this step later.
      </p>
    </div>
  );
}
