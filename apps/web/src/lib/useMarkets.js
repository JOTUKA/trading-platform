import { useEffect, useState } from "react";
import { api } from "./api";
import { WS_URL } from "./config";

export function useMarkets() {
  const [markets, setMarkets] = useState([]);

  useEffect(() => {
    let ws, timer;
    let closed = false;

    api("/markets").then((d) => setMarkets(d.markets)).catch(console.error);

    const connect = () => {
      ws = new WebSocket(WS_URL);
      ws.onmessage = (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.type !== "ticks") return;
        setMarkets((prev) =>
          prev.map((m) => {
            const t = msg.ticks.find((x) => x.s === m.symbol);
            if (!t) return m;
            const spark = [...m.spark, t.p].slice(-300);
            return { ...m, price: t.p, spark, change5m: ((t.p - spark[0]) / spark[0]) * 100 };
          })
        );
      };
      ws.onclose = () => {
        if (!closed) timer = setTimeout(connect, 2000);
      };
    };
    connect();

    return () => {
      closed = true;
      clearTimeout(timer);
      ws && ws.close();
    };
  }, []);

  return markets;
}
