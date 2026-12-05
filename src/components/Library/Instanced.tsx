"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import * as THREE from "three";

export type Placement = {
  position: [number, number, number];
  rotation?: [number, number, number]; // radianos (x, y, z)
  scale?: [number, number, number] | number;
  // Cor própria desta cópia (ex.: "#6a1f2b"). Só funciona se o material for branco
  // (o padrão): o Three.js multiplica a cor do material pela cor da instância.
  color?: string;
};

/**
 * Desenha MUITAS cópias do mesmo objeto com UMA única chamada de desenho (draw call).
 *
 * Por que isso importa para a sua GTX 1650: 200 balaústres como 200 <mesh> seriam
 * 200 draw calls. Como InstancedMesh, é 1. Vamos usar este componente também
 * para as lombadas dos livros nas estantes.
 *
 * Uso: passe a lista de posições e, como filhos, a geometria e o material:
 *   <Instanced placements={lista}>
 *     <boxGeometry args={[1, 1, 1]} />
 *     <meshStandardMaterial color="brown" />
 *   </Instanced>
 *
 * `placements` deve vir de useMemo, para não ser recriada a cada renderização.
 */
export function Instanced({
  placements,
  children,
}: {
  placements: Placement[];
  children: ReactNode;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);

  // Cada cópia tem uma "matriz" (posição + rotação + escala) guardada na GPU.
  // Usamos um Object3D auxiliar só para calcular essas matrizes.
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    placements.forEach((p, i) => {
      dummy.position.set(...p.position);
      dummy.rotation.set(...(p.rotation ?? [0, 0, 0]));
      if (typeof p.scale === "number") dummy.scale.setScalar(p.scale);
      else dummy.scale.set(...(p.scale ?? [1, 1, 1]));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (p.color) {
        color.set(p.color);
        mesh.setColorAt(i, color);
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [placements]);

  return (
    <instancedMesh
      // key: se a quantidade mudar, o Three.js precisa recriar o buffer
      key={placements.length}
      ref={ref}
      args={[undefined, undefined, placements.length]}
      // Evita que o conjunto suma da tela por um cálculo de "caixa de visibilidade" antigo
      frustumCulled={false}
    >
      {children}
    </instancedMesh>
  );
}
