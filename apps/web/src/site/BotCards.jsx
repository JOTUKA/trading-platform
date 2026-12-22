import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function BotCards({ bots, currency }) {
  const { user } = useAuth();
  if (!bots.length) return null;
  return (
    <div className="bd-bots">
      {bots.map((b) => (
        <article className="bd-bot" key={b.slug}>
          <div className="bd-bot-style">{b.style}</div>
          <h3>{b.name}</h3>
          <p>{b.description}</p>
          <div className="bd-bot-foot">
            <div>
              <strong>{Number(b.price).toLocaleString("en-US")}</strong>
              <span>{currency}</span>
              <small>one-time licence</small>
            </div>
            <Link className="bd-btn small" to={user ? "/bots" : "/signup"}>Get this bot</Link>
          </div>
        </article>
      ))}
    </div>
  );
}
