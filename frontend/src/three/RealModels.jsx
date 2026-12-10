import React, { useMemo } from "react";
import * as THREE from "three";
import { useGLTF } from "@react-three/drei";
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

