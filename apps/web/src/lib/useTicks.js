import { useEffect, useState } from "react";
import { api } from "./api";
import { WS_URL } from "./config";

export function useTicks(symbol, count = 120) {
  const [ticks, setTicks] = useState([]);

  useEffect(() => {
    let ws, timer;
    let closed = false;
    setTicks([]);

    const connect = () => {
      ws = new WebSocket(WS_URL);
      ws.onmessage = (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.type !== "ticks") return;
        const t = msg.ticks.find((x) => x.s === symbol);
        if (!t) return;
        setTicks((prev) =>
          prev.length && prev[prev.length - 1].t >= t.t ? prev : [...prev, { t: t.t, p: t.p }].slice(-count)
        );
      };
      ws.onclose = () => {
        if (!closed) timer = setTimeout(connect, 2000);
      };
    };

    api(`/markets/${symbol}/ticks?count=${count}`)
      .then((d) => { if (!closed) setTicks(d.ticks); })
      .catch(console.error)
      .finally(() => { if (!closed) connect(); });

    return () => {
      closed = true;
      clearTimeout(timer);
      ws && ws.close();
    };
  }, [symbol, count]);

  return ticks;
}
