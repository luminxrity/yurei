import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, DEFAULT_AVATAR } from "./api";

const Ctx = createContext(null);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [catalog, setCatalog] = useState({ collections: [], products: [], can_early: false, tiers: [] });
  const [cart, setCart] = useState(() => {
    try { return JSON.parse(localStorage.getItem("yurei_cart") || "[]"); } catch { return []; }
  });
  const [guestAvatar, setGuestAvatar] = useState(() => {
    try { return JSON.parse(localStorage.getItem("yurei_avatar")) || DEFAULT_AVATAR; } catch { return DEFAULT_AVATAR; }
  });

  const loadCatalog = useCallback(async () => {
    try {
      const { data } = await api.get("/catalog");
      setCatalog({
        collections: Array.isArray(data?.collections) ? data.collections : [],
        products: Array.isArray(data?.products) ? data.products : [],
        can_early: !!data?.can_early,
        tiers: Array.isArray(data?.tiers) ? data.tiers : [],
      });
    } catch { /* catalog stays empty */ }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const { data } = await api.get("/auth/me");
      setUser(data);
    } catch {
      setUser(false);
    }
  }, []);

  useEffect(() => { refreshUser(); }, [refreshUser]);
  useEffect(() => { loadCatalog(); }, [loadCatalog, user?.id, user?.points]);
  useEffect(() => { localStorage.setItem("yurei_cart", JSON.stringify(cart)); }, [cart]);
  useEffect(() => { localStorage.setItem("yurei_avatar", JSON.stringify(guestAvatar)); }, [guestAvatar]);

  const onAuth = (data) => {
    localStorage.setItem("yurei_token", data.token);
    setUser(data.user);
  };
  const logout = async () => {
    try { await api.post("/auth/logout"); } catch { /* ignore */ }
    localStorage.removeItem("yurei_token");
    setUser(false);
  };
  const addToCart = (item) =>
    setCart((c) => {
      const i = c.findIndex((x) => x.slug === item.slug && x.colorway === item.colorway && x.size === item.size);
      if (i >= 0) return c.map((x, j) => (j === i ? { ...x, qty: Math.min(10, x.qty + 1) } : x));
      return [...c, { ...item, qty: 1 }];
    });
  const avatar = user?.avatar?.gender ? user.avatar : guestAvatar;

  return (
    <Ctx.Provider value={{ user, setUser, refreshUser, onAuth, logout, catalog, loadCatalog, cart, setCart, addToCart, avatar, setGuestAvatar }}>
      {children}
    </Ctx.Provider>
  );
}

export const useApp = () => useContext(Ctx);
