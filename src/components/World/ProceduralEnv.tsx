"use client";

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * Reflexos de ambiente sem arquivo HDRI: o Three.js traz uma "sala de estúdio" pronta
 * (RoomEnvironment) que, convertida por PMREMGenerator, vira o mapa que metais e vernizes
 * refletem. É isso que faz o bronze, o mármore e o piso envernizado parecerem reais em vez
 * de escuros e chapados. Quando você baixar um HDRI de verdade, é só trocar esta fonte.
 *
 * environmentIntensity baixo: queremos um toque de reflexo, sem clarear o salão.
 */
export default function ProceduralEnv({ intensity = 0.22 }: { intensity?: number }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const target = pmrem.fromScene(room, 0.04);
    scene.environment = target.texture;
    scene.environmentIntensity = intensity;
    room.dispose();
    pmrem.dispose();
    return () => {
      scene.environment = null;
      target.dispose();
    };
  }, [gl, scene, intensity]);

  return null;
}
