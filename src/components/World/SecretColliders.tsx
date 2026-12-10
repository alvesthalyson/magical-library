"use client";

import { useMemo } from "react";
import { CuboidCollider, CylinderCollider } from "@react-three/rapier";
import { buildSecretColliders } from "./secretData";

// Colisores invisíveis da sala secreta: piso, parede redonda, astrolábio e pedestais.
export default function SecretColliders() {
  const { boxes, cylinders } = useMemo(buildSecretColliders, []);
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
