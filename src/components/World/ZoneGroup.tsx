"use client";

import { useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import { worldStore, type Zone } from "./worldStore";

/**
 * Só desenha seu conteúdo quando o visitante está na zona indicada. Assim, dentro da
 * floresta a GPU não gasta nada com os 40 mil livros (e vice-versa).
 * Luzes dentro de um grupo invisível também são ignoradas pelo Three.js.
 */
export default function ZoneGroup({ zone, children }: { zone: Zone; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    if (ref.current) ref.current.visible = worldStore.get().zone === zone;
  });
  return (
    <group ref={ref} visible={zone === "library"}>
      {children}
    </group>
  );
}
