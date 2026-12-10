import React, { useEffect, useMemo, useRef, useState } from "react";
import { Avatar } from "../proto/avatar";
import { Avatar2, HAIR2 } from "../proto/avatar2";
import AvatarStage from "../proto/AvatarStage";
import Controls from "../proto/Controls";
import { HAIR } from "../proto/hair";

const DEFAULT = { gender: "f", skin: "albatre", hair: "long", hairColor: "brun", eyes: "brun", face: "ovale", beard: "aucune", height: "moyenne", build: "moyenne", pull: "noir", cargo: "noir" };
const metrics = () => (window.__protoMetrics = window.__protoMetrics || { dress: [] });

export default function PrototypeAvatar({ v2 = false }) {
  const avatar = useMemo(() => (v2 ? new Avatar2() : new Avatar()), [v2]);
  const hairs = v2 ? HAIR2 : HAIR;
  const start = v2 ? { ...DEFAULT, hair: "ponytail01" } : DEFAULT;
  const [o, setO] = useState(start);
  const [status, setStatus] = useState("loading");
  const pending = useRef(null);
  const latest = useRef(start);

  useEffect(() => {
    let live = true;
    window.__protoAvatar = avatar;
    window.__protoMetrics = { dress: [] };
    avatar.init().then(() => {
      if (!live) return;
      metrics().loaded = performance.now();
      avatar.apply(start);
      metrics().built = performance.now();
      if (avatar.gl && avatar.cam && window.location.search.includes("diag")) {
        const texs = new Set();
        (avatar.root.parent || avatar.root).traverse((m) => {
          if (!m.isMesh || !m.visible) return;
          const mat = m.material;
          ["map", "normalMap", "roughnessMap", "alphaMap"].forEach((k) => mat[k] && texs.add(mat[k]));
          Object.values(mat.userData?.u || {}).forEach((u) => u.value?.isTexture && texs.add(u.value));
        });
        let t = performance.now();
        texs.forEach((x) => avatar.gl.initTexture(x));
        metrics().texInit = performance.now() - t; metrics().texCount = texs.size;
        t = performance.now();
        avatar.gl.compile(avatar.root.parent || avatar.root, avatar.cam);
        const ctx = avatar.gl.getContext();
        avatar.gl.info.programs.forEach((p) => ctx.getProgramParameter(p.program, ctx.LINK_STATUS));
        metrics().compileMs = performance.now() - t;
        const scene = avatar.root.parent || avatar.root, vis = [];
        scene.traverse((m) => { if (m.isMesh && m.visible) vis.push(m); });
        const px = new Uint8Array(4), per = {};
        vis.forEach((m) => {
          vis.forEach((x) => { x.visible = x === m; });
          const t1 = performance.now();
          avatar.gl.render(scene, avatar.cam);
          ctx.readPixels(0, 0, 1, 1, ctx.RGBA, ctx.UNSIGNED_BYTE, px);
          per[`${m.name || m.material.type}#${m.id}`] = Math.round(performance.now() - t1);
        });
        vis.forEach((x) => { x.visible = true; });
        metrics().perMesh = per;
      }
      pending.current = { kind: "ready" };
      setStatus("ready");
      if (v2) setTimeout(() => { avatar.warmPending = true; avatar.prefetch("f"); avatar.prepare("m").then(() => avatar.prefetch("m")).catch(() => {}); }, 400);
    }).catch((e) => { console.error("avatar init", e); if (live) setStatus("error"); });
    return () => { live = false; };
  }, [avatar]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = async (patch) => {
    const prev = latest.current;
    let next = { ...prev, ...patch };
    if (patch.gender && patch.gender !== prev.gender) next.hair = v2 ? (patch.gender === "m" ? "short04" : "ponytail01") : hairs[patch.gender][patch.gender === "m" ? 1 : 0][0];
    else if (patch.gender && !hairs[patch.gender].some(([k]) => k === next.hair)) next.hair = hairs[patch.gender][patch.gender === "m" ? 1 : 0][0];
    latest.current = next;
    if (v2 && (!avatar.g[next.gender] || avatar.isWarming(next.gender) || (next.hair !== "rase" && !avatar.g[next.gender].hairs[next.hair]))) {
      setStatus("loading");
      try { await avatar.prepare(next.gender, next.hair); await avatar.whenWarm(next.gender); } catch (e) { console.error("avatar load", e); setStatus("error"); return; }
      next = latest.current;
      if (!avatar.g[next.gender]) return;
      setStatus("ready");
    }
    const t0 = performance.now();
    try { avatar.apply(next); } catch (e) { console.error("avatar apply", e); setStatus("error"); return; }
    if ("pull" in patch || "cargo" in patch) pending.current = { kind: "dress", t0 };
    setO(next);
  };

  const onFrame = () => {
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    requestAnimationFrame(() => {
      const m = metrics();
      if (p.kind === "ready") m.ready = performance.now();
      else m.dress.push(performance.now() - p.t0);
    });
  };

  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-[100px] pt-10 sm:px-10 lg:pt-14" data-testid="prototype-avatar-page">
      <div className="label text-ink-2">Prototype {v2 ? "v3" : "v1"}</div>
      <h1 className="mt-4 font-display text-4xl font-light sm:text-5xl">Avatar & habillage instantané</h1>
      <div className="mt-10 grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
        <div className="stage-bg relative h-[68vh] min-h-[480px] overflow-hidden lg:sticky lg:top-24 lg:h-[calc(100vh-8rem)]" data-testid="proto-stage">
          {status !== "error" && <AvatarStage avatar={avatar} onFrame={onFrame} soft={v2} className="absolute inset-0" />}
          {status === "loading" && <div className="label absolute inset-0 grid place-items-center text-ink-2" data-testid="proto-loading">Chargement…</div>}
          {status === "error" && <div className="absolute inset-0 grid place-items-center px-6 text-center text-sm text-ink" data-testid="proto-error">Avatar indisponible pour le moment</div>}
          {status === "ready" && (
            <>
              <span className="label pointer-events-none absolute left-5 top-5 bg-bone px-2 py-1 text-ink">Glissez pour pivoter</span>
              <button className="btn-primary absolute bottom-5 left-5" onClick={() => avatar.runway()} data-testid="proto-runway-btn">Défilé</button>
            </>
          )}
        </div>
        <Controls o={o} set={set} hairs={hairs} />
      </div>
    </div>
  );
}
