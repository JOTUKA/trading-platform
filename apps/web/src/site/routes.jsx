import { Route } from "react-router-dom";
import SiteLayout from "./SiteLayout";
import SiteHome from "./pages/SiteHome";
import Markets from "./pages/Markets";
import Trading from "./pages/Trading";
import Payments from "./pages/Payments";
import Fairness from "./pages/Fairness";
import ContentPage from "./pages/ContentPage";

export const siteRoutes = (tenant) => (
  <Route element={<SiteLayout tenant={tenant} />}>
    <Route path="/" element={<SiteHome />} />
    <Route path="/markets" element={<Markets />} />
    <Route path="/trading" element={<Trading />} />
    <Route path="/payments" element={<Payments />} />
    <Route path="/fairness" element={<Fairness />} />
    <Route path="/bots" element={<ContentPage page="bots" />} />
    <Route path="/partners" element={<ContentPage page="partners" />} />
    <Route path="/security" element={<ContentPage page="security" />} />
    <Route path="/about" element={<ContentPage page="about" />} />
    <Route path="/help" element={<ContentPage page="help" />} />
    <Route path="/contact" element={<ContentPage page="contact" />} />
  </Route>
);
