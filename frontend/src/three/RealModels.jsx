import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { mediaUrl } from "../lib/api";

const fit = (obj, height) => {
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const s = height / Math.max(size.y, 0.0001);
  obj.scale.setScalar(s);
  const b2 = new THREE.Box3().setFromObject(obj);
  const c = b2.getCenter(new THREE.Vector3());
  obj.position.set(-c.x, -b2.min.y, -c.z);
};

const inPlace = (clip) => {
  if (!clip) return null;
  const c = clip.clone();
  c.tracks = c.tracks.filter((t) => !(t.name.endsWith(".position") && /hips/i.test(t.name)));
  return c;
};

const matte = (obj) => {
  obj.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
      if (!m) return;
      m.metalness = 0;
      m.roughness = Math.max(m.roughness ?? 1, 0.78);
      m.envMapIntensity = 1.4;
    });
  });
};

const FRAME = { top: [1.15, 0.85], bottom: [0.5, 1.0], head: [1.66, 0.28], hands: [0.74, 0.5] };

export function GarmentGLB({ url, slot }) {
  const { scene } = useGLTF(mediaUrl(url));
  const obj = useMemo(() => {
    const o = scene.clone(true);
    matte(o);
    fit(o, FRAME[slot]?.[1] || 0.8);
    return o;
  }, [scene, slot]);
  const y = (FRAME[slot]?.[0] || 1) - (FRAME[slot]?.[1] || 0.8) / 2;
  return <group position={[0, y, 0]}><primitive object={obj} /></group>;
}

const TURNS = [0, 0.7, Math.PI, -0.7, 0];

export function RunwayAvatar({ anim, walk, playKey, walkIn = true }) {
  const a = useGLTF(mediaUrl(anim));
  const w = useGLTF(mediaUrl(walk || anim));
  const root = useRef();
  const model = useMemo(() => {
    const m = cloneSkinned(a.scene);
    fit(m, 1.74);
    matte(m);
    return m;
  }, [a.scene]);
  const mixer = useMemo(() => new THREE.AnimationMixer(model), [model]);
  const clip = useMemo(() => inPlace(a.animations?.[0] || w.animations?.[0]), [a.animations, w.animations]);
  const t0 = useRef(-1);
  const walking = useRef(null);

  useEffect(() => {
    t0.current = -1;
    mixer.stopAllAction();
    if (clip && walkIn) {
      walking.current = mixer.clipAction(clip);
      walking.current.reset().setLoop(THREE.LoopRepeat).play();
    }
    return () => { mixer.stopAllAction(); };
  }, [playKey, clip, mixer, walkIn]);

  useFrame(({ clock }, dt) => {
    if (!root.current) return;
    if (t0.current < 0) t0.current = clock.elapsedTime;
    const t = clock.elapsedTime - t0.current;
    mixer.update(Math.min(dt, 0.05));
    const WALK = walkIn ? 5 : 0;
    if (!walkIn) { root.current.position.z = 0; return; }
    if (t < WALK) {
      root.current.position.z = -2.6 + (t / WALK) * 2.6;
      root.current.rotation.y = 0;
    } else {
      root.current.position.z = 0;
      if (walking.current && walking.current.isRunning() && walking.current.getEffectiveWeight() > 0.99 && !walking.current._fading) {
        walking.current.fadeOut(0.6);
        walking.current._fading = true;
      }
      const k = (t - WALK) / 2.4;
      const i = Math.min(Math.floor(k), TURNS.length - 1);
      const f = Math.min(k - i, 1);
      const from = TURNS[i];
      const to = TURNS[Math.min(i + 1, TURNS.length - 1)];
      const e = f < 0.35 ? 0 : (f - 0.35) / 0.65;
      root.current.rotation.y = from + (to - from) * (e * e * (3 - 2 * e));
    }
  });

  return <group ref={root}><primitive object={model} /></group>;
}
