import { Link } from "react-router-dom";

export default function RiskFooter() {
  return (
    <div className="risk-footer">
      Trading synthetic indices carries a high risk of losing your entire stake, and most users lose money. Only trade with money you can afford to lose. 18+ only.{" "}
      <Link to="/legal/risk">Risk disclosure</Link> | <Link to="/legal/terms">Terms</Link> | <Link to="/legal/privacy">Privacy</Link> | <Link to="/legal/responsible">Responsible trading</Link>
    </div>
  );
}
