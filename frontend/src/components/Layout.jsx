import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useApp } from "../lib/store";

const LINKS = [
  ["/shop", "Les pièces", "nav-collections"],
  ["/#lookbook", "Lookbook", "nav-lookbook"],
  ["/#club", "Le Club", "nav-club"],
  ["/support", "Assistance", "nav-support"],
];

export const BrandMark = ({ className = "" }) => (
  <img src="/assets/brand/logo-yurei-anthracite.png" alt="YUREI" className={`h-9 w-auto sm:h-10 ${className}`} />
);

function useScrolled(px = 40) {
  const [s, setS] = useState(false);
  useEffect(() => {
    const f = () => setS(window.scrollY > px);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, [px]);
  return s;
}

function MobileMenu({ account, admin }) {
  const links = [...LINKS, [account, "Compte", "nav-account"], ...(admin ? [["/admin", "Atelier", "nav-admin"]] : [])];
  return (
    <div className="fixed inset-x-0 bottom-0 top-[82px] overflow-y-auto border-t border-line bg-bone px-5 py-12 md:hidden" data-testid="nav-mobile-menu">
      {links.map(([to, l, id]) => (
        <Link key={id} to={to} className="block border-b border-line py-5 font-display text-4xl text-ink" data-testid={`${id}-mobile`}>{l}</Link>
      ))}
    </div>
  );
}

export function Nav() {
  const { user, cart } = useApp();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const scrolled = useScrolled(40);
  useEffect(() => { setOpen(false); }, [loc.pathname, loc.hash]);
  const count = cart.reduce((a, b) => a + b.qty, 0);
  const admin = user?.role === "admin";
  const account = user ? "/profil" : "/connexion";
  const clear = loc.pathname === "/" && !scrolled && !open;
  const transparent = scrolled && !open;
  return (
    <header className={`fixed inset-x-0 top-0 z-50 ${transparent ? "nav-transparent" : clear ? "nav-clear" : "nav-solid"}`} data-testid="site-nav">
      <div className="mx-auto grid h-[82px] max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 sm:px-10">
        <nav className="hidden items-center gap-10 md:flex">
          {LINKS.map(([to, l, id]) => <Link key={id} to={to} className="nav-link" data-testid={id}>{l}</Link>)}
        </nav>
        <button className="nav-link justify-self-start md:hidden" onClick={() => setOpen(!open)} data-testid="nav-menu-toggle">{open ? "Fermer" : "Menu"}</button>
        <Link to="/" className="justify-self-center" data-testid="nav-logo"><BrandMark /></Link>
        <div className="flex items-center justify-end gap-7 sm:gap-9">
          {admin && <Link to="/admin" className="nav-link hidden md:inline" data-testid="nav-admin">Atelier</Link>}
          <Link to={account} className="nav-link hidden md:inline" data-testid="nav-account">Compte</Link>
          <Link to="/panier" className="nav-link" data-testid="nav-cart">
            <span data-testid="nav-cart-text">Panier (<span data-testid="nav-cart-count">{count}</span>)</span>
          </Link>
        </div>
      </div>
      {open && <MobileMenu account={account} admin={admin} />}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-line px-5 py-14 sm:px-10" data-testid="site-footer">
      <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-6 text-xs text-ink-2 sm:flex-row sm:items-center">
        <span>© {new Date().getFullYear()} YUREI. Le vêtement, dans sa forme essentielle.</span>
        <div className="flex flex-wrap gap-8">
          <Link to="/shop" className="label text-ink-2 hover:text-ink" data-testid="footer-collections">Collections</Link>
          <Link to="/profil" className="label text-ink-2 hover:text-ink" data-testid="footer-profil">Profil</Link>
          <Link to="/support" className="label text-ink-2 hover:text-ink" data-testid="footer-support">Support client</Link>
          <a href="/#faq" className="label text-ink-2 hover:text-ink" data-testid="footer-faq">FAQ</a>
        </div>
      </div>
    </footer>
  );
}
