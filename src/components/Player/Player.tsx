"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { CapsuleCollider, useRapier, type RapierCollider } from "@react-three/rapier";
import * as THREE from "three";
import { PLAYER } from "../Library/constants";
import { useKeys } from "./useKeys";
import { bookStore } from "../Books/bookStore";
import { playerBridge } from "./playerBridge";

// Distância do centro da cápsula até os pés
const FEET_TO_CENTER = PLAYER.halfHeight + PLAYER.radius;

/**
 * O visitante em primeira pessoa.
 *
 * Como funciona, a cada quadro:
 *  1. Lemos WASD e a direção para onde a câmera olha, e calculamos a velocidade desejada.
 *  2. Suavizamos essa velocidade (o passo "acelera" e "freia" em vez de ser seco).
 *  3. Perguntamos ao Rapier: "se eu quero me mover ASSIM, até onde posso ir sem
 *     atravessar nada?" (é o character controller). Ele desliza nas paredes e
 *     sobe degraus pequenos sozinho (autostep).
 *  4. Movemos a cápsula e colocamos a câmera nos olhos dela.
 *
 * O mouse (olhar em volta) é tratado por outro componente: o PointerLockControls.
 */
export default function Player() {
  const { world } = useRapier();
  const camera = useThree((state) => state.camera);
  const keys = useKeys();

  const collider = useRef<RapierCollider>(null);
  const controller = useRef<ReturnType<typeof world.createCharacterController> | null>(null);

  const velocity = useRef(new THREE.Vector3()); // velocidade horizontal (suavizada)
  const fallSpeed = useRef(0); // velocidade vertical (gravidade)
  const eyeY = useRef<number | null>(null); // altura suavizada dos olhos
  const eyeHeight = useRef<number>(PLAYER.eye); // altura dos olhos acima dos pés (muda ao agachar)
  const vectors = useRef({
    forward: new THREE.Vector3(),
    right: new THREE.Vector3(),
    wish: new THREE.Vector3(),
  });

  // O controlador é criado uma vez e removido ao sair
  useEffect(() => {
    const c = world.createCharacterController(0.02); // 2 cm de folga em volta do corpo
    c.setUp({ x: 0, y: 1, z: 0 });
    c.setSlideEnabled(true); // desliza ao longo da parede em vez de parar seco
    c.enableAutostep(0.3, 0.1, false); // sobe degraus de até 30 cm (os nossos têm ~21 cm)
    c.enableSnapToGround(0.3); // "cola" no chão ao descer escadas
    c.setMaxSlopeClimbAngle((50 * Math.PI) / 180);
    c.setMinSlopeSlideAngle((60 * Math.PI) / 180);
    controller.current = c;
    return () => {
      world.removeCharacterController(c);
      controller.current = null;
    };
  }, [world]);

  // Teletransporte (usado pelos portais): põe a cápsula no novo lugar e zera o movimento
  useEffect(() => {
    playerBridge.teleport = (x, y, z, yaw) => {
      collider.current?.setTranslation({ x, y: y + FEET_TO_CENTER + 0.05, z });
      velocity.current.set(0, 0, 0);
      fallSpeed.current = 0;
      eyeY.current = null; // a altura dos olhos "nasce" já no lugar certo, sem deslizar
      eyeHeight.current = PLAYER.eye;
      camera.position.set(x, y + PLAYER.eye, z);
      camera.rotation.set(0, yaw, 0);
    };
    return () => {
      playerBridge.teleport = null;
    };
  }, [camera]);

  useFrame((_, rawDelta) => {
    const body = collider.current;
    const ctrl = controller.current;
    if (!body || !ctrl) return;

    // Limita o delta: se a aba travar por 1 segundo, não "teleportamos" o visitante
    const dt = Math.min(rawDelta, 1 / 30);
    const v = vectors.current;

    // 1) Velocidade desejada. Só anda com o mouse "preso" (depois de clicar na tela)
    //    e sem um livro aberto na mão.
    const locked = document.pointerLockElement !== null && bookStore.get().phase === "idle";
    const k = keys.current;
    const ahead = locked ? Number(k.forward) - Number(k.back) : 0;
    const side = locked ? Number(k.right) - Number(k.left) : 0;

    camera.getWorldDirection(v.forward);
    v.forward.y = 0; // andamos no plano; olhar para cima/baixo não faz voar
    v.forward.normalize();
    v.right.set(-v.forward.z, 0, v.forward.x); // "direita" = perpendicular à frente

    v.wish.set(0, 0, 0).addScaledVector(v.forward, ahead).addScaledVector(v.right, side);
    if (v.wish.lengthSq() > 0) v.wish.normalize(); // diagonal não pode ser mais rápida
    const crouching = locked && k.crouch;
    v.wish.multiplyScalar(locked && k.run && !crouching ? PLAYER.run : PLAYER.walk);
    if (crouching) v.wish.multiplyScalar(PLAYER.crouchSpeed); // agachado anda devagar

    // 2) Suaviza: aproxima a velocidade atual da desejada (independente do FPS)
    velocity.current.lerp(v.wish, 1 - Math.exp(-10 * dt));

    // 3) Gravidade e colisão
    fallSpeed.current = Math.max(fallSpeed.current - 20 * dt, -25);
    ctrl.computeColliderMovement(body, {
      x: velocity.current.x * dt,
      y: fallSpeed.current * dt,
      z: velocity.current.z * dt,
    });
    const move = ctrl.computedMovement();
    if (ctrl.computedGrounded()) fallSpeed.current = 0;

    // 4) Move a cápsula e leva a câmera para os olhos dela
    const p = body.translation();
    const x = p.x + move.x;
    const y = p.y + move.y;
    const z = p.z + move.z;
    body.setTranslation({ x, y, z });

    // A altura dos olhos é suavizada: subir um degrau não "pula" a imagem, desliza.
    // Agachar só baixa os olhos (suavemente): ótimo para ler as prateleiras de baixo
    eyeHeight.current = THREE.MathUtils.damp(eyeHeight.current, crouching ? PLAYER.crouchEye : PLAYER.eye, 10, dt);
    const targetEye = y - FEET_TO_CENTER + eyeHeight.current;
    eyeY.current =
      eyeY.current === null ? targetEye : THREE.MathUtils.damp(eyeY.current, targetEye, 14, dt);
    camera.position.set(x, eyeY.current, z);
  });

  const [sx, sy, sz] = PLAYER.spawn;
  return (
    <CapsuleCollider
      ref={collider}
      args={[PLAYER.halfHeight, PLAYER.radius]}
      position={[sx, sy + FEET_TO_CENTER + 0.05, sz]}
    />
  );
}
