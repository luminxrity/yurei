import React from "react";
import { View, PerspectiveCamera, OrbitControls, Environment, Lightformer, ContactShadows } from "@react-three/drei";

export const isTouch = typeof window !== "undefined" && window.matchMedia("(hover: none)").matches;

export const FOCUS = {
  full: { target: [0, 0.86, 0], distance: 4.6 },
  top: { target: [0, 1.15, 0], distance: 2.3 },
  bottom: { target: [0, 0.5, 0], distance: 2.9 },
  head: { target: [0, 1.66, 0], distance: 0.95 },
  hands: { target: [0, 0.74, 0], distance: 2.0 },
};

export function Stage3D({ children, focus = "full", className = "", autoRotate = true, interactive = true, shadow = false, testid }) {
  const f = FOCUS[focus] || FOCUS.full;
  return (
    <View className={className} data-testid={testid}>
      <PerspectiveCamera makeDefault position={[0, f.target[1] + f.distance * 0.06, f.distance]} fov={30} near={0.05} far={30} />
      <ambientLight intensity={1.1} />
      <hemisphereLight args={["#F9F8F6", "#8A8780", 0.9]} />
      <directionalLight position={[0, 2.5, 4]} intensity={2.2} color="#F9F8F6" />
      <directionalLight position={[2.5, 4, 3]} intensity={2.6} color="#F9F8F6" />
      <directionalLight position={[-3, 2.2, -2.5]} intensity={1.4} color="#F0EEE9" />
      <directionalLight position={[3, 1, -3]} intensity={0.8} color="#F0EEE9" />
      <Environment resolution={64} frames={1}>
        <Lightformer intensity={1.4} color="#F9F8F6" position={[0, 4, 3]} scale={[6, 3, 1]} />
        <Lightformer intensity={0.7} color="#F0EEE9" position={[-4, 1, -2]} scale={[3, 4, 1]} />
        <Lightformer intensity={0.6} color="#F0EEE9" position={[4, 1, 1]} scale={[2, 4, 1]} />
      </Environment>
      {shadow && <ContactShadows position={[0, 0.001, 0]} opacity={0.32} scale={2.4} blur={2.8} far={1.2} frames={1} color="#1A1A1A" />}
      <OrbitControls
        makeDefault
        target={f.target}
        enablePan={false}
        enableZoom={false}
        enableRotate={interactive}
        autoRotate={autoRotate}
        autoRotateSpeed={1.1}
        enableDamping
        minPolarAngle={1.05}
        maxPolarAngle={1.85}
      />
      {children}
    </View>
  );
}
