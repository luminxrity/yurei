import React, { Suspense } from "react";
import { Stage3D, isTouch } from "../three/Stage3D";
import { RunwayAvatar } from "../three/RealModels";
import { mediaUrl } from "../lib/api";

export default function LookStage({ look, fallbackImg, playKey, walkIn = true, note, className = "", testid, interactive = true, imgPos = "object-top" }) {
  if (look?.status === "ready" && look.anim) {
    return (
      <Stage3D className={className} shadow interactive={interactive && !(isTouch && !walkIn)} autoRotate={!walkIn} testid={testid}>
        <Suspense fallback={null}>
          <RunwayAvatar anim={look.anim} walk={look.walk} playKey={playKey} walkIn={walkIn} />
        </Suspense>
      </Stage3D>
    );
  }
  const img = look?.image || fallbackImg;
  return (
    <div className={className} data-testid={testid}>
      {img && <img src={mediaUrl(img)} alt="Look YUREI" className={`h-full w-full object-cover ${imgPos}`} />}
      {note && (
        <div className="label absolute inset-x-5 bottom-16 bg-bone/90 px-3 py-2 text-ink" data-testid="look-stage-note">{note}</div>
      )}
    </div>
  );
}
