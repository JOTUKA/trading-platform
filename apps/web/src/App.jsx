import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { loadBranding } from "./theme/loadBranding";
import { AuthProvider, useAuth } from "./context/AuthContext";
import AuthLayout from "./components/AuthLayout";
import AppLayout from "./components/AppLayout";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Home from "./pages/Home";
import Trade from "./pages/Trade";
import Portfolio from "./pages/Portfolio";
import Referrals from "./pages/Referrals";
import Wallet from "./pages/Wallet";
import Admin from "./pages/Admin";
import Profile from "./pages/Profile";
import Legal from "./pages/Legal";
import ComingSoon from "./pages/ComingSoon";
import { siteRoutes } from "./site/routes";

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
            <Route path="/trade" element={<Trade />} />
            <Route path="/portfolio" element={<Portfolio />} />
            <Route path="/bots" element={<ComingSoon title="Bots" text="The bot marketplace is coming soon." />} />
            <Route path="/wallet" element={<Wallet />} />
            <Route path="/referrals" element={<Referrals />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/profile" element={<Profile />} />
          </Route>

          {siteRoutes(tenant)}
          <Route path="/legal/:slug" element={<Legal tenant={tenant} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
