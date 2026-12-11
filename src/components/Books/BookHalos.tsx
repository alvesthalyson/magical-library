"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { BOOKS } from "../../data/books";
import { BOOK } from "./bookGeometry";
import { bookStore } from "./bookStore";

type Pose = { position: THREE.Vector3; quaternion: THREE.Quaternion };

const UNREAD = new THREE.Color("#ffc95e"); // dourado vivo: ainda não lido
const READ = new THREE.Color("#2f5a86"); // azul apagado: já lido
const RESERVED = new THREE.Color("#4fe39a"); // verde: reservado por você
const SECRET = new THREE.Color("#c28bff"); // violeta: o livro secreto
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

/**
 * Aura em volta de TODOS os livros que podem ser lidos, para se destacarem no meio das
 * estantes. Tudo é um único InstancedMesh (1 chamada de desenho para os 137 livros).
 * A aura pulsa devagar: dourada nos livros novos, azul apagada nos já lidos, verde nos
 * reservados e violeta no livro secreto. Some do livro que está nas mãos do leitor.
 */
export default function BookHalos({ poses }: { poses: Pose[] }) {
  const mesh = useRef<THREE.InstancedMesh>(null);

  const { geometry, material, matrices } = useMemo(() => {
    const { W, H, T } = BOOK;
    const m = 0.03; // quanto a aura passa da borda do livro (m)
    const geometry = new THREE.BoxGeometry(W + 2 * m, H + 2 * m + 0.02, T + 2 * m);
    geometry.translate(W / 2, H / 2, T / 2);
    const material = new THREE.MeshBasicMaterial({
      color: "#ffffff", // a cor de cada livro vem da instância
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const scale = new THREE.Vector3(1, 1, 1);
    const matrices = poses.map((p) => new THREE.Matrix4().compose(p.position, p.quaternion, scale));
    return { geometry, material, matrices };
  }, [poses]);

  // Aplica posições e cores; refaz quando a lista de lidos ou o livro nas mãos muda
  useEffect(() => {
    const im = mesh.current;
    if (!im) return;
    const apply = () => {
      const { read, reserved, activeId } = bookStore.get();
      for (let i = 0; i < matrices.length; i++) {
        im.setMatrixAt(i, activeId === i ? ZERO : matrices[i]);
        const color = reserved.includes(i)
          ? RESERVED
          : BOOKS[i]?.secret && !read.includes(i)
            ? SECRET
            : read.includes(i)
              ? READ
              : UNREAD;
        im.setColorAt(i, color);
      }
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere();
    };
    apply();
    let last = bookStore.get();
    const unsub = bookStore.subscribe(() => {
      const s = bookStore.get();
      if (s.read !== last.read || s.reserved !== last.reserved || s.activeId !== last.activeId) apply();
      last = s;
    });
    return () => unsub();
  }, [matrices]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  // Pulsa devagar (respira entre 0,18 e 0,34 de opacidade)
  useFrame(({ clock }) => {
    material.opacity = 0.26 + 0.08 * Math.sin(clock.elapsedTime * 2);
  });

  return <instancedMesh ref={mesh} args={[geometry, material, poses.length]} frustumCulled={false} />;
}
