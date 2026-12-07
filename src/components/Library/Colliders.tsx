"use client";

import { useMemo } from "react";
import { CuboidCollider, CylinderCollider } from "@react-three/rapier";
import { buildColliders } from "./colliderData";

// Transforma o catálogo de colisores (colliderData.ts) em objetos do motor Rapier.
// Eles não aparecem na tela: só existem para a física. Para vê-los, ligue
// DEBUG_PHYSICS em constants.ts.
//
// Como não estão dentro de nenhum <RigidBody>, são colisores ESTÁTICOS (parados),
// o que é exatamente o que paredes, estantes e móveis precisam ser.
export default function Colliders() {
  const { boxes, cylinders } = useMemo(buildColliders, []);

  return (
    <>
      {boxes.map((b, i) => (
        <CuboidCollider key={`b${i}`} args={b.half} position={b.pos} rotation={[0, b.angle ?? 0, 0]} />
      ))}
      {cylinders.map((c, i) => (
        <CylinderCollider key={`c${i}`} args={[c.halfHeight, c.radius]} position={c.pos} />
      ))}
    </>
  );
}
