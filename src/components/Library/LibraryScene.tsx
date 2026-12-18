"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { PointerLockControls } from "@react-three/drei";
import { Physics } from "@react-three/rapier";
import Hall from "./Hall";
import MagicWindow from "./MagicWindow";
import Chandelier from "./Chandelier";
import LightFX from "./LightFX";
import Dais from "./Dais";
import Arches from "./Arches";
import Ivy from "./Ivy";
import FloorDecor from "./FloorDecor";
import Furniture from "./Furniture";
import Banners from "./Banners";
import Bookshelves from "./Bookshelves";
import Staircase from "./Staircase";
import Colliders from "./Colliders";
import Player from "../Player/Player";
import BookInteraction from "../Books/BookInteraction";
import Particles from "../Atmosphere/Particles";
import Sconces from "../Atmosphere/Sconces";
import AudioManager from "../Audio/AudioManager";
import SoundHint from "../UI/SoundHint";
import FadeOverlay from "../UI/FadeOverlay";
import StatsPanel from "../UI/StatsPanel";
import QualityControls from "../Quality/QualityControls";
import { useQuality } from "../Quality/qualityStore";
import ProgressManager from "../Progress/ProgressManager";
import ZoneGroup from "../World/ZoneGroup";
import ZoneEnvironment from "../World/ZoneEnvironment";
import ProceduralEnv from "../World/ProceduralEnv";
import ZoomControl from "../Player/ZoomControl";
import PortalManager from "../World/PortalManager";
import Portal from "../World/Portal";
import SecretManager from "../World/SecretManager";
import SecretGate from "../World/SecretGate";
import SecretRoom from "../World/SecretRoom";
import SecretColliders from "../World/SecretColliders";
import Toast from "../UI/Toast";
import StationManager from "../World/StationManager";
import EarthGlobe from "./EarthGlobe";
import StationPrompt from "../UI/StationPrompt";
import GlobePanel from "../UI/GlobePanel";
import DeskPanel from "../UI/DeskPanel";
import ConstellationPanel from "../UI/ConstellationPanel";
import ReservationsPanel from "../UI/ReservationsPanel";
import AccountPanel, { AccountBadge } from "../UI/AccountPanel";
import LangSwitcher from "../UI/LangSwitcher";
import StoryNarrator from "../Forest/StoryNarrator";
import Forest, { Sky } from "../Forest/Forest";
import ForestColliders from "../Forest/ForestColliders";
import { LIBRARY_PORTAL } from "../World/constants";
import Instructions from "../UI/Instructions";
import { Beacon, ReadySignal } from "../Guide/GuideScene";
import SearchPanel from "../Guide/SearchPanel";
import LoadingScreen from "../Guide/LoadingScreen";
import InteractionPrompt from "../UI/InteractionPrompt";
import BookReader from "../UI/BookReader";
import { ATMOSPHERE, DEBUG_PHYSICS, LIGHTING } from "./constants";

// Cena principal. Cada parte da biblioteca é um componente próprio;
// aqui só montamos a composição, as luzes gerais, a física e o jogador.
// Organização inspirada na planta (mapa_biblioteca_3d.jpg): vitral e palco ao norte
// (fundo), balcão e mesas pelo salão, medalhão e astrolábio no centro, entrada ao sul.
export default function LibraryScene() {
  const quality = useQuality();
  return (
    // O contêiner "relative" deixa a tela de instruções (HTML) ficar por cima do Canvas
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <Canvas
        camera={{ position: [0, 1.65, 17], fov: 60, near: 0.1, far: 100 }}
        dpr={quality.dpr}
        gl={{ powerPreference: "high-performance" }}
        // Exposição = brilho global da imagem. Ajuste em constants.ts (LIGHTING.exposure)
        onCreated={({ gl }) => {
          gl.toneMappingExposure = LIGHTING.exposure;
        }}
      >
        {/* Fundo e névoa na mesma cor: o que está longe se dissolve em azul-escuro */}
        <color attach="background" args={["#0a1220"]} />
        <fog attach="fog" args={["#0a1220", 22, 80]} />

        {/* Luz ambiente, cor do fundo e névoa mudam conforme a zona (biblioteca ou floresta) */}
        <ZoneEnvironment />
        <ProceduralEnv />
        <ZoomControl />

        {/* Biblioteca: só é desenhada enquanto o visitante está nela */}
        <ZoneGroup zone="library">
          <Hall />
          <MagicWindow />
          {/* Na parede da entrada, sem estantes lá em cima, outro vitral por cima do portal */}
          <MagicWindow side="front" />
          <Dais />
          <Arches />
          <Ivy />
          <FloorDecor />
          <Furniture />
          <Banners />
          <LightFX />
          <Bookshelves />
          <Sconces />
          <Particles count={Math.round(ATMOSPHERE.dust * quality.particles)} />
          <Staircase />
          {/* Globo terrestre no centro do salão: chegando perto, abre o painel dos países */}
          <EarthGlobe position={[0, 0, 0]} />
          {/* Três lustres ao longo do salão (cada um traz uma luz dourada) */}
          <Chandelier position={[0, 13, -10]} />
          <Chandelier position={[0, 13, 2]} />
          <Chandelier position={[0, 13, 14]} />
          <Portal position={[0, 0, LIBRARY_PORTAL.z]} />
          {/* Portal secreto: só aparece depois de ler o livro secreto até o fim */}
          <SecretGate />
        </ZoneGroup>

        {/* Floresta encantada (a 400 m dali): só é desenhada quando o visitante está nela */}
        <ZoneGroup zone="forest">
          <Forest />
          <Sky />
        </ZoneGroup>

        {/* Sala secreta (a -400 m): observatório sob as estrelas */}
        <ZoneGroup zone="secret">
          <SecretRoom />
        </ZoneGroup>

        <BookInteraction />
        <ZoneGroup zone="library">
          <Beacon />
        </ZoneGroup>
        <SecretManager />
        <StationManager />
        <AudioManager />
        <PortalManager />
        <QualityControls />
        <ProgressManager />

        {/* Física: o Rapier carrega de forma assíncrona, por isso o Suspense.
            Gravidade zerada no mundo: o visitante cuida da própria queda (Player.tsx). */}
        <Suspense fallback={null}>
          <Physics gravity={[0, 0, 0]} colliders={false} debug={DEBUG_PHYSICS}>
            <Colliders />
            <ForestColliders />
            <SecretColliders />
            <Player />
            <ReadySignal />
          </Physics>
        </Suspense>

        {/* Mouse em primeira pessoa: clicar prende o cursor; ESC solta */}
        <PointerLockControls makeDefault />
      </Canvas>

      <Instructions />
      <SearchPanel />
      <LoadingScreen />
      <InteractionPrompt />
      <BookReader />
      <SoundHint />
      <FadeOverlay />
      <Toast />
      <StationPrompt />
      <GlobePanel />
      <DeskPanel />
      <ConstellationPanel />
      <ReservationsPanel />
      <AccountPanel />
      <AccountBadge />
      <LangSwitcher />
      <StoryNarrator />
      <StatsPanel />
    </div>
  );
}
