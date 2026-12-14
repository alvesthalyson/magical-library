"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { mulberry32 } from "../Library/textures";
import { createSkyTexture } from "./skyTexture";
import { useStationState } from "./stationStore";
import { useWorldState } from "./worldStore";

// O teto do observatório é o céu: um domo com a Via Láctea e milhares de estrelas, estrelas
// que cintilam, estrelas cadentes de vez em quando e, quando o visitante escolhe uma data,
// a constelação do signo se desenha no céu acima do telescópio (olhe para cima!).

const DOME_R = 70;
const SKY_D = 56; // distância da constelação
const SKY_ELEV = (54 * Math.PI) / 180; // altura no céu (graus -> rad)
const SCOPE_FOV = 46; // campo de visão (graus) olhando pelo telescópio
const SKY_SCALE = 16; // metade da largura do desenho (unidades do mundo)
const REVEAL_SECONDS = 3.2;

// ---------- cintilação das estrelas brilhantes ----------
const TWINKLE_VERT = /* glsl */ `
  attribute float aPhase;
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aAppear;
  uniform float uTime;
  uniform float uPix;
  uniform float uProgress;
  uniform float uPulse;
  varying vec3 vC;
  varying float vA;
  void main() {
    float tw = 0.7 + 0.3 * sin(uTime * (1.2 + aPhase * 2.0) + aPhase * 40.0);
    float on = smoothstep(aAppear, aAppear + 0.12, uProgress);
    vA = tw * on;
    vC = aColor;
    gl_PointSize = aSize * (0.85 + 0.15 * tw) * uPix * (1.0 + uPulse * 0.12 * sin(uTime * 2.0 + aPhase * 6.0)) * on;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const TWINKLE_FRAG = /* glsl */ `
  varying vec3 vC;
  varying float vA;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float core = smoothstep(0.5, 0.0, d);
    float a = core * core;
    float spike = max(0.0, 1.0 - abs(gl_PointCoord.x - 0.5) * 14.0) * max(0.0, 1.0 - abs(gl_PointCoord.y - 0.5) * 2.0)
                + max(0.0, 1.0 - abs(gl_PointCoord.y - 0.5) * 14.0) * max(0.0, 1.0 - abs(gl_PointCoord.x - 0.5) * 2.0);
    float k = clamp(a + spike * 0.35, 0.0, 1.0) * vA;
    if (k < 0.01) discard;
    gl_FragColor = vec4(vC * k, k);
  }
