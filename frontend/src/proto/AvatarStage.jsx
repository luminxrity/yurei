import React, { useEffect, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import * as THREE from "three";

const pv = new THREE.Vector3(), pw = new THREE.Vector3();

function Driver({ avatar, onFrame, shadow }) {
  useFrame((state, dt) => {
    if (avatar.warmPending) { avatar.warmPending = false; avatar.warm?.(state.gl, state.scene, state.camera); }
    else if (avatar.warmQueue?.length) avatar.warmStep(state.gl, state.scene, state.camera);
    avatar.update(Math.min(dt, 0.05));
    const el = shadow?.current;
    if (el) {
      // CSS contact shadow tracking the avatar's feet (no extra GPU pass / shader)
      avatar.root.getWorldPosition(pv);
      pw.copy(pv).x += 0.42;
      pv.project(state.camera); pw.project(state.camera);
      const { width, height } = state.size;
      const x = (pv.x + 1) / 2 * width, y = (1 - pv.y) / 2 * height, w = Math.abs(pw.x - pv.x) * width / 2;
      el.style.transform = `translate(${x - w}px, ${y - w * 0.16}px)`;
      el.style.width = `${w * 2}px`;
      el.style.height = `${w * 0.32}px`;
    }
    onFrame?.();
  });
  return <primitive object={avatar.root} />;
}

function Lights({ soft }) {
  if (soft) return (
    <>
      <hemisphereLight args={["#FAF8F4", "#C9C2B6", 1.2]} />
      <directionalLight position={[-2.4, 3.2, 3.4]} intensity={1.85} color="#FBF8F2" />
      <directionalLight position={[1.6, 2.6, -3.2]} intensity={0.8} color="#F5F2EC" />
    </>
  );
  return (
    <>
      <ambientLight intensity={0.5} />
      <hemisphereLight args={["#F9F8F6", "#C9C4BA", 0.55]} />
      <directionalLight position={[-2.2, 3.6, 3.2]} intensity={2.1} color="#FBF8F2" castShadow={false} />
      <directionalLight position={[2.6, 2.2, 1.5]} intensity={0.55} color="#F0EEE9" />
      <directionalLight position={[0.5, 2.8, -3.5]} intensity={1.1} color="#F5F2EC" />
      <directionalLight position={[0, 1.2, 4]} intensity={0.45} color="#F9F8F6" />
    </>
  );
}

export default function AvatarStage({ avatar, onFrame, className = "", soft = false }) {
  const drag = useRef(null);
  const shadow = useRef(null);
  useEffect(() => () => { drag.current = null; }, []);
  const down = (e) => { drag.current = e.clientX; e.currentTarget.setPointerCapture?.(e.pointerId); };
  const move = (e) => {
    if (drag.current === null) return;
    avatar.yaw += (e.clientX - drag.current) * 0.012;
    drag.current = e.clientX;
  };
  const up = () => { drag.current = null; };
  return (
    <div className={`drag-hint ${className}`} style={{ touchAction: "pan-y" }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} data-testid="proto-stage-canvas">
      {soft && <div ref={shadow} aria-hidden="true" data-testid="proto-contact-shadow" className="pointer-events-none absolute left-0 top-0" style={{ filter: "blur(9px)", width: 0, height: 0 }}><svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none"><ellipse cx="50" cy="50" rx="46" ry="40" fill="rgba(26,26,26,0.3)" /></svg></div>}
      <Canvas
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
        camera={{ fov: 26, position: [0, 1.02, 5.2], near: 0.1, far: 40 }}
        onCreated={({ camera, gl }) => { camera.lookAt(0, 0.9, 0); window.__protoCam = camera; avatar.gl = gl; avatar.cam = camera; }}
      >
        <Lights soft={soft} />
        <Driver avatar={avatar} onFrame={onFrame} shadow={soft ? shadow : null} />
        {!soft && <ContactShadows position={[0, 0.002, 0]} opacity={0.28} scale={6} blur={2.6} far={1.6} resolution={512} color="#1A1A1A" />}
      </Canvas>
    </div>
  );
}
