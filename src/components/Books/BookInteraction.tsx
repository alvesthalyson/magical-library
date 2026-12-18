"use client";

import BookHalos from "./BookHalos";
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getShelves, type ShelfSlot } from "../Library/Bookshelves";
import { BOOKS, LEAVES } from "../../data/books";
import { BOOK, smoothstep } from "./bookGeometry";
import { OpenBook } from "./OpenBook";
import { createBookTextures, createSpineTexture, redrawSpineTexture, type BookTextures } from "./pageTextures";
import { langStore, useLang } from "../../i18n/langStore";
import { bookStore } from "./bookStore";

// Tudo da leitura que acontece DENTRO da cena 3D:
//   1. Os 12 livros "de verdade" nas estantes (objetos individuais, selecionáveis).
//   2. A mira: um raio saindo do centro da tela detecta o livro apontado (até REACH metros).
//   3. A tecla E tira o livro da estante, leva até a frente da câmera, abre a capa;
//      A/D (ou setas) viram as páginas; Esc fecha e devolve o livro à estante.
//
// Como o mouse fica "preso" durante a caminhada (pointer lock), os eventos de mouse
// do React não funcionam; por isso usamos um Raycaster manual, a cada quadro.

const REACH = 2.6; // distância máxima para pegar um livro (m)
const READ_DISTANCE = 0.5; // distância do livro à câmera durante a leitura (m)
const READ_FOV = 48; // zoom suave ao ler (o normal é 60)
const READ_TILT = -0.12; // inclinação do livro para trás (rad), como numa mesa de leitura
const READ_LIGHT = 1.0; // intensidade da luz de leitura
const READ_AMBIENT = 0.9; // luz ambiente na cena do livro
const SPEED = { pose: 1.3, cover: 1.8, leaf: 2.2 }; // "progresso por segundo" de cada animação

const CENTER = new THREE.Vector2(0, 0); // centro da tela

const approach = (value: number, target: number, step: number) =>
  value < target ? Math.min(target, value + step) : Math.max(target, value - step);

/** Posição e giro do livro parado na estante, a partir dos dados da estante. */
function slotPose(slot: ShelfSlot) {
  const [nx, nz] = slot.normal;
  // Eixos do livro: x = da lombada para as páginas (para dentro da parede), y = para cima,
  // z = x vezes y (a capa da frente fica deste lado).
  const x = new THREE.Vector3(-nx, 0, -nz);
  const y = new THREE.Vector3(0, 1, 0);
  const z = new THREE.Vector3().crossVectors(x, y);
  const quaternion = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(x, y, z),
  );
  return {
    position: new THREE.Vector3(...slot.origin),
    quaternion,
    out: new THREE.Vector3(nx, 0, nz), // direção "para fora da estante"
  };
}

