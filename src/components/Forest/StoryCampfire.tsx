"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { mulberry32 } from "../Library/textures";
import { storyStore } from "./storyStore";

// A fogueira e a raposa que surgem quando o visitante chega perto da cerejeira gigante.
// Este componente só cuida do que se VÊ e de detectar a proximidade; quem conta a história
// (voz + legenda) é o StoryNarrator, que lê o storyStore.
//
// Fica dentro do grupo da floresta, então as posições são relativas ao centro dela.

const NEAR = 11; // metros: chegou perto → a fogueira surge
const FAR = 17; // metros: se afastou → apaga (a diferença evita "piscar" na borda)
const FIRE_IN = 2.2; // segundos para a fogueira acender
const FIRE_OUT = 1.4;
const FOX_IN = 4.2; // segundos da raposa caminhando até se sentar
const FOX_START = new THREE.Vector3(7.5, 0, 4.5); // de onde a raposa vem (relativo à fogueira)
const FOX_SEAT = new THREE.Vector3(2.1, 0, 0.9); // onde ela se senta, olhando o fogo

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível neste navegador");
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,170,70,0.9)");
  g.addColorStop(0.5, "rgba(255,120,40,0.28)");
  g.addColorStop(1, "rgba(255,100,30,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const EMBERS = 40;

export default function StoryCampfire({ position }: { position: [number, number, number] }) {
  const camera = useThree((s) => s.camera);
  const root = useRef<THREE.Group>(null);
  const fire = useRef<THREE.Group>(null);
  const flames = useRef<Array<THREE.Mesh | null>>([]);
  const light = useRef<THREE.PointLight>(null);
  const glow = useRef<THREE.Mesh>(null);
  const embers = useRef<THREE.Points>(null);
  const fox = useRef<THREE.Group>(null);
  const foxBody = useRef<THREE.Group>(null);
  const foxHead = useRef<THREE.Group>(null);
  const foxTail = useRef<THREE.Group>(null);
  const legs = useRef<Array<THREE.Group | null>>([]);
  const st = useRef({ p: 0, f: 0, world: new THREE.Vector3() });

  const glowTex = useMemo(glowTexture, []);
  const seeds = useMemo(() => {
    const r = mulberry32(11);
    return Array.from({ length: EMBERS }, () => ({ ph: r(), sp: 0.25 + r() * 0.35, a: r() * 6.28, rad: 0.05 + r() * 0.3 }));
  }, []);
  const emberPos = useMemo(() => new Float32Array(EMBERS * 3), []);

  const mats = useMemo(
    () => ({
      log: new THREE.MeshStandardMaterial({ color: "#3b2515", roughness: 1 }),
      stone: new THREE.MeshStandardMaterial({ color: "#6d6a66", roughness: 1 }),
      orange: new THREE.MeshStandardMaterial({ color: "#d9692a", roughness: 0.9 }),
      cream: new THREE.MeshStandardMaterial({ color: "#f4ead8", roughness: 0.9 }),
      dark: new THREE.MeshStandardMaterial({ color: "#2a1a10", roughness: 0.9 }),
      black: new THREE.MeshBasicMaterial({ color: "#050505" }),
    }),
    [],
  );
  const flameMats = useMemo(
    () =>
      ["#ff5a14", "#ff8a1f", "#ffd45a"].map(
        (color) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
      ),
    [],
  );

  useFrame(({ clock }, dt) => {
    const S = st.current;
    const g = root.current;
    if (!g) return;
    const t = clock.elapsedTime;

    // --- proximidade (em metros, no chão) ---
    g.getWorldPosition(S.world);
    const d = Math.hypot(camera.position.x - S.world.x, camera.position.z - S.world.z);
    const near = storyStore.get().near;
    if (!near && d < NEAR) storyStore.set({ near: true, paragraph: -1, done: false });
    else if (near && d > FAR) storyStore.set({ near: false });

    // --- progresso: fogueira primeiro, depois a raposa ---
    const want = storyStore.get().near;
    S.p = want ? Math.min(1, S.p + dt / FIRE_IN) : Math.max(0, S.p - dt / FIRE_OUT);
    const foxWant = want && S.p > 0.5;
    S.f = foxWant ? Math.min(1, S.f + dt / FOX_IN) : Math.max(0, S.f - dt / FIRE_OUT);

    const visible = S.p > 0.001;
    g.visible = visible;
    if (light.current) light.current.intensity = visible ? 22 * S.p * (0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.3)) : 0;
    if (!visible) return;

    // --- fogo: as chamas crescem do chão e tremem ---
    const grow = smooth(0, 1, S.p);
    flames.current.forEach((m, i) => {
      if (!m) return;
      const k = 1 - i * 0.22;
      const flick = 0.85 + 0.25 * Math.sin(t * (9 + i * 3.1) + i * 2) + 0.1 * Math.sin(t * 23 + i);
      m.scale.set(grow * (1 + 0.08 * Math.sin(t * 6 + i)), grow * flick * k, grow * (1 + 0.08 * Math.cos(t * 7 + i)));
      m.rotation.y = t * (1.2 + i * 0.5);
    });
    if (glow.current) glow.current.scale.setScalar(grow * (4.2 + 0.25 * Math.sin(t * 11)));

    // --- faíscas subindo ---
    if (embers.current) {
      seeds.forEach((e, i) => {
        const life = (t * e.sp + e.ph) % 1;
        emberPos[i * 3] = Math.cos(e.a + life * 2) * e.rad * (1 + life * 2.5);
        emberPos[i * 3 + 1] = 0.5 + life * 2.6 * grow;
        emberPos[i * 3 + 2] = Math.sin(e.a + life * 2) * e.rad * (1 + life * 2.5);
      });
      const attr = embers.current.geometry.getAttribute("position") as THREE.BufferAttribute;
      attr.needsUpdate = true;
      embers.current.visible = grow > 0.3;
    }

    // --- raposa: anda até o lugar, senta e fica olhando o fogo, balançando a cauda ---
    const fx = fox.current;
    if (fx) {
      fx.visible = S.f > 0.01;
      const walk = smooth(0, 0.8, S.f);
      fx.position.lerpVectors(FOX_START, FOX_SEAT, walk);
      fx.scale.setScalar(smooth(0, 0.1, S.f));
      const moveYaw = Math.atan2(FOX_SEAT.x - FOX_START.x, FOX_SEAT.z - FOX_START.z);
      const fireYaw = Math.atan2(-FOX_SEAT.x, -FOX_SEAT.z);
      const sit = smooth(0.78, 1, S.f);
      fx.rotation.y = moveYaw + (fireYaw - moveYaw) * sit;
      const walking = S.f > 0.01 && S.f < 0.8 ? 1 : 0;
      if (foxBody.current) {
        foxBody.current.rotation.x = -0.6 * sit;
        foxBody.current.position.y = -0.12 * sit + walking * 0.015 * Math.sin(t * 12);
      }
      if (foxHead.current) {
        foxHead.current.rotation.x = 0.35 * sit;
        foxHead.current.rotation.y = sit * 0.25 * Math.sin(t * 0.6); // olha em volta devagar
      }
      if (foxTail.current) {
        foxTail.current.rotation.y = Math.sin(t * (walking ? 6 : 2.2)) * (walking ? 0.3 : 0.5);
        foxTail.current.rotation.x = 0.5 - 0.5 * sit;
      }
      legs.current.forEach((l, i) => {
        if (!l) return;
        const phase = i === 0 || i === 3 ? 0 : Math.PI;
        l.rotation.x = walking * 0.6 * Math.sin(t * 12 + phase) + (i >= 2 ? 0.9 * sit : 0);
      });
    }
  });

  const stones = useMemo(() => Array.from({ length: 9 }, (_, i) => ({ a: (i / 9) * Math.PI * 2, s: 0.16 + ((i * 37) % 7) * 0.012 })), []);
  const legPos: Array<[number, number]> = [
    [-0.07, 0.17],
    [0.07, 0.17],
    [-0.07, -0.17],
    [0.07, -0.17],
  ];

  return (
    <group ref={root} position={position} visible={false}>
      <pointLight ref={light} position={[0, 1.1, 0]} color="#ff9a3c" intensity={0} distance={16} decay={2} />

      {/* fogueira */}
      <group ref={fire}>
        <mesh ref={glow} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={glowTex} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
        {stones.map((s, i) => (
          <mesh key={i} position={[Math.cos(s.a) * 0.62, 0.07, Math.sin(s.a) * 0.62]} scale={[s.s, s.s * 0.7, s.s]} material={mats.stone}>
            <dodecahedronGeometry args={[1, 0]} />
          </mesh>
        ))}
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[0, 0.12, 0]} rotation={[Math.PI / 2 - 0.25, 0, (i * Math.PI) / 1.5]} material={mats.log}>
            <cylinderGeometry args={[0.07, 0.08, 0.9, 6]} />
          </mesh>
        ))}
        {[0.3, 0.22, 0.14].map((r, i) => (
          <mesh key={i} ref={(m) => void (flames.current[i] = m)} position={[0, 0.12 + (i === 0 ? 0.4 : i === 1 ? 0.32 : 0.24), 0]} material={flameMats[i]}>
            <coneGeometry args={[r, [0.95, 0.75, 0.5][i], 7, 1, true]} />
          </mesh>
        ))}
        <points ref={embers}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[emberPos, 3]} />
          </bufferGeometry>
          <pointsMaterial color="#ffb347" size={0.07} sizeAttenuation transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </points>
      </group>

      {/* raposa (modelo de formas simples; olha para +z) */}
      <group ref={fox} visible={false}>
        <group ref={foxBody} position={[0, 0.2, 0]}>
          <mesh position={[0, 0.18, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.orange}>
            <capsuleGeometry args={[0.12, 0.34, 4, 8]} />
          </mesh>
          <mesh position={[0, 0.14, 0.2]} scale={[1, 0.9, 0.8]} material={mats.cream}>
            <sphereGeometry args={[0.1, 8, 6]} />
          </mesh>
          <group ref={foxHead} position={[0, 0.3, 0.33]}>
            <mesh scale={[1, 0.9, 1.1]} material={mats.orange}>
              <sphereGeometry args={[0.11, 10, 8]} />
            </mesh>
            <mesh position={[0, -0.025, 0.14]} rotation={[Math.PI / 2, 0, 0]} material={mats.cream}>
              <coneGeometry args={[0.055, 0.15, 8]} />
            </mesh>
            <mesh position={[0, -0.01, 0.22]} material={mats.black}>
              <sphereGeometry args={[0.018, 6, 5]} />
            </mesh>
            {[-1, 1].map((s) => (
              <group key={s}>
                <mesh position={[s * 0.065, 0.13, -0.01]} rotation={[0, 0, -s * 0.15]} material={mats.orange}>
                  <coneGeometry args={[0.045, 0.13, 6]} />
                </mesh>
                <mesh position={[s * 0.065, 0.2, -0.01]} material={mats.dark}>
                  <coneGeometry args={[0.02, 0.04, 6]} />
                </mesh>
                <mesh position={[s * 0.05, 0.03, 0.09]} material={mats.black}>
                  <sphereGeometry args={[0.014, 6, 5]} />
                </mesh>
              </group>
            ))}
          </group>
          <group ref={foxTail} position={[0, 0.2, -0.3]}>
            <mesh position={[0, 0, -0.17]} rotation={[Math.PI / 2, 0, 0]} material={mats.orange}>
              <capsuleGeometry args={[0.07, 0.26, 4, 8]} />
            </mesh>
            <mesh position={[0, 0, -0.38]} scale={[1, 1, 1.2]} material={mats.cream}>
              <sphereGeometry args={[0.07, 8, 6]} />
            </mesh>
          </group>
        </group>
        {legPos.map(([x, z], i) => (
          <group key={i} ref={(l) => void (legs.current[i] = l)} position={[x, 0.22, z]}>
            <mesh position={[0, -0.11, 0]} material={mats.dark}>
              <cylinderGeometry args={[0.022, 0.018, 0.22, 6]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
