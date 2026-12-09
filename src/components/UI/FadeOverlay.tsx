"use client";

import { useWorldState } from "../World/worldStore";

// Tela preta que cobre a imagem durante a travessia de um portal.
export default function FadeOverlay() {
  const { fading } = useWorldState();
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "#02050a",
        opacity: fading ? 1 : 0,
        transition: `opacity ${fading ? 500 : 600}ms ease`,
        pointerEvents: "none",
      }}
    />
  );
}
