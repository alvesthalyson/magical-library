"use client";

import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import Hall from "./Hall";
import MagicWindow from "./MagicWindow";
import Chandelier from "./Chandelier";
import Dais from "./Dais";
import FloorDecor from "./FloorDecor";
import Furniture from "./Furniture";
import Armillary from "./Armillary";
import Bookshelves from "./Bookshelves";
import Staircase from "./Staircase";
import { LIGHTING } from "./constants";

// Cena principal. Cada parte da biblioteca é um componente próprio;
// aqui só montamos a composição, as luzes gerais e a câmera.
// Organização inspirada na planta (mapa_biblioteca_3d.jpg): vitral e palco ao norte
// (fundo), balcão e mesas pelo salão, medalhão e astrolábio no centro, entrada ao sul.
export default function LibraryScene() {
  return (
    <Canvas
      camera={{ position: [0, 2.4, 16], fov: 60, near: 0.1, far: 100 }}
      dpr={[1, 1.5]}
      gl={{ powerPreference: "high-performance" }}
      // Exposição = brilho global da imagem. Ajuste em constants.ts (LIGHTING.exposure)
      onCreated={({ gl }) => {
        gl.toneMappingExposure = LIGHTING.exposure;
      }}
    >
      {/* Fundo e névoa na mesma cor: o que está longe se dissolve em azul-escuro */}
      <color attach="background" args={["#0a1220"]} />
      <fog attach="fog" args={["#0a1220", 22, 80]} />

      {/* Luz ambiente "de hemisfério": azul vindo de cima, marrom quente vindo do chão */}
      <hemisphereLight args={["#6f94e0", "#4a2e18", LIGHTING.hemisphere]} />

      <Hall />
      <MagicWindow />
      <Dais />
      <FloorDecor />
      <Furniture />
      <Bookshelves />
      <Staircase />
      <Armillary position={[0, 0, 0]} />

      {/* Três lustres ao longo do salão (cada um traz uma luz dourada) */}
      <Chandelier position={[0, 13, -10]} />
      <Chandelier position={[0, 13, 2]} />
      <Chandelier position={[0, 13, 14]} />

      {/* TEMPORÁRIO: câmera orbital só para inspecionar o salão por todos os lados.
          Na Fase 3 será substituída pelos controles em primeira pessoa (WASD + mouse). */}
      <OrbitControls makeDefault target={[0, 4, -6]} maxDistance={30} />
    </Canvas>
  );
}
