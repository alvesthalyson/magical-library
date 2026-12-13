"use client";

import { useMemo } from "react";
import { Instanced, type Placement } from "./Instanced";
import Halos from "../Atmosphere/Halos";
import { makeLeather, makeShelfWood, makeSpineBoxGeometry, makeSpineSet } from "./realTextures";
import { mulberry32 } from "./textures";

// Mobília do salão, nas posições aproximadas da planta (mapa_biblioteca_3d.jpg):
// balcão longo ao centro-topo, mesas de leitura espalhadas e dois consoles perto da entrada.
// Tudo é feito com caixas instanciadas: poucos draw calls, ótimo para a GTX 1650.
//
// Os dados (TABLES, DESK, CONSOLES e buildFurniture) são exportados para que a colisão
// use exatamente as mesmas posições do visual.

const WOOD = "#3a2415";
const WOOD_LIGHT = "#5a3820";
const BRONZE = "#9a7430";
const LEATHER = "#6a2430";

export type Table = { x: number; z: number; angle: number; w: number; d: number };

export const TABLES: Table[] = [
  { x: -6.0, z: -3.7, angle: 0.7, w: 2.8, d: 1.5 },
  { x: 5.5, z: -11.5, angle: -0.8, w: 2.6, d: 1.5 },
  { x: 6.0, z: 0.3, angle: Math.PI / 2, w: 3.6, d: 1.5 }, // comprida, no sentido do salão
  { x: -6.2, z: 6.7, angle: 0.5, w: 2.6, d: 1.5 },
  { x: 6.2, z: 8.6, angle: -0.4, w: 2.2, d: 1.4 },
];

// Balcão longo (centro-topo da planta) e consoles perto da entrada
export const DESK = { x: 0, z: -7, w: 7.6, d: 2 };
export const CONSOLES = [
  { x: -4.05, z: 7.2 },
  { x: 3.6, z: 7.2 },
];

// Converte uma posição "no referencial da mesa" (lx = ao longo do comprimento,
// lz = ao longo da largura) para coordenadas do salão, considerando a mesa girada.
// É a fórmula da rotação em torno do eixo Y do Three.js.
export function toWorld(x: number, z: number, angle: number, lx: number, lz: number): [number, number] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [x + lx * c + lz * s, z - lx * s + lz * c];
}

// Calcula todas as peças (tampos, cavaletes e cadeiras) das mesas e do balcão
export function buildFurniture() {
  const tops: Placement[] = [];
  const supports: Placement[] = [];
  const chairBase: Placement[] = [];
  const chairSeat: Placement[] = [];
  const chairBack: Placement[] = [];
  const chairLegs: Placement[] = [];
  const chairRail: Placement[] = [];

  // Cadeira em (x, z), com o encosto "para trás" na direção do ângulo.
  // A direção "para trás" no mundo é (sin ângulo, cos ângulo).
  const addChair = (x: number, z: number, angle: number) => {
    const rotation: [number, number, number] = [0, angle, 0];
    chairBase.push({ position: [x, 0.23, z], rotation }); // só para a colisão (caixa da cadeira)
    // 4 pernas torneadas (finas) nos cantos, no referencial da cadeira
    for (const [lx, lz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]] as const) {
      const [wx, wz] = toWorld(x, z, angle, lx, lz);
      chairLegs.push({ position: [wx, 0.23, wz], scale: [0.045, 0.46, 0.045] });
    }
    const [rx, rz] = toWorld(x, z, angle, 0, 0.22);
    chairRail.push({ position: [rx, 1.2, rz], rotation, scale: [0.56, 0.06, 0.09] });
    chairSeat.push({ position: [x, 0.5, z], rotation });
    chairBack.push({
      position: [x + 0.22 * Math.sin(angle), 0.86, z + 0.22 * Math.cos(angle)],
      rotation,
    });
  };

  for (const t of TABLES) {
    const rotation: [number, number, number] = [0, t.angle, 0];
    tops.push({ position: [t.x, 0.8, t.z], rotation, scale: [t.w, 1, t.d] });

    // Dois cavaletes sustentam o tampo
    for (const lx of [-(t.w / 2 - 0.35), t.w / 2 - 0.35]) {
      const [wx, wz] = toWorld(t.x, t.z, t.angle, lx, 0);
      supports.push({ position: [wx, 0.375, wz], rotation, scale: [0.15, 0.75, t.d * 0.8] });
    }

    // Cadeiras nos dois lados compridos (2 por lado nas mesas grandes)
    const xs = t.w > 3 ? [-t.w / 4, t.w / 4] : [0];
    for (const lx of xs) {
      for (const side of [1, -1]) {
        const [cx, cz] = toWorld(t.x, t.z, t.angle, lx, side * (t.d / 2 + 0.5));
        addChair(cx, cz, side === 1 ? t.angle : t.angle + Math.PI);
      }
    }
  }

  // Uma cadeira em cada ponta do balcão
  addChair(DESK.x - 4.6, DESK.z, -Math.PI / 2);
  addChair(DESK.x + 4.6, DESK.z, Math.PI / 2);

  return { tops, supports, chairBase, chairSeat, chairBack, chairLegs, chairRail };
}

