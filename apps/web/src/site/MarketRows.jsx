import { Link } from "react-router-dom";
import { Tag } from "./ui";

export default function MarketRows({ categories, liveTo = "/markets", liveLabel = "See live prices" }) {
  return (
    <div className="bd-rows">
      {categories.map((c) => (
        <div className="bd-row" key={c.id}>
          <div>
            <h3>{c.name}</h3>
            <p>{c.text}</p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {c.status === "live" && liveTo && <Link to={liveTo} style={{ fontWeight: 600 }}>{liveLabel}</Link>}
            <Tag status={c.status} />
          </div>
        </div>
      ))}
    </div>
  );
}
