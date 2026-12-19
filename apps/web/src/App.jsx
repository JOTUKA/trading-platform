import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { loadBranding } from "./theme/loadBranding";
import { AuthProvider, useAuth } from "./context/AuthContext";
import AuthLayout from "./components/AuthLayout";
import AppLayout from "./components/AppLayout";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Home from "./pages/Home";
import ComingSoon from "./pages/ComingSoon";

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p style={{ padding: 24 }}>Loading...</p>;
  return user ? children : <Navigate to="/login" replace />;
}

function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <Navigate to="/dashboard" replace /> : children;
}

export default function App() {
  const [tenant, setTenant] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadBranding().then(setTenant).catch((e) => setError(e.message));
  }, []);

  if (error) return <p style={{ padding: 24 }}>{error}</p>;
  if (!tenant) return <p style={{ padding: 24 }}>Loading...</p>;

  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<GuestOnly><AuthLayout tenant={tenant} /></GuestOnly>}>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
          </Route>

          <Route element={<Protected><AppLayout tenant={tenant} /></Protected>}>
            <Route path="/dashboard" element={<Home />} />
            <Route path="/trade" element={<ComingSoon title="Trade" text="The trading terminal is coming in the next phase." />} />
            <Route path="/bots" element={<ComingSoon title="Bots" text="The bot marketplace is coming soon." />} />
            <Route path="/portfolio" element={<ComingSoon title="Portfolio" text="Your open and closed trades will appear here." />} />
            <Route path="/wallet" element={<ComingSoon title="Wallet" text="M-Pesa, card and crypto deposits are coming in the payments phase." />} />
            <Route path="/referrals" element={<ComingSoon title="Referrals" text="Your referral tree and earnings will appear here." />} />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
