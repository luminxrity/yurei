import { useCallback, useEffect, useState } from "react";
import { api, errMsg } from "./api";

export function useLook(collection, colorway, user) {
  const [res, setRes] = useState(null);
  const [err, setErr] = useState("");
  const body = useCallback(() => ({ collection, colorway, origin_url: window.location.origin }), [collection, colorway]);
  const lookup = useCallback(async () => {
    try {
      const { data } = await api.post("/looks/lookup", body());
      setRes(data);
    } catch { /* fallback image */ }
  }, [body]);

  useEffect(() => {
    if (!collection || !colorway) return;
    setRes(null);
    lookup();
  }, [collection, colorway, lookup, user?.id, user?.avatar]);

  useEffect(() => {
    if (res?.own?.status !== "running") return undefined;
    const t = setTimeout(lookup, 6000);
    return () => clearTimeout(t);
  }, [res, lookup]);

  const generate = async () => {
    setErr("");
    try {
      const { data } = await api.post("/looks/generate", body());
      setRes((r) => ({ ...(r || {}), own: data }));
    } catch (e) { setErr(errMsg(e)); }
  };
  const own = res?.own;
  const shown = own?.status === "ready" ? own : res?.default || (own?.status === "running" ? own : null);
  return { own, def: res?.default, shown, generate, err };
}
