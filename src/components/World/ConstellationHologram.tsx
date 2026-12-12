"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { SIGNS, formatRange } from "../../data/constellations";
import { useStationState } from "./stationStore";

const SCALE = 1.35; // metade da largura do desenho, em metros

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível neste navegador");
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(255,236,170,0.9)");
  g.addColorStop(1, "rgba(255,220,120,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function labelTexture(text: string, sub: string) {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 192;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível neste navegador");
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe6a8";
  ctx.font = "700 84px Georgia, serif";
  ctx.shadowColor = "rgba(120,100,255,0.9)";
  ctx.shadowBlur = 18;
  ctx.fillText(text, 384, 90);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#b9c9ff";
  ctx.font = "italic 40px Georgia, serif";
  ctx.fillText(sub, 384, 150);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Holograma da constelação do signo escolhido, flutuando acima do astrolábio do
 * observatório: estrelas brilhantes ligadas por linhas e o nome embaixo. Sempre vira de
 * frente para quem olha; aparece e some suavemente quando o painel abre e fecha.
 */
export default function ConstellationHologram({ position }: { position: [number, number, number] }) {
  const st = useStationState();
  const camera = useThree((s) => s.camera);
  const group = useRef<THREE.Group>(null);
  const alpha = useRef(0);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  const glow = useMemo(glowTexture, []);
  const sign = SIGNS[st.sign] ?? SIGNS[0];

  const { starGeo, lineGeo, label } = useMemo(() => {
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(sign.stars.flatMap(([x, y]) => [x * SCALE, y * SCALE, 0]), 3),
    );
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        sign.lines.flatMap(([a, b]) => {
          const [ax, ay] = sign.stars[a];
          const [bx, by] = sign.stars[b];
          return [ax * SCALE, ay * SCALE, 0, bx * SCALE, by * SCALE, 0];
        }),
        3,
      ),
    );
    return { starGeo, lineGeo, label: labelTexture(`${sign.glyph} ${sign.name}`, `${sign.constellation} · ${formatRange(sign)}`) };
  }, [sign]);

  const starMat = useMemo(
    () =>
      new THREE.PointsMaterial({
        map: glow,
        size: 0.42,
        sizeAttenuation: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        color: "#fff1c2",
        toneMapped: false,
      }),
    [glow],
  );
  const lineMat = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: "#8fb8ff",
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [],
  );
  const labelMat = useMemo(() => new THREE.MeshBasicMaterial({ map: label, transparent: true, depthWrite: false, toneMapped: false }), [label]);

  useEffect(
    () => () => {
      starGeo.dispose();
      lineGeo.dispose();
      label.dispose();
      labelMat.dispose();
    },
    [starGeo, lineGeo, label, labelMat],
  );
  useEffect(
    () => () => {
      glow.dispose();
      starMat.dispose();
      lineMat.dispose();
    },
    [glow, starMat, lineMat],
  );

  useFrame(({ clock }, dt) => {
    const g = group.current;
    if (!g) return;
    const target = st.open === "stars" ? 1 : 0;
    alpha.current += (target - alpha.current) * Math.min(1, dt * 3);
    g.visible = alpha.current > 0.02;
    if (!g.visible) return;
    // vira de frente para a câmera (só no giro horizontal)
    g.getWorldPosition(tmp);
    g.rotation.y = Math.atan2(camera.position.x - tmp.x, camera.position.z - tmp.z);
    const twinkle = 0.85 + 0.15 * Math.sin(clock.elapsedTime * 3);
    starMat.opacity = alpha.current * twinkle;
    lineMat.opacity = alpha.current * 0.7;
    labelMat.opacity = alpha.current;
  });

  return (
    <group ref={group} position={position} visible={false}>
      <points geometry={starGeo} material={starMat} />
      <lineSegments geometry={lineGeo} material={lineMat} />
      <mesh position={[0, -1.85, 0]} material={labelMat}>
        <planeGeometry args={[2.8, 0.7]} />
      </mesh>
    </group>
  );
}
