"use client";

import { useEffect, useRef } from "react";
import { HALL } from "../Library/constants";
import { GROUND_BAYS } from "../Library/Bookshelves";
import { SPIRAL } from "../Library/constants";
import { worldStore } from "../World/worldStore";
import { guideStore, pose } from "./guideStore";

// Minimapa (canto superior direito): planta do salão com as baias das categorias,
// o visitante (seta dourada) e o livro procurado (ponto pulsante). Só aparece na biblioteca.
const W = 120;
const H = 200; // proporção 24 x 40 do salão
const sx = W / HALL.width;
const sz = H / HALL.length;
const px = (x: number) => (x + HALL.width / 2) * sx;
const pz = (z: number) => (z + HALL.length / 2) * sz;

export default function Minimap() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr;
    cv.height = H * dpr;
    ctx.scale(dpr, dpr);

    const draw = () => {
      const visible = worldStore.get().zone === "library" && guideStore.get().ready;
      cv.style.display = visible ? "block" : "none";
      if (!visible) return;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "rgba(14,10,6,0.78)";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(243,227,192,0.7)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(0.75, 0.75, W - 1.5, H - 1.5);

      // baias das categorias (estantes do térreo), com o nome pequeno ao lado
      ctx.fillStyle = "rgba(160,110,60,0.9)";
      for (const b of GROUND_BAYS) {
        const [ox, oz] = b.origin;
        const [ax, az] = b.along;
        const x0 = ox + ax * b.from;
        const z0 = oz + az * b.from;
        const x1 = ox + ax * b.to;
        const z1 = oz + az * b.to;
        ctx.fillRect(Math.min(px(x0), px(x1)) - 1, Math.min(pz(z0), pz(z1)), 4, Math.abs(pz(z1) - pz(z0)));
      }

      // escada em espiral, globo e vitral
      ctx.fillStyle = "rgba(200,170,110,0.6)";
      ctx.beginPath();
      ctx.arc(px(SPIRAL.x), pz(SPIRAL.z), 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(90,160,230,0.8)";
      ctx.beginPath();
      ctx.arc(px(0), pz(0), 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(120,170,255,0.5)";
      ctx.fillRect(px(-3), 1, 6 * sx, 3);

      // livro procurado
      const t = guideStore.get().target;
      if (t) {
        const pulse = 3 + Math.sin(performance.now() / 250) * 1.2;
        ctx.fillStyle = "#ffd27a";
        ctx.beginPath();
        ctx.arc(px(t[0]), pz(t[2]), pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      // visitante: triângulo apontando para onde olha
      ctx.save();
      ctx.translate(px(pose.x), pz(pose.z));
      ctx.rotate(pose.yaw);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#b8862b";
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(4, 5);
      ctx.lineTo(0, 3);
      ctx.lineTo(-4, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    draw();
    const id = setInterval(draw, 100);
    return () => clearInterval(id);
  }, []);

  return (
    <canvas
      ref={ref}
      style={{ position: "absolute", top: 12, right: 12, width: W, height: H, borderRadius: 6, pointerEvents: "none", zIndex: 5, display: "none" }}
    />
  );
}
