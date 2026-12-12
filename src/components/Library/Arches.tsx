"use client";

import { useMemo } from "react";
import { COLUMNS, HALL } from "./constants";
import { makeStoneWall } from "./realTextures";

// Arcos ogivais (góticos) ligando as colunas, em cada lado do salão.
// Um arco ogival são DOIS arcos de círculo: cada um tem o centro no pé do arco do outro
// e raio igual ao vão. Os dois se encontram na ponta, em cima. É só enfeite (sem colisão):
// começam a 9,5 m do chão, bem acima da cabeça de quem anda pelas duas galerias.

const SPRING_Y = 9.5; // altura onde o arco "nasce" na coluna
const TUBE = 0.2; // espessura da pedra do arco

export default function Arches() {
  const stone = useMemo(() => makeStoneWall(2, 0.5), []);
  const bays = useMemo(() => {
    const zs = COLUMNS.z;
    return zs.slice(0, -1).map((z, i) => ({ mid: (z + zs[i + 1]) / 2, span: zs[i + 1] - z }));
  }, []);

  const mat = (
    <meshStandardMaterial map={stone.map} bumpMap={stone.bump} bumpScale={1} color="#b4b6cc" roughness={0.7} />
  );

  return (
    <group>
      {[-1, 1].map((side) =>
        bays.map((b) => {
          const r = b.span; // raio = vão (ogiva equilátera)
          return (
            // gira 90° para o "plano do arco" ficar ao longo de z (a direção entre as colunas)
            <group key={`${side}${b.mid}`} position={[side * COLUMNS.x, SPRING_Y, b.mid]} rotation={[0, -Math.PI / 2, 0]}>
              {/* metade que sobe da coluna da direita (centro no pé da esquerda) */}
              <mesh position={[-b.span / 2, 0, 0]}>
                <torusGeometry args={[r, TUBE, 8, 24, Math.PI / 3]} />
                {mat}
              </mesh>
              {/* metade que sobe da coluna da esquerda */}
              <mesh position={[b.span / 2, 0, 0]} rotation={[0, 0, (2 * Math.PI) / 3]}>
                <torusGeometry args={[r, TUBE, 8, 24, Math.PI / 3]} />
                {mat}
              </mesh>
            </group>
          );
        }),
      )}
    </group>
  );
}
// (HALL é usado só para lembrar a altura do teto: a ponta do arco chega a SPRING_Y + 0,87 x vão,
// ou seja, ~16,4 m, abaixo dos 18 m do teto.)
void HALL;
