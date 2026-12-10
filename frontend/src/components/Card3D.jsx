import React, { useRef, useState } from "react";

export const CARD_COLORS = {
  albatre: { label: "Albâtre", min: 0, bg: "#F4F2EE", edge: "#DCD8D0", fg: "#1A1A1A", dark: false },
  pierre: { label: "Pierre", min: 0, bg: "#E4E0D8", edge: "#CBC6BC", fg: "#1A1A1A", dark: false },
  graphite: { label: "Graphite", min: 500, bg: "#4A4946", edge: "#3A3937", fg: "#F9F8F6", dark: true },
  anthracite: { label: "Anthracite", min: 1500, bg: "#1F1F1E", edge: "#141413", fg: "#F9F8F6", dark: true },
};
export const CARD_FINISHES = { mat: { label: "Mat", min: 0 }, satine: { label: "Satiné", min: 1500 }, gaufre: { label: "Gaufré", min: 4000 } };

const LEGACY = { nuit: "albatre", violet: "pierre", glace: "graphite", encre: "anthracite", bordeaux: "anthracite", lueur: "satine", holo: "gaufre" };

export const normCard = (c = {}) => {
  const color = LEGACY[c?.color] || c?.color;
  const finish = LEGACY[c?.finish] || c?.finish;
  return { color: CARD_COLORS[color] ? color : "albatre", finish: CARD_FINISHES[finish] ? finish : "mat" };
};

const logoOf = (t) => (t.dark ? "/assets/brand/logo-yurei.png" : "/assets/brand/logo-yurei-anthracite.png");

const emboss = (t) => ({
  color: t.bg,
  textShadow: t.dark ? "-1px -1px 0 rgba(20,20,19,0.9), 1px 1px 0 rgba(249,248,246,0.14)" : "1px 1px 0 rgba(249,248,246,0.9), -1px -1px 0 rgba(26,26,26,0.22)",
});
const embossImg = (t) => ({
  opacity: t.dark ? 0.35 : 0.16,
  filter: t.dark ? "drop-shadow(1px 1px 0 rgba(249,248,246,0.25))" : "drop-shadow(1px 1px 0 rgba(249,248,246,0.9)) drop-shadow(-1px -1px 0 rgba(26,26,26,0.35))",
});

const Face = ({ children, back, t }) => (
  <div
    className="absolute inset-0 overflow-hidden p-6 sm:p-7"
    style={{ background: t.bg, color: t.fg, border: `1px solid ${t.dark ? "rgba(249,248,246,0.08)" : "rgba(26,26,26,0.08)"}`, backfaceVisibility: "hidden", transform: back ? "rotateY(180deg) translateZ(3px)" : "translateZ(3px)" }}
  >
    {children}
  </div>
);

const Sheen = ({ t }) => (
  <div className="pointer-events-none absolute -left-1/4 -top-1/2 h-[200%] w-1/2 rotate-[24deg]" style={{ background: t.dark ? "rgba(249,248,246,0.05)" : "rgba(26,26,26,0.03)" }} data-testid="card-sheen" />
);

export default function Card3D({ data, className = "" }) {
  const d = data || {};
  const { color, finish } = normCard(d.card);
  const t = CARD_COLORS[color];
  const gaufre = finish === "gaufre";
  const [rot, setRot] = useState({ x: -6, y: -14 });
  const drag = useRef(null);

  const down = (e) => {
    drag.current = { x: e.clientX, y: e.clientY, r: rot };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e) => {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x;
    const dy = e.clientY - drag.current.y;
    setRot({ x: Math.max(-40, Math.min(40, drag.current.r.x - dy * 0.4)), y: drag.current.r.y + dx * 0.5 });
  };
  const up = () => { drag.current = null; };

  const pts = d.points ?? 0;
  const next = d.next_tier;
  const pct = next ? Math.min(100, (pts / next.min) * 100) : 100;
  const muted = t.dark ? "rgba(249,248,246,0.72)" : "rgba(26,26,26,0.68)";
  const layers = [-2, -1, 0, 1, 2];

  return (
    <div className={`drag-hint select-none ${className}`} style={{ perspective: 1400, touchAction: "pan-y" }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} data-testid="loyalty-card-3d" data-card-color={color} data-card-finish={finish}>
      <div className="relative aspect-[1.586] w-full" style={{ transformStyle: "preserve-3d", transform: `rotateX(${rot.x}deg) rotateY(${rot.y}deg)` }}>
        {layers.map((z) => <div key={z} className="absolute inset-0" style={{ background: t.edge, transform: `translateZ(${z}px)` }} />)}
        <Face t={t}>
          {finish === "satine" && <Sheen t={t} />}
          <div className="relative flex h-full flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="font-display text-xl sm:text-2xl">yurei ·ID</span>
              <span className="label" style={{ color: muted }} data-testid="card-tier">{d.tier?.name || "Écho"}</span>
            </div>
            <div className="flex items-center gap-5">
              <img src={logoOf(t)} alt="YR" className="h-9 w-auto sm:h-11" style={gaufre ? embossImg(t) : { opacity: 0.92 }} data-testid="card-monogram" />
              <div>
                <div className="font-display text-xl sm:text-2xl" data-testid="card-pseudo">{d.pseudo || "Kenji_R"}</div>
                <div className="label" style={gaufre ? emboss(t) : { color: muted }}>N° {d.member_number || "0000"}</div>
              </div>
            </div>
            <div>
              <div className="label mb-2 flex justify-between" style={{ color: muted }}>
                <span>Points</span><span data-testid="card-points">{pts.toLocaleString("fr-FR")}{next ? ` / ${next.min.toLocaleString("fr-FR")}` : ""}</span>
              </div>
              <div className="h-px" style={{ background: t.dark ? "rgba(249,248,246,0.2)" : "rgba(26,26,26,0.15)" }}><div className="h-px" style={{ width: `${pct}%`, background: t.fg }} /></div>
            </div>
          </div>
        </Face>
        <Face back t={t}>
          {finish === "satine" && <Sheen t={t} />}
          <div className="absolute inset-x-0 top-8 h-10" style={{ background: t.dark ? "#141413" : "#2A2A29" }} />
          <div className="relative flex h-full flex-col justify-end">
            <img src={logoOf(t)} alt="YUREI" className="mb-auto ml-auto mt-14 w-20" style={gaufre ? embossImg(t) : { opacity: 0.85 }} />
            <div className="label" style={{ color: muted }}>Numéro à vie</div>
            <div className="font-display text-4xl sm:text-5xl" style={gaufre ? emboss(t) : undefined}>{d.member_number || "0000"}</div>
          </div>
        </Face>
      </div>
    </div>
  );
}