// Objetos sobre as mesas, o balcão e os consoles: velas, pilhas de livros, livros abertos,
// tinteiros e abajures. Posições calculadas uma vez (dados puros, sem React).
const TOP_Y = { table: 0.85, desk: 1.1, console: 1.16 };

export function buildProps() {
  const rand = mulberry32(88);
  const candleBase: Placement[] = [];
  const candle: Placement[] = [];
  const flames: [number, number, number][] = [];
  const stacks: Placement[] = [];
  const coverOpen: Placement[] = [];
  const pagesL: Placement[] = [];
  const pagesR: Placement[] = [];
  const ink: Placement[] = [];
  const quill: Placement[] = [];
  const lampBase: Placement[] = [];
  const lampShade: Placement[] = [];
  const lampGlow: [number, number, number][] = [];
  const COLORS = ["#6a1f2b", "#1f3b2c", "#14264a", "#6b4426", "#5c3a5e", "#8a6a2a"];

  const addCandle = (x: number, y: number, z: number) => {
    candleBase.push({ position: [x, y + 0.02, z] });
    candle.push({ position: [x, y + 0.14, z] });
    flames.push([x, y + 0.33, z]);
  };
  const addStack = (x: number, y: number, z: number, angle: number) => {
    const n = 2 + Math.floor(rand() * 3);
    let h = y;
    for (let i = 0; i < n; i++) {
      const th = 0.04 + rand() * 0.035;
      stacks.push({
        position: [x + (rand() - 0.5) * 0.03, h + th / 2, z + (rand() - 0.5) * 0.03],
        rotation: [0, angle + (rand() - 0.5) * 0.4, 0],
        scale: [0.26 - i * 0.012, th, 0.19 - i * 0.008],
        color: COLORS[Math.floor(rand() * COLORS.length)],
      });
      h += th;
    }
  };
  const addOpenBook = (x: number, y: number, z: number, angle: number) => {
    coverOpen.push({ position: [x, y + 0.012, z], rotation: [0, angle, 0], scale: [0.46, 0.024, 0.3] });
    for (const s of [-1, 1]) {
      const [px, pz] = toWorld(x, z, angle, s * 0.11, 0);
      (s < 0 ? pagesL : pagesR).push({ position: [px, y + 0.035, pz], rotation: [0, angle, -s * 0.12], scale: [0.21, 0.03, 0.27] });
    }
  };
  const addInk = (x: number, y: number, z: number, angle: number) => {
    ink.push({ position: [x, y + 0.04, z] });
    const [qx, qz] = toWorld(x, z, angle, 0.04, 0.03);
    quill.push({ position: [qx, y + 0.17, qz], rotation: [0.25, angle, -0.35], scale: [0.012, 0.3, 0.012] });
  };
  const addLamp = (x: number, y: number, z: number) => {
    lampBase.push({ position: [x, y + 0.2, z], scale: [0.04, 0.4, 0.04] });
    lampShade.push({ position: [x, y + 0.46, z] });
    lampGlow.push([x, y + 0.4, z]);
  };

  for (const t of TABLES) {
    const at = (lx: number, lz: number) => toWorld(t.x, t.z, t.angle, lx, lz);
    const [cx, cz] = at(0, 0);
    addCandle(cx, TOP_Y.table, cz);
    const [s1x, s1z] = at(-t.w * 0.28, 0.25);
    addStack(s1x, TOP_Y.table, s1z, t.angle);
    const [b1x, b1z] = at(t.w * 0.25, -0.2);
    addOpenBook(b1x, TOP_Y.table, b1z, t.angle + 0.15);
    if (t.w > 2.5) {
      const [ix, iz] = at(t.w * 0.38, 0.35);
      addInk(ix, TOP_Y.table, iz, t.angle);
    }
  }
  // balcão: lampiões, livros, velas e um livro aberto
  for (const dx of [-2.6, 2.6]) addLamp(DESK.x + dx, TOP_Y.desk, DESK.z - 0.3);
  for (const dx of [-1.2, 1.2]) addCandle(DESK.x + dx, TOP_Y.desk, DESK.z + 0.35);
  addStack(DESK.x - 0.2, TOP_Y.desk, DESK.z - 0.45, 0.1);
  addStack(DESK.x + 3.1, TOP_Y.desk, DESK.z + 0.4, -0.2);
  addOpenBook(DESK.x + 0.4, TOP_Y.desk, DESK.z + 0.1, 0.05);
  addInk(DESK.x - 1.0, TOP_Y.desk, DESK.z - 0.1, 0);
  // consoles: duas velas e uma pilha em cada
  for (const c of CONSOLES) {
    addCandle(c.x - 1.0, TOP_Y.console, c.z);
    addCandle(c.x + 1.0, TOP_Y.console, c.z);
    addStack(c.x, TOP_Y.console, c.z, 0.2);
  }
  return { candleBase, candle, flames, stacks, coverOpen, pagesL, pagesR, ink, quill, lampBase, lampShade, lampGlow };
}