`;
function meteorTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 16;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível neste navegador");
  const g = ctx.createLinearGradient(0, 0, 512, 0);
  g.addColorStop(0, "rgba(255,255,255,0)");
  g.addColorStop(0.5, "rgba(150,190,255,0.25)");
  g.addColorStop(0.85, "rgba(200,225,255,0.8)");
  g.addColorStop(1, "rgba(255,255,255,1)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 5, 512, 6);
  return new THREE.CanvasTexture(c);
}

export default function ObservatorySky() {
  const world = useWorldState();
  const [ready, setReady] = useState(false);
  // O céu é pesado (imagem grande): só é desenhado na primeira vez que o visitante entra aqui
  useEffect(() => {
    if (world.zone === "secret" && !ready) setReady(true);
  }, [world.zone, ready]);
  return ready ? <Sky /> : null;
}

function Sky() {
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const lookM = useMemo(() => new THREE.Matrix4(), []);
  const lookQ = useMemo(() => new THREE.Quaternion(), []);
  const conWorld = useMemo(() => new THREE.Vector3(), []);
  const eye = useMemo(() => new THREE.Vector3(), []);
  const euler = useMemo(() => new THREE.Euler(0, 0, 0, "YXZ"), []);
  const auto = useRef(true); // a câmera mira sozinha a constelação (até o visitante arrastar)
  const viewFov = useRef(SCOPE_FOV);
  const st = useStationState();
  const dome = useRef<THREE.Group>(null);
  const skyTex = useMemo(createSkyTexture, []);
  const meteorTex = useMemo(meteorTexture, []);
  useEffect(
    () => () => {
      skyTex.dispose();
      meteorTex.dispose();
    },
    [skyTex, meteorTex],
  );

  // ---- estrelas que cintilam: ~500 pontos espalhados pelo domo -----
  const twinkle = useMemo(() => {
    const rand = mulberry32(909);
    const n = 520;
    const pos = new Float32Array(n * 3);
    const phase = new Float32Array(n);
    const size = new Float32Array(n);
    const color = new Float32Array(n * 3);
    const appear = new Float32Array(n); // 0 => já acesa
    const pal = [[0.7, 0.8, 1], [1, 1, 1], [1, 0.93, 0.78], [1, 0.8, 0.6]];
    for (let i = 0; i < n; i++) {
      const y = rand() * 1.05 - 0.05; // só do horizonte para cima
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(1 - y * y);
      pos.set([Math.cos(a) * r * 66, y * 66, Math.sin(a) * r * 66], i * 3);
      phase[i] = rand();
      size[i] = 5 + Math.pow(rand(), 3) * 16;
      color.set(pal[Math.floor(rand() * pal.length)], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
    geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    geo.setAttribute("aColor", new THREE.BufferAttribute(color, 3));
    geo.setAttribute("aAppear", new THREE.BufferAttribute(appear, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uPix: { value: 1 }, uProgress: { value: 1 }, uPulse: { value: 0 } },
      vertexShader: TWINKLE_VERT,
      fragmentShader: TWINKLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    });
    return { geo, mat };
  }, []);

  // A constelação é uma imagem (public/constellations/NN-sky.webp, fundo já transparente).
  // Soma de luz sobre o céu: só o desenho e as estrelinhas brilham.
  const art = useMemo(() => {
    const t = new THREE.TextureLoader().load(`/constellations/${String(st.sign + 1).padStart(2, "0")}-sky.webp`);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [st.sign]);
  useEffect(() => () => art.dispose(), [art]);
  const artMat = useRef<THREE.MeshBasicMaterial>(null);
  // "mancha" escura e suave atrás do desenho: apaga um pouco as estrelas ao fundo e destaca a figura
  const dimMat = useRef<THREE.MeshBasicMaterial>(null);
  const dimTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D indisponível neste navegador");
    const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 64);
    g.addColorStop(0, "rgba(2,4,14,0.8)");
    g.addColorStop(0.65, "rgba(2,4,14,0.55)");
    g.addColorStop(1, "rgba(2,4,14,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  useEffect(() => () => dimTex.dispose(), [dimTex]);
  const conGroup = useRef<THREE.Group>(null);
  const progress = useRef(0);
  const lastSign = useRef(-1);

  // Vista do céu: mira sozinha ao abrir, ao trocar o signo e ao apertar "Centralizar"
  useEffect(() => {
    auto.current = true;
    viewFov.current = SCOPE_FOV;
  }, [st.open, st.sign, st.aimTick]);

  // Arrastar o mouse move o céu; a roda do mouse aproxima e afasta
  useEffect(() => {
    if (st.open !== "stars") return;
    const el = gl.domElement;
    let drag = false;
    const down = (e: PointerEvent) => {
      drag = true;
      el.setPointerCapture?.(e.pointerId);
    };
    const up = () => {
      drag = false;
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      auto.current = false;
      const k = THREE.MathUtils.degToRad(camera.fov) / el.clientHeight; // radianos por pixel
      euler.setFromQuaternion(camera.quaternion, "YXZ");
      euler.y += e.movementX * k;
      euler.x = THREE.MathUtils.clamp(euler.x + e.movementY * k, -1.5, 1.5);
      euler.z = 0;
      camera.quaternion.setFromEuler(euler);
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      viewFov.current = THREE.MathUtils.clamp(viewFov.current * Math.exp(e.deltaY * 0.001), 14, 75);
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    el.addEventListener("pointermove", move);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("wheel", wheel);
    };
  }, [st.open, gl, camera, euler]);

  // ---- estrela cadente ----
  const meteor = useRef<THREE.Mesh>(null);
  const meteorMat = useRef<THREE.MeshBasicMaterial>(null);
  const meteorState = useRef({ next: 4, life: -1, total: 1 });

  // posição da constelação no céu: de frente para o centro da sala
  const conPos = useMemo<[number, number, number]>(() => [0, Math.sin(SKY_ELEV) * SKY_D, -Math.cos(SKY_ELEV) * SKY_D], []);
  useEffect(() => {
    // A sala secreta fica a 400 m da origem do mundo: o "centro" para onde o desenho olha é o
    // olho de quem está no meio da sala, não o ponto (0,0,0) do mundo.
    const parent = conGroup.current?.parent;
    if (parent) {
      parent.updateWorldMatrix(true, false);
      parent.getWorldPosition(eye);
      eye.y += 1.65;
      conGroup.current?.lookAt(eye);
      meteor.current?.lookAt(eye);
    }
  }, []);

  useFrame(({ clock }, dt) => {
    // Com o painel de constelações aberto, a câmera gira sozinha até mirar o centro do desenho
    // (de frente, sem distorção) e o campo de visão fecha: o céu toma a tela toda. Ao fechar o
    // painel, o ZoomControl devolve o campo de visão normal.
    if (st.open === "stars" && st.shown && conGroup.current) {
      if (auto.current) {
        conGroup.current.getWorldPosition(conWorld);
        lookM.lookAt(camera.position, conWorld, camera.up);
        lookQ.setFromRotationMatrix(lookM);
        camera.quaternion.slerp(lookQ, 1 - Math.exp(-5 * dt));
      }
      const fov = THREE.MathUtils.damp(camera.fov, viewFov.current, 8, dt);
      if (Math.abs(fov - camera.fov) > 0.01) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    }
    const t = clock.elapsedTime;
    const pr = gl.getPixelRatio();
    // céu e estrelas giram bem devagar (a Terra gira)
    if (dome.current) dome.current.rotation.y = t * 0.004;
    twinkle.mat.uniforms.uTime.value = t;
    twinkle.mat.uniforms.uPix.value = pr;

    // revelação da constelação
    if (lastSign.current !== st.sign) {
      lastSign.current = st.sign;
      progress.current = 0;
    }
    const g = conGroup.current;
    if (g) {
      g.visible = st.shown;
      if (st.shown) {
        progress.current = Math.min(1, progress.current + dt / REVEAL_SECONDS);
        const p = progress.current;
        if (dimMat.current) dimMat.current.opacity = THREE.MathUtils.smoothstep(p, 0.1, 0.7);
        if (artMat.current) artMat.current.opacity = THREE.MathUtils.smoothstep(p, 0.2, 0.9);
      }
    }

    // estrela cadente: a cada 5–12 s cruza o céu em 0,9 s
    const m = meteor.current;
    const ms = meteorState.current;
    if (m && meteorMat.current) {
      if (ms.life < 0 && t > ms.next) {
        const az = Math.random() * Math.PI * 2;
        const el = (30 + Math.random() * 40) * (Math.PI / 180);
        m.position.set(Math.cos(az) * Math.cos(el) * 58, Math.sin(el) * 58, Math.sin(az) * Math.cos(el) * 58);
        m.parent?.getWorldPosition(eye);
        eye.y += 1.65;
        m.lookAt(eye);
        m.rotateZ(Math.random() * Math.PI * 2);
        ms.life = 0;
        ms.total = 0.7 + Math.random() * 0.5;
      }
      if (ms.life >= 0) {
        ms.life += dt;
        m.translateX(70 * dt);
        meteorMat.current.opacity = Math.sin(Math.PI * Math.min(1, ms.life / ms.total));
        if (ms.life >= ms.total) {
          ms.life = -1;
          ms.next = t + 5 + Math.random() * 7;
          meteorMat.current.opacity = 0;
        }
      }
    }
  });

  return (
    <group>
      {/* domo com a Via Láctea (poles na horizontal, onde ficam escondidos pela parede) */}
      <group ref={dome}>
        <mesh rotation={[Math.PI / 2, 0, 0]} frustumCulled={false}>
          <sphereGeometry args={[DOME_R, 48, 32]} />
          <meshBasicMaterial map={skyTex} side={THREE.BackSide} fog={false} depthWrite={false} toneMapped={false} />
        </mesh>
        <points geometry={twinkle.geo} material={twinkle.mat} frustumCulled={false} />
      </group>

      {/* constelação escolhida, desenhada no céu */}
      <group ref={conGroup} position={conPos} visible={false}>
        <mesh position={[0, 0, -0.4]}>
          <planeGeometry args={[SKY_SCALE * 3.2, SKY_SCALE * 3.2]} />
          <meshBasicMaterial ref={dimMat} map={dimTex} transparent opacity={0} depthWrite={false} fog={false} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, -0.2]}>
          <planeGeometry args={[SKY_SCALE * 2.7, SKY_SCALE * 2.7]} />
          <meshBasicMaterial ref={artMat} map={art} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} toneMapped={false} />
        </mesh>
      </group>

      {/* estrela cadente */}
      <mesh ref={meteor} frustumCulled={false}>
        <planeGeometry args={[20, 0.35]} />
        <meshBasicMaterial ref={meteorMat} map={meteorTex} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
