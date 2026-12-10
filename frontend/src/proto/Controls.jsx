import React from "react";
import { OPTIONS } from "./avatar";
import { HAIR } from "./hair";

const Row = ({ label, value, children, testid }) => (
  <div className="border-t border-line py-5" data-testid={testid}>
    <div className="label mb-3 flex justify-between text-ink-2"><span>{label}</span>{value && <span className="text-ink">{value}</span>}</div>
    <div className="flex flex-wrap gap-2">{children}</div>
  </div>
);

const Chips = ({ list, value, onPick, id }) => list.map(([k, l]) => (
  <button key={k} className="chip" data-on={value === k} onClick={() => onPick(k)} data-testid={`proto-${id}-${k}`}>{l}</button>
));

const Swatches = ({ list, value, onPick, id }) => list.map(([k, l, c]) => (
  <button key={k} title={l} aria-label={l} onClick={() => onPick(k)} data-testid={`proto-${id}-${k}`}
    className={`h-8 w-8 border border-line ${value === k ? "outline outline-1 outline-offset-[3px] outline-ink" : ""}`} style={{ background: c }} />
));

const nameOf = (list, k) => (list.find((x) => x[0] === k) || [])[1];
const DRESS = [["aucun", "Aucun"], ["noir", "Noir"], ["blanc", "Blanc"]];

export default function Controls({ o, set, hairs = HAIR }) {
  const pick = (k) => (v) => set({ [k]: v });
  return (
    <div data-testid="proto-controls">
      <Row label="Tenue" testid="proto-row-outfit">
        <div className="w-full space-y-3">
          {Object.entries(OPTIONS.pieces).map(([k, l]) => (
            <div key={k} className="flex flex-wrap items-center gap-2">
              <span className="w-36 text-[13px] text-ink">{l}</span>
              <Chips list={DRESS} value={o[k]} onPick={pick(k)} id={k} />
            </div>
          ))}
        </div>
      </Row>
      <Row label="Genre"><Chips list={[["f", "Femme"], ["m", "Homme"]]} value={o.gender} onPick={pick("gender")} id="gender" /></Row>
      <Row label="Peau" value={nameOf(OPTIONS.skin, o.skin)}><Swatches list={OPTIONS.skin} value={o.skin} onPick={pick("skin")} id="skin" /></Row>
      <Row label="Coiffure"><Chips list={hairs[o.gender]} value={o.hair} onPick={pick("hair")} id="hair" /></Row>
      <Row label="Couleur de cheveux" value={nameOf(OPTIONS.hairColor, o.hairColor)}><Swatches list={OPTIONS.hairColor} value={o.hairColor} onPick={pick("hairColor")} id="haircolor" /></Row>
      <Row label="Visage"><Chips list={OPTIONS.face} value={o.face} onPick={pick("face")} id="face" /></Row>
      <Row label="Yeux" value={nameOf(OPTIONS.eyes, o.eyes)}><Swatches list={OPTIONS.eyes} value={o.eyes} onPick={pick("eyes")} id="eyes" /></Row>
      {o.gender === "m" && <Row label="Barbe" testid="proto-row-beard"><Chips list={OPTIONS.beard} value={o.beard} onPick={pick("beard")} id="beard" /></Row>}
      <Row label="Taille"><Chips list={OPTIONS.height} value={o.height} onPick={pick("height")} id="height" /></Row>
      <Row label="Corpulence"><Chips list={OPTIONS.build} value={o.build} onPick={pick("build")} id="build" /></Row>
    </div>
  );
}
