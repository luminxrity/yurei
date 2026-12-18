import React, { useEffect, Suspense, lazy } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { Canvas, useFrame } from "@react-three/fiber";
import { View } from "@react-three/drei";
import * as THREE from "three";
import { Toaster } from "./components/ui/sonner";
import { AppProvider } from "./lib/store";
import { Nav, Footer } from "./components/Layout";
import Home from "./pages/Home";
import Shop from "./pages/Shop";
import Collection from "./pages/Collection";
import Product from "./pages/Product";
import Auth from "./pages/Auth";
import Profile from "./pages/Profile";
import Cart from "./pages/Cart";
import Support from "./pages/Support";
import PaymentResult from "./pages/PaymentResult";

const Admin = lazy(() => import("./pages/Admin"));

function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const t = setTimeout(() => {
        const el = document.querySelector(hash);
        if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 80, behavior: "auto" });
      }, 120);
      return () => clearTimeout(t);
    }
    window.scrollTo(0, 0);
    return undefined;
  }, [pathname, hash]);
  return null;
}

function Main({ children }) {
  const { pathname } = useLocation();
  return <main className={pathname === "/" ? "" : "pt-20"}>{children}</main>;
}

function ClearEachFrame() {
  useFrame(({ gl }) => {
    gl.setScissorTest(false);
    gl.clear(true, true, true);
  }, -1);
  return null;
}

function GlobalCanvas() {
  return (
    <Canvas eventSource={document.getElementById("root")} eventPrefix="client"
      style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 40 }}
      dpr={[1, 1.6]}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.35 }}>
      <ClearEachFrame />
      <View.Port />
    </Canvas>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <div className="min-h-screen">
          <ScrollManager />
          <Nav />
          <Main>
            <Suspense fallback={<div className="min-h-screen" />}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/shop" element={<Shop />} />
                <Route path="/collection/:slug" element={<Collection />} />
                <Route path="/produit/:slug" element={<Product />} />
                <Route path="/connexion" element={<Auth />} />
                <Route path="/profil" element={<Profile />} />
                <Route path="/panier" element={<Cart />} />
                <Route path="/support" element={<Support />} />
                <Route path="/payment/success" element={<PaymentResult ok />} />
                <Route path="/payment/cancel" element={<PaymentResult />} />
                <Route path="/admin" element={<Admin />} />
              </Routes>
            </Suspense>
          </Main>
          <Footer />
          <GlobalCanvas />
          <Toaster theme="light" position="bottom-center" />
        </div>
      </BrowserRouter>
    </AppProvider>
  );
}
