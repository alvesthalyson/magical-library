import { SECRET_ROOM } from "./constants";

// Dados puros da sala secreta (sem React), usados tanto para desenhar quanto para a física,
// e por isso testáveis isoladamente. Coordenadas RELATIVAS ao centro da sala.

const SEGMENTS = 24; // as paredes redondas são 24 caixas retas

export type Box = { half: [number, number, number]; pos: [number, number, number]; angle?: number };
export type Cylinder = { halfHeight: number; radius: number; pos: [number, number, number] };

export const PEDESTALS = [0, 1, 2, 3].map((i) => {
  const a = (i * Math.PI) / 2 + Math.PI / 4;
  return { x: Math.cos(a) * 5.2, z: Math.sin(a) * 5.2 };
});

export function buildSecretColliders() {
  const [cx, cy, cz] = SECRET_ROOM.center;
  const R = SECRET_ROOM.radius;
  const H = SECRET_ROOM.wallH;
  const boxes: Box[] = [];
  const cylinders: Cylinder[] = [];

  // Piso (face de cima em y = 0)
  boxes.push({ half: [R + 1, 0.5, R + 1], pos: [cx, cy - 0.5, cz] });

  // Parede redonda: caixas tangentes a um círculo. Cada uma tem a face de dentro em R.
  const len = R * Math.tan(Math.PI / SEGMENTS); // meio comprimento (tangente)
  for (let i = 0; i < SEGMENTS; i++) {
    const a = (i / SEGMENTS) * Math.PI * 2;
    const d = R + 0.3; // centro da caixa (espessura 0,6)
    boxes.push({
      half: [0.3, H / 2, len + 0.05],
      pos: [cx + Math.cos(a) * d, cy + H / 2, cz + Math.sin(a) * d],
      // a caixa tem o comprimento no eixo z local; girar por -a deixa o eixo x apontando para fora
      angle: -a,
    });
  }

  // Astrolábio central e pedestais
  cylinders.push({ halfHeight: 0.4, radius: 0.9, pos: [cx, cy + 0.4, cz] });
  for (const p of PEDESTALS) cylinders.push({ halfHeight: 0.55, radius: 0.4, pos: [cx + p.x, cy + 0.55, cz + p.z] });

  return { boxes, cylinders };
}
