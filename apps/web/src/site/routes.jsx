import { Route } from "react-router-dom";
import SiteLayout from "./SiteLayout";
import SiteHome from "./pages/SiteHome";

export const siteRoutes = (tenant) => (
  <Route element={<SiteLayout tenant={tenant} />}>
    <Route path="/" element={<SiteHome />} />
  </Route>
);