export default function Furniture() {
  const parts = useMemo(buildFurniture, []);
  const props = useMemo(buildProps, []);
  const flameMesh = useMemo<Placement[]>(() => props.flames.map((p) => ({ position: p, scale: [0.018, 0.03, 0.018] as [number, number, number] })), [props]);
  const wood = useMemo(() => makeShelfWood(), []);
  const woodDark = useMemo(() => makeShelfWood(), []);
  const leather = useMemo(() => makeLeather(), []);
  const spines = useMemo(() => makeSpineSet(), []);
  const spineGeo = useMemo(() => makeSpineBoxGeometry(), []);
  useMemo(() => {
    wood.map.repeat.set(2, 1);
    wood.bump.repeat.set(2, 1);
    woodDark.map.repeat.set(1, 1);
  }, [wood, woodDark]);

  const deskTop = useMemo<Placement[]>(() => [{ position: [DESK.x, 1.05, DESK.z] }], []);
  const deskBody = useMemo<Placement[]>(() => [{ position: [DESK.x, 0.5, DESK.z] }], []);
  // almofadas (painéis) na frente do balcão, dos dois lados: dão a ideia de armário
  const deskPanels = useMemo<Placement[]>(() => {
    const list: Placement[] = [];
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        list.push({ position: [DESK.x - DESK.w / 2 + 0.65 + i * 1.3, 0.5, DESK.z + s * (DESK.d / 2 + 0.01)], scale: [1.0, 0.72, 0.03] });
      }
    }
    return list;
  }, []);
  const consoleBody = useMemo<Placement[]>(() => CONSOLES.map((c) => ({ position: [c.x, 0.55, c.z] as [number, number, number] })), []);
  const consoleTop = useMemo<Placement[]>(() => CONSOLES.map((c) => ({ position: [c.x, 1.12, c.z] as [number, number, number] })), []);
  // travessa (barra) ligando os dois cavaletes de cada mesa e "pés" no chão
  const stretchers = useMemo<Placement[]>(
    () => TABLES.map((t) => ({ position: [t.x, 0.2, t.z] as [number, number, number], rotation: [0, t.angle, 0] as [number, number, number], scale: [t.w - 0.7, 0.07, 0.09] as [number, number, number] })),
    [],
  );
  const aprons = useMemo<Placement[]>(
    () => TABLES.map((t) => ({ position: [t.x, 0.72, t.z] as [number, number, number], rotation: [0, t.angle, 0] as [number, number, number], scale: [t.w - 0.1, 0.1, t.d - 0.1] as [number, number, number] })),
    [],
  );

  const woodMat = <meshStandardMaterial map={wood.map} bumpMap={wood.bump} bumpScale={0.5} roughness={0.5} />;
  const darkMat = <meshStandardMaterial map={woodDark.map} bumpMap={woodDark.bump} bumpScale={0.5} color="#8a6a50" roughness={0.65} />;
  const leatherMat = <meshStandardMaterial map={leather.map} bumpMap={leather.bump} bumpScale={0.6} color="#8a3040" roughness={0.75} />;
  const brass = <meshStandardMaterial color={BRONZE} metalness={0.85} roughness={0.3} />;

  return (
    <group>
      {/* Mesas: tampo com borda, "saia" por baixo, cavaletes e travessa */}
      <Instanced placements={parts.tops}>
        <boxGeometry args={[1, 0.1, 1]} />
        {woodMat}
      </Instanced>
      <Instanced placements={aprons}>
        <boxGeometry args={[1, 1, 1]} />
        {darkMat}
      </Instanced>
      <Instanced placements={parts.supports}>
        <boxGeometry args={[1, 1, 1]} />
        {darkMat}
      </Instanced>
      <Instanced placements={stretchers}>
        <boxGeometry args={[1, 1, 1]} />
        {darkMat}
      </Instanced>

      {/* Cadeiras: pernas finas, assento e encosto estofados, travessa de madeira no alto */}
      <Instanced placements={parts.chairLegs}>
        <cylinderGeometry args={[0.7, 1, 1, 6]} />
        {darkMat}
      </Instanced>
      <Instanced placements={parts.chairSeat}>
        <boxGeometry args={[0.5, 0.08, 0.5]} />
        {leatherMat}
      </Instanced>
      <Instanced placements={parts.chairBack}>
        <boxGeometry args={[0.5, 0.62, 0.07]} />
        {leatherMat}
      </Instanced>
      <Instanced placements={parts.chairRail}>
        <boxGeometry args={[1, 1, 1]} />
        {darkMat}
      </Instanced>

      {/* Balcão longo com painéis */}
      <Instanced placements={deskBody}>
        <boxGeometry args={[DESK.w, 1, DESK.d]} />
        {darkMat}
      </Instanced>
      <Instanced placements={deskPanels}>
        <boxGeometry args={[1, 1, 1]} />
        {woodMat}
      </Instanced>
      <Instanced placements={deskTop}>
        <boxGeometry args={[DESK.w + 0.2, 0.1, DESK.d + 0.2]} />
        {woodMat}
      </Instanced>

      {/* Consoles perto da entrada */}
      <Instanced placements={consoleBody}>
        <boxGeometry args={[3.2, 1.1, 1.1]} />
        {darkMat}
      </Instanced>
      <Instanced placements={consoleTop}>
        <boxGeometry args={[3.3, 0.08, 1.2]} />
        {brass}
      </Instanced>

      {/* ---- objetos sobre as mesas ---- */}
      <Instanced placements={props.candleBase}>
        <cylinderGeometry args={[0.07, 0.09, 0.04, 10]} />
        {brass}
      </Instanced>
      <Instanced placements={props.candle}>
        <cylinderGeometry args={[0.025, 0.028, 0.24, 8]} />
        <meshStandardMaterial color="#efe2c4" roughness={0.9} emissive="#6a5a3a" />
      </Instanced>
      <Halos points={props.flames} size={0.55} />
      <Instanced placements={flameMesh}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshBasicMaterial color="#ffd28a" toneMapped={false} />
      </Instanced>

      <Instanced placements={props.stacks}>
        <primitive object={spineGeo} attach="geometry" />
        <meshStandardMaterial map={spines[2].map} bumpMap={spines[2].bump} bumpScale={1.2} roughness={0.7} />
      </Instanced>
      <Instanced placements={props.coverOpen}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#3a1a1a" roughness={0.8} />
      </Instanced>
      {[props.pagesL, props.pagesR].map((list, i) => (
        <Instanced key={i} placements={list}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#efe4c8" roughness={0.95} />
        </Instanced>
      ))}
      <Instanced placements={props.ink}>
        <cylinderGeometry args={[0.04, 0.05, 0.08, 10]} />
        <meshStandardMaterial color="#14141c" metalness={0.4} roughness={0.25} />
      </Instanced>
      <Instanced placements={props.quill}>
        <cylinderGeometry args={[0.6, 1, 1, 5]} />
        <meshStandardMaterial color="#e8e0d0" roughness={0.8} />
      </Instanced>

      {/* Abajures de leitura (base de latão + cúpula verde que brilha) */}
      <Instanced placements={props.lampBase}>
        <cylinderGeometry args={[0.7, 1.6, 1, 8]} />
        {brass}
      </Instanced>
      <Instanced placements={props.lampShade}>
        <coneGeometry args={[0.17, 0.2, 14, 1, true]} />
        <meshStandardMaterial color="#1f6a4a" emissive="#2a9a66" emissiveIntensity={0.7} side={2} roughness={0.4} />
      </Instanced>
      <Halos points={props.lampGlow} size={1.1} color="#ffe3a0" opacity={0.5} />
    </group>
  );
}
