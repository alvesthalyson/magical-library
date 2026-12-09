"use client";

import { useMemo } from "react";
import { CuboidCollider, CylinderCollider } from "@react-three/rapier";
import { buildForestColliders } from "./forestData";

// Colisores invisíveis da floresta: chão, bordas, troncos, árvore gigante e portais.
export default function ForestColliders() {
  const { boxes, cylinders } = useMemo(buildForestColliders, []);
  return (
    <>
      {boxes.map((b, i) => (
        <CuboidCollider key={`b${i}`} args={b.half} position={b.pos} />
      ))}
      {cylinders.map((c, i) => (
        <CylinderCollider key={`c${i}`} args={[c.halfHeight, c.radius]} position={c.pos} />
      ))}
    </>
  );
}
