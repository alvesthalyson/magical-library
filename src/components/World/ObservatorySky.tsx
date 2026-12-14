"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { SIGNS } from "../../data/constellations";
import { mulberry32 } from "../Library/textures";
import { createSkyTexture } from "./skyTexture";
import { drawConstellationArt } from "./constellationArt";
import { useStationState } from "./stationStore";
import { useWorldState } from "./worldStore";

// O teto do observatório é o céu: um domo com a Via Láctea e milhares de estrelas, estrelas
// que cintilam, estrelas cadentes de vez em quando e, quando o visitante escolhe uma data,
// a constelação do signo se desenha no céu acima do telescópio (olhe para cima!).

const DOME_R = 70;
const SKY_D = 56; // distância da constelação
const SKY_ELEV = (54 * Math.PI) / 180; // altura no céu (graus -> rad)
const SCOPE_FOV = 44; // campo de visão (graus) olhando pelo telescópio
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
// Estrelas da constelação no estilo "Cavaleiros do Zodíaco": núcleo branco, halo dourado e
// uma cruz de raios longos (mais as diagonais curtas), como os brilhos das armaduras.
const CON_STAR_FRAG = /* glsl */ `
  varying vec3 vC;
  varying float vA;
  void main() {
    vec2 q = gl_PointCoord - 0.5;
    float d = length(q);
    float core = smoothstep(0.12, 0.0, d);
    float halo = pow(smoothstep(0.5, 0.0, d), 2.5) * 0.55;
    float cross = max(0.0, 1.0 - abs(q.x) * 22.0) * max(0.0, 1.0 - abs(q.y) * 2.0)
                + max(0.0, 1.0 - abs(q.y) * 22.0) * max(0.0, 1.0 - abs(q.x) * 2.0);
    vec2 r = vec2(q.x + q.y, q.x - q.y) * 0.7071;
    float diag = (max(0.0, 1.0 - abs(r.x) * 30.0) * max(0.0, 1.0 - abs(r.y) * 4.5)
                + max(0.0, 1.0 - abs(r.y) * 30.0) * max(0.0, 1.0 - abs(r.x) * 4.5)) * 0.5;
    float k = clamp(core + halo + cross * 0.9 + diag, 0.0, 1.0) * vA;
    if (k < 0.01) discard;
    vec3 col = mix(vec3(1.0, 0.82, 0.45), vec3(1.0), clamp(core * 1.5 + cross * 0.4, 0.0, 1.0));
    gl_FragColor = vec4(col * k, k);
  }
`;
// ---------- linhas da constelação (fitas finas que "se desenham") ----------
const LINE_VERT = /* glsl */ `
  attribute float aSeg;
  uniform float uProgress;
  uniform float uCount;
  varying vec2 vUv;
  varying float vVis;
  void main() {
    vUv = uv;
    vVis = clamp(uProgress * (uCount + 1.0) - aSeg, 0.0, 1.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const LINE_FRAG = /* glsl */ `
  uniform float uOpacity;
  varying vec2 vUv;
  varying float vVis;
  void main() {
    float across = 1.0 - abs(vUv.y * 2.0 - 1.0);
    float a = pow(across, 1.6) * step(vUv.x, vVis) * uOpacity;
    gl_FragColor = vec4(vec3(1.0, 0.82, 0.92) * a, a);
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

  // ---- constelação: só o desenho (estrelas com brilho em cruz + linhas finas) ----
  const sign = SIGNS[st.sign] ?? SIGNS[0];
  const con = useMemo(() => {
    const rand = mulberry32(31 + st.sign);
    const S = SKY_SCALE;
    // ordem em que as estrelas "acendem": pela ordem em que aparecem nas linhas
    const order = new Map<number, number>();
    sign.lines.forEach(([a, b], i) => {
      if (!order.has(a)) order.set(a, i);
      if (!order.has(b)) order.set(b, i + 1);
    });
    const total = Math.max(1, sign.lines.length);
    const n = sign.stars.length;
    const pos = new Float32Array(n * 3);
    const phase = new Float32Array(n);
    const size = new Float32Array(n);
    const color = new Float32Array(n * 3);
    const appear = new Float32Array(n);
    sign.stars.forEach(([x, y], i) => {
      pos.set([x * S, y * S, 0], i * 3);
      phase[i] = rand();
      size[i] = 90 + rand() * 60;
      color.set([1, 0.93 - rand() * 0.1, 0.75 + rand() * 0.2], i * 3);
      appear[i] = Math.min(0.95, ((order.get(i) ?? 0) / total) * 0.85);
    });
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    starGeo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
    starGeo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    starGeo.setAttribute("aColor", new THREE.BufferAttribute(color, 3));
    starGeo.setAttribute("aAppear", new THREE.BufferAttribute(appear, 1));

    // fitas: cada linha vira um retângulo fino (2 triângulos) com uv.x ao longo e uv.y através
    const W = 0.11;
    const m = sign.lines.length;
    const lp = new Float32Array(m * 4 * 3);
    const luv = new Float32Array(m * 4 * 2);
    const seg = new Float32Array(m * 4);
    const idx: number[] = [];
    sign.lines.forEach(([a, b], i) => {
      const [ax, ay] = sign.stars[a];
      const [bx, by] = sign.stars[b];
      const dx = (bx - ax) * S;
      const dy = (by - ay) * S;
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * W;
      const ny = (dx / len) * W;
      const A = [ax * S, ay * S];
      const B = [bx * S, by * S];
      const base = i * 4;
      lp.set([A[0] + nx, A[1] + ny, 0, A[0] - nx, A[1] - ny, 0, B[0] + nx, B[1] + ny, 0, B[0] - nx, B[1] - ny, 0], base * 3);
      luv.set([0, 1, 0, 0, 1, 1, 1, 0], base * 2);
      seg.set([i, i, i, i], base);
      idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    });
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.BufferAttribute(lp, 3));
    lineGeo.setAttribute("uv", new THREE.BufferAttribute(luv, 2));
    lineGeo.setAttribute("aSeg", new THREE.BufferAttribute(seg, 1));
    lineGeo.setIndex(idx);

    const starMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uPix: { value: 1 }, uProgress: { value: 0 }, uPulse: { value: 1 } },
      vertexShader: TWINKLE_VERT,
      fragmentShader: CON_STAR_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    });
    const lineMat = new THREE.ShaderMaterial({
      uniforms: { uProgress: { value: 0 }, uCount: { value: m }, uOpacity: { value: 0.3 } },
      vertexShader: LINE_VERT,
      fragmentShader: LINE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      fog: false,
    });
    return { starGeo, lineGeo, starMat, lineMat };
  }, [sign, st.sign]);
  useEffect(
    () => () => {
      con.starGeo.dispose();
      con.lineGeo.dispose();
      con.starMat.dispose();
      con.lineMat.dispose();
    },
    [con],
  );

  // A figura do signo (carneiro, touro...) em traço fino com pontinhos brilhantes, atrás das estrelas
  const art = useMemo(() => new THREE.CanvasTexture(drawConstellationArt(st.sign, 1024, false, false)), [st.sign]);
  useEffect(() => () => art.dispose(), [art]);
  const artMat = useRef<THREE.MeshBasicMaterial>(null);
  const conGroup = useRef<THREE.Group>(null);
  const progress = useRef(0);
  const lastSign = useRef(-1);

  // ---- estrela cadente ----
  const meteor = useRef<THREE.Mesh>(null);
  const meteorMat = useRef<THREE.MeshBasicMaterial>(null);
  const meteorState = useRef({ next: 4, life: -1, total: 1 });

  // posição da constelação no céu: de frente para o centro da sala
  const conPos = useMemo<[number, number, number]>(() => [0, Math.sin(SKY_ELEV) * SKY_D, -Math.cos(SKY_ELEV) * SKY_D], []);
  useEffect(() => {
    conGroup.current?.lookAt(0, 0, 0);
    meteor.current?.lookAt(0, 0, 0);
  }, []);

  useFrame(({ clock }, dt) => {
    // Vista pelo telescópio: com o painel de constelações aberto, a câmera gira sozinha até
    // mirar o centro do desenho (de frente, sem distorção) e o campo de visão fecha, como numa
    // ocular. Ao fechar o painel, o ZoomControl devolve o campo de visão normal.
    if (st.open === "stars" && st.shown && conGroup.current) {
      conGroup.current.getWorldPosition(conWorld);
      lookM.lookAt(camera.position, conWorld, camera.up);
      lookQ.setFromRotationMatrix(lookM);
      camera.quaternion.slerp(lookQ, 1 - Math.exp(-5 * dt));
      const fov = THREE.MathUtils.damp(camera.fov, SCOPE_FOV, 5, dt);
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
        con.starMat.uniforms.uTime.value = t;
        con.starMat.uniforms.uPix.value = pr;
        con.starMat.uniforms.uProgress.value = p;
        con.lineMat.uniforms.uProgress.value = p;
        if (artMat.current) artMat.current.opacity = 0.95 * THREE.MathUtils.smoothstep(p, 0.2, 0.9);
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
        m.lookAt(0, 0, 0);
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
        <mesh position={[0, 0, -0.2]}>
          <planeGeometry args={[SKY_SCALE * 2.7, SKY_SCALE * 2.7]} />
          <meshBasicMaterial ref={artMat} map={art} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} toneMapped={false} />
        </mesh>
        <mesh geometry={con.lineGeo} material={con.lineMat} frustumCulled={false} />
        <points geometry={con.starGeo} material={con.starMat} frustumCulled={false} />
      </group>

      {/* estrela cadente */}
      <mesh ref={meteor} frustumCulled={false}>
        <planeGeometry args={[20, 0.35]} />
        <meshBasicMaterial ref={meteorMat} map={meteorTex} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