export default function BookInteraction() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const gl = useThree((s) => s.gl);

  const slots = useMemo(() => getShelves().interactive, []);
  const poses = useMemo(() => slots.map(slotPose), [slots]);
  const anisotropy = useMemo(() => Math.min(8, gl.capabilities.getMaxAnisotropy()), [gl]);

  // Geometrias e materiais dos livros da estante (compartilhados e criados uma vez)
  const resources = useMemo(() => {
    const { W, H, T } = BOOK;
    const shelfGeo = new THREE.BoxGeometry(W, H, T);
    shelfGeo.translate(W / 2, H / 2, T / 2); // origem no pé da lombada, como no OpenBook
    // O BoxGeometry traz 6 grupos (1 por face) e cada grupo vira 1 draw call, mesmo com o
    // mesmo material. As 4 faces de capa (+y, -y, +z, -z) são vizinhas no índice: junta num
    // grupo só. Resultado: 3 draw calls por livro em vez de 6 (206 livros: -600 chamadas).
    shelfGeo.clearGroups();
    shelfGeo.addGroup(0, 6, 0); // borda das folhas
    shelfGeo.addGroup(6, 6, 1); // lombada
    shelfGeo.addGroup(12, 24, 2); // capa
    const glowGeo = new THREE.BoxGeometry(W + 0.016, H + 0.016, T + 0.016);
    glowGeo.translate(W / 2, H / 2, T / 2);
    const glowMat = new THREE.MeshBasicMaterial({
      color: "#ffd58a",
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    });
    const paper = new THREE.MeshStandardMaterial({ color: "#d9c79a", roughness: 0.95 });
    const spines = BOOKS.map((b) => createSpineTexture(b, langStore.get(), anisotropy));
    const mats = BOOKS.map((b, i) => {
      const cover = new THREE.MeshStandardMaterial({
        color: b.color,
        roughness: 0.7,
        // o livro secreto tem um brilho dourado discreto, para quem procura com atenção
        ...(b.secret ? { emissive: "#c9902a", emissiveIntensity: 0.45 } : {}),
      });
      const spine = new THREE.MeshStandardMaterial({
        map: spines[i],
        roughness: 0.6,
        ...(b.secret ? { emissive: "#ffffff", emissiveMap: spines[i], emissiveIntensity: 0.4 } : {}),
      });
      // grupos: 0 = borda das folhas (+x), 1 = lombada (-x), 2 = capa (as outras 4 faces)
      return { list: [paper, spine, cover], cover, spine };
    });
    return { shelfGeo, glowGeo, glowMat, paper, spines, mats };
  }, [anisotropy]);

  const book = useMemo(() => new OpenBook(LEAVES), []);

  // Ao trocar de idioma: redesenha as lombadas e manda refazer as páginas do livro aberto
  const lang = useLang();
  useEffect(() => {
    resources.spines.forEach((t, i) => redrawSpineTexture(t, BOOKS[i], lang));
    anim.current.builtFor = anim.current.builtFor === null ? null : -1;
  }, [lang, resources]);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);

  // O livro lido é desenhado numa SEGUNDA cena, por cima da principal (com a profundidade
  // zerada). Assim ele nunca atravessa estante ou parede, mesmo com o visitante colado
  // nelas: é como um objeto segurado na mão. Ela tem as próprias luzes: um ambiente
  // quente suave e a luz de leitura (lamp).
  const overlay = useMemo(() => {
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight("#fff0d8", "#6b4a2a", READ_AMBIENT));
    const lamp = new THREE.PointLight("#ffe2b0", 0, 0, 2);
    scene.add(lamp);
    scene.add(book.group);
    return { scene, lamp };
  }, [book]);

  const meshes = useRef<Array<THREE.Mesh | null>>([]);
  const groups = useRef<Array<THREE.Group | null>>([]);
  const glow = useRef<THREE.Mesh>(null);

  // Estado da animação (muda 60x por segundo, por isso fica num ref e não no React)
  const anim = useRef({
    builtFor: null as number | null,
    textures: null as BookTextures | null,
    p: 0, // progresso estante -> posição de leitura (0 a 1)
    cover: 0, // progresso da capa (0 fechada, 1 aberta)
    leaves: Array.from({ length: LEAVES }, () => 0),
    eased: Array.from({ length: LEAVES }, () => 0),
    baseFov: 60,
  });

  // Vetores reutilizados (evita criar objetos novos a cada quadro)
  const tmp = useRef({
    q: new THREE.Quaternion(),
    tilt: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), READ_TILT),
    forward: new THREE.Vector3(),
    up: new THREE.Vector3(),
    center: new THREE.Vector3(),
    offset: new THREE.Vector3(),
    readPos: new THREE.Vector3(),
  });

  // Teclado
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const st = bookStore.get();
      if (e.code === "KeyE") {
        if (st.phase === "idle" && st.focusedId !== null && document.pointerLockElement) {
          bookStore.open(st.focusedId);
          document.exitPointerLock(); // solta o mouse para a leitura (botões clicáveis)
        } else if (st.phase === "reading") {
          bookStore.requestClose(false);
        }
      } else if (e.code === "Escape") {
        bookStore.requestClose(false);
      } else if (st.phase === "reading") {
        if (["KeyD", "ArrowRight", "PageDown", "Space"].includes(e.code)) {
          e.preventDefault();
          bookStore.turn(1);
        } else if (["KeyA", "ArrowLeft", "PageUp"].includes(e.code)) {
          e.preventDefault();
          bookStore.turn(-1);
        }
      }
    };
    // Clique esquerdo também abre o livro apontado. Só vale com o mouse já preso à cena:
    // o primeiro clique (que entra na biblioteca) não abre nada. Usamos "click" porque ele
    // roda depois do PointerLockControls, então o exitPointerLock() final é o que vale.
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0) return;
      const st = bookStore.get();
      if (st.phase === "idle" && st.focusedId !== null && document.pointerLockElement) {
        bookStore.open(st.focusedId);
        document.exitPointerLock();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("click", onClick);
    };
  }, []);

  // Libera a memória da placa de vídeo ao sair
  useEffect(() => {
    const a = anim.current;
    // No modo de desenvolvimento o React monta, desmonta e monta de novo: por isso o livro é
    // (re)colocado na cena aqui, e não só na criação dela.
    overlay.scene.add(book.group);
    return () => {
      a.textures?.dispose();
      overlay.scene.remove(book.group);
      book.dispose();
      resources.shelfGeo.dispose();
      resources.glowGeo.dispose();
      resources.glowMat.dispose();
      resources.paper.dispose();
      resources.spines.forEach((t) => t.dispose());
      resources.mats.forEach((m) => {
        m.cover.dispose();
        m.spine.dispose();
      });
    };
  }, [book, resources, overlay]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const A = anim.current;
    const T = tmp.current;
    const st = bookStore.get();

    // Durante a leitura o mouse TEM que estar solto (senão os cliques vão para a cena e não
    // para os botões). O clique que abre o livro pode fazer o PointerLockControls prender o
    // mouse de novo na mesma hora; então, se isso acontecer, soltamos de novo.
    if (st.phase !== "idle" && document.pointerLockElement) document.exitPointerLock();

    // --- 1) Mira: qual livro está no centro da tela? ---
    if (st.phase === "idle") {
      if (document.pointerLockElement) {
        raycaster.setFromCamera(CENTER, camera);
        raycaster.far = REACH;
        const objs = meshes.current.filter((m): m is THREE.Mesh => m !== null);
        const hit = raycaster.intersectObjects(objs, false)[0];
        bookStore.focus(hit ? (hit.object.userData.bookId as number) : null);
      } else {
        bookStore.focus(null);
      }
    }

    // Brilho dourado em volta do livro apontado
    const fid = bookStore.get().focusedId;
    if (glow.current) {
      glow.current.visible = fid !== null;
      if (fid !== null) {
        glow.current.position.copy(poses[fid].position);
        glow.current.quaternion.copy(poses[fid].quaternion);
      }
    }

    // O livro que está nas mãos some da estante
    groups.current.forEach((g, i) => {
      // também some quando está longe (>26 m, já dentro da névoa): menos draw calls
      if (g) g.visible = st.activeId !== i && poses[i].position.distanceToSquared(camera.position) < 676;
    });

    // --- 2) Livro aberto ---
    const id = st.activeId;
    if (id === null) {
      if (A.builtFor !== null) {
        book.setBook(null, null, null);
        A.textures?.dispose();
        A.textures = null;
        A.builtFor = null;
      }
      book.group.visible = false;
      overlay.lamp.intensity = 0;
      return;
    }

    // Primeira vez com este livro: cria as texturas das páginas
    if (A.builtFor !== id) {
      A.textures?.dispose();
      A.textures = createBookTextures(BOOKS[id], langStore.get(), anisotropy);
      book.setBook(BOOKS[id].color, A.textures, resources.spines[id]);
      A.builtFor = id;
      A.p = 0;
      A.cover = 0;
      A.leaves.fill(0);
      A.baseFov = camera.fov;
    }
    book.group.visible = true;

    // Metas de cada animação, conforme a fase
    let pTarget = 1;
    let coverTarget = 0;
    const leavesFlat = A.leaves.every((v) => v < 0.01);
    if (st.phase === "opening") {
      coverTarget = A.p >= 0.98 ? 1 : 0; // a capa só abre depois do livro chegar
    } else if (st.phase === "reading") {
      coverTarget = 1;
    } else if (st.phase === "closing") {
      coverTarget = leavesFlat ? 0 : 1; // primeiro as folhas voltam, depois a capa fecha
      pTarget = A.cover > 0.001 ? 1 : 0; // por último o livro volta à estante
    }
    A.p = approach(A.p, pTarget, SPEED.pose * dt);
    A.cover = approach(A.cover, coverTarget, SPEED.cover * dt);
    for (let i = 0; i < LEAVES; i++) {
      const target = st.phase === "reading" && i < st.turned ? 1 : 0;
      A.leaves[i] = approach(A.leaves[i], target, SPEED.leaf * dt);
      A.eased[i] = smoothstep(A.leaves[i]);
    }

    if (st.phase === "opening" && A.cover >= 0.999) bookStore.startReading();

    const e = smoothstep(A.p);
    const fcs = smoothstep(A.cover);
    book.update(fcs, A.eased);

    // --- 3) Posição do livro: da estante até a frente da câmera ---
    T.q.copy(camera.quaternion).multiply(T.tilt);
    T.forward.set(0, 0, -1).applyQuaternion(camera.quaternion);
    T.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    T.center.copy(camera.position).addScaledVector(T.forward, READ_DISTANCE);
    // Fechado, o centro visual do livro está em x = W/2; aberto, em x = 0 (na lombada)
    T.offset.set(THREE.MathUtils.lerp(BOOK.W / 2, 0, fcs), BOOK.H / 2, BOOK.T / 2).applyQuaternion(T.q);
    T.readPos.copy(T.center).sub(T.offset);

    const shelf = poses[id];
    const g = book.group;
    g.position.lerpVectors(shelf.position, T.readPos, e);
    g.position.addScaledVector(shelf.out, 0.1 * Math.sin(Math.PI * e)); // puxa para fora da estante
    g.quaternion.copy(shelf.quaternion).slerp(T.q, e);

    // Zoom suave e luz de leitura (quente, vinda de cima e de trás do leitor)
    const fov = THREE.MathUtils.lerp(A.baseFov, READ_FOV, e);
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    overlay.lamp.position.copy(T.center).addScaledVector(T.up, 0.28).addScaledVector(T.forward, -0.32);
    overlay.lamp.intensity = READ_LIGHT * e;

    // --- 4) Terminou de fechar? ---
    if (st.phase === "closing" && A.p <= 0.001 && A.cover <= 0.001 && leavesFlat) {
      const relock = st.relock;
      camera.fov = A.baseFov;
      camera.updateProjectionMatrix();
      bookStore.finishClose();
      if (relock) {
        try {
          // Só funciona se o navegador ainda considerar o clique recente; se não, o
          // visitante clica na tela como no início.
          Promise.resolve(gl.domElement.requestPointerLock()).catch(() => {});
        } catch {
          /* ignorado */
        }
      }
    }
  });

  // Prioridade 1: o R3F deixa de desenhar sozinho e quem desenha somos nós, em duas passadas:
  // 1) a biblioteca; 2) só o livro, depois de zerar a profundidade (fica sempre por cima).
  useFrame(({ gl, scene, camera: cam }) => {
    // Os contadores do painel (P) somam as duas passadas, em vez de zerar a cada render()
    gl.info.autoReset = false;
    gl.info.reset();
    gl.render(scene, cam);
    if (book.group.visible) {
      const autoClear = gl.autoClear;
      gl.autoClear = false; // não apagar a imagem da biblioteca
      gl.clearDepth();
      gl.render(overlay.scene, cam);
      gl.autoClear = autoClear;
    }
  }, 1);

  return (
    <group>
      {slots.map((slot, i) => (
        <group
          key={slot.id}
          ref={(g) => {
            groups.current[i] = g;
          }}
          position={poses[i].position}
          quaternion={poses[i].quaternion}
        >
          <mesh
            ref={(m) => {
              meshes.current[i] = m;
            }}
            geometry={resources.shelfGeo}
            material={resources.mats[i].list}
            userData={{ bookId: slot.id }}
          />
        </group>
      ))}

      {/* Aura em todos os livros que podem ser lidos (dourada = novo, azul = já lido) */}
      <BookHalos poses={poses} />

      <mesh ref={glow} geometry={resources.glowGeo} material={resources.glowMat} visible={false} />

    </group>
  );
}
