"use client";

import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import Hall from "./Hall";
import MagicWindow from "./MagicWindow";
import Chandelier from "./Chandelier";

// Cena principal. Cada parte da biblioteca é um componente próprio;
// aqui só montamos a composição, as luzes gerais e a câmera.
export default function LibraryScene() {
  return (
    <Canvas
      camera={{ position: [0, 2.4, 16], fov: 60, near: 0.1, far: 100 }}
      dpr={[1, 1.5]}
      gl={{ powerPreference: "high-performance" }}
    >
      {/* Fundo e névoa na mesma cor: o que está longe se dissolve em azul-escuro */}
      <color attach="background" args={["#0a1220"]} />
      <fog attach="fog" args={["#0a1220", 18, 70]} />

      {/* Luz ambiente "de hemisfério": azul vindo de cima, marrom quente vindo do chão */}
      <hemisphereLight args={["#4a7bd0", "#3a2210", 0.5]} />

      <Hall />
      <MagicWindow />

      {/* Três lustres ao longo do salão (cada um traz uma luz dourada) */}
      <Chandelier position={[0, 13, -10]} />
      <Chandelier position={[0, 13, 2]} />
      <Chandelier position={[0, 13, 14]} />

      {/* TEMPORÁRIO: câmera orbital só para inspecionar o salão por todos os lados.
          Na Fase 3 será substituída pelos controles em primeira pessoa (WASD + mouse). */}
      <OrbitControls makeDefault target={[0, 6, -12]} maxDistance={30} />
    </Canvas>
  );
}
