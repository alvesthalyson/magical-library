"use client";

import { useWorldState } from "../World/worldStore";

// Aviso curto no topo da tela (por exemplo, quando o portal secreto se abre).
export default function Toast() {
  const { toast } = useWorldState();
  return (
    <div
      style={{
        position: "absolute",
        top: 28,
        left: "50%",
        transform: "translateX(-50%)",
        maxWidth: "80%",
        padding: "10px 22px",
        borderRadius: 999,
        background: "rgba(24,14,48,0.82)",
        border: "1px solid rgba(255,213,138,0.55)",
        color: "#ffe3a8",
        fontFamily: "Georgia, serif",
        fontSize: 16,
        textAlign: "center",
        boxShadow: "0 0 24px rgba(150,110,255,0.35)",
        opacity: toast ? 1 : 0,
        transition: "opacity 500ms ease",
        pointerEvents: "none",
        zIndex: 30,
      }}
    >
      {toast ?? ""}
    </div>
  );
}
