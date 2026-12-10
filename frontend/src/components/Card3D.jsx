import React from "react";

export const CARD_COLORS = {
  albatre: { label: "Albâtre", min: 0, bg: "#F4F2EE", edge: "#DCD8D0", fg: "#1A1A1A", dark: false },
  pierre: { label: "Pierre", min: 0, bg: "#E4E0D8", edge: "#CBC6BC", fg: "#1A1A1A", dark: false },
  graphite: { label: "Graphite", min: 500, bg: "#4A4946", edge: "#3A3937", fg: "#F9F8F6", dark: true },
  anthracite: { label: "Anthracite", min: 1500, bg: "#1F1F1E", edge: "#141413", fg: "#F9F8F6", dark: true },
};
export const CARD_FINISHES = {
  mat: { label: "Mat", min: 0 },
  satine: { label: "Satiné", min: 1500 },
  gaufre: { label: "Gaufré", min: 4000 },
};

const LEGACY = { nuit: "albatre", violet: "pierre", glace: "graphite", encre: "anthracite", bordeaux: "anthracite", lueur: "satine", holo: "gaufre" };
export const normCard = (card = {}) => {
  const color = LEGACY[card?.color] || card?.color;
  const finish = LEGACY[card?.finish] || card?.finish;
  return { color: CARD_COLORS[color] ? color : "albatre", finish: CARD_FINISHES[finish] ? finish : "mat" };
};

export default function Card3D({ data, className = "" }) {
  const member = data || {};
  const { color, finish } = normCard(member.card);
  const theme = CARD_COLORS[color];
  const next = member.next_tier;
  const points = member.points ?? 0;
  const progress = next ? Math.min(100, (points / next.min) * 100) : 100;

  return (
    <section
      className={`relative aspect-[1.586] w-full overflow-hidden border p-6 sm:p-8 ${className}`}
      style={{ backgroundColor: theme.bg, color: theme.fg, borderColor: theme.edge }}
      data-testid="loyalty-card-3d"
      data-card-color={color}
      data-card-finish={finish}
    >
      <div className="flex h-full flex-col justify-between">
        <div className="flex items-start justify-between gap-4">
          <div className="text-sm font-semibold tracking-[0.12em]">YUREI</div>
          <div className="text-right text-xs" style={{ opacity: 0.72 }}>{member.tier?.name || "Membre"}</div>
        </div>
        <div>
          <div className="text-lg font-semibold tracking-tight" data-testid="card-pseudo">{member.pseudo || "Carte membre"}</div>
          <div className="mt-1 text-xs tracking-wide" style={{ opacity: 0.72 }}>MEMBRE N° {member.member_number || "—"}</div>
        </div>
        <div>
          <div className="mb-2 flex justify-between text-xs" style={{ opacity: 0.78 }}>
            <span>Points fidélité</span>
            <span data-testid="card-points">{points.toLocaleString("fr-FR")}{next ? ` / ${next.min.toLocaleString("fr-FR")}` : ""}</span>
          </div>
          <div className="h-1 w-full" style={{ background: theme.dark ? "rgba(255,255,255,.2)" : "rgba(0,0,0,.12)" }}>
            <div className="h-1" style={{ width: `${progress}%`, background: theme.fg }} />
          </div>
        </div>
      </div>
    </section>
  );
}
