import * as THREE from "three";

// Texturas geradas por código, desenhadas num <canvas> 2D.
// Vantagens nesta fase: zero arquivos de imagem para baixar, nada para licenciar
// e fácil de ajustar. Mais tarde podemos trocar por texturas fotográficas
// (comprimidas) sem mudar o resto do código.
//
// IMPORTANTE: estas funções usam `document`, então só podem rodar no navegador.
// Elas são chamadas dentro de componentes do <Canvas>, que só existem no cliente.

// Gerador de números "aleatórios" com semente: sempre produz a mesma sequência.
// Assim a textura é idêntica a cada carregamento (Math.random mudaria toda vez).
export function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeCanvas(size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível neste navegador");
  return { canvas, ctx };
}

/**
 * Tábuas de nogueira escura. A imagem cobre 1 "ladrilho" e se repete pelo piso.
 * repeatX/repeatY = quantas vezes o ladrilho se repete em cada direção.
 */
export function createWoodTexture(repeatX: number, repeatY: number) {
  const size = 1024;
  const { canvas, ctx } = makeCanvas(size);
  const rand = mulberry32(7);

  const plankCount = 8;
  const plankW = size / plankCount;

  for (let i = 0; i < plankCount; i++) {
    const x0 = i * plankW;

    // Cada tábua tem um tom um pouco diferente (variação natural da madeira)
    const shade = 0.75 + rand() * 0.5;
    ctx.fillStyle = `rgb(${Math.round(104 * shade)},${Math.round(64 * shade)},${Math.round(34 * shade)})`;
    ctx.fillRect(x0, 0, plankW, size);

    // Veios: curvas finas e escuras de ponta a ponta. O ponto final tem o mesmo x
    // do inicial, para a textura emendar sem costura ao se repetir.
    for (let k = 0; k < 40; k++) {
      const x = x0 + rand() * plankW;
      ctx.strokeStyle = `rgba(20,10,4,${0.06 + rand() * 0.1})`;
      ctx.lineWidth = 1 + rand() * 2;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(
        x + (rand() - 0.5) * 14,
        size * 0.33,
        x + (rand() - 0.5) * 14,
        size * 0.66,
        x,
        size,
      );
      ctx.stroke();
    }

    // Frestas: uma linha escura entre tábuas e uma emenda transversal
    ctx.fillStyle = "rgba(10,5,2,0.8)";
    ctx.fillRect(x0, 0, 2, size);
    ctx.fillRect(x0, rand() * size, plankW, 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; // cores de imagem são sRGB
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = 8; // mantém nítido em ângulos rasantes (chão visto de longe)
  return texture;
}

/**
 * Vitral circular com a árvore da vida em dourado sobre vidro azul/ciano.
 * A imagem é quadrada; o círculo é "recortado" pela geometria (circleGeometry).
 */
export function createStainedGlassTexture() {
  const size = 1024;
  const c = size / 2;
  const { canvas, ctx } = makeCanvas(size);
  const rand = mulberry32(21);

  // 1) Fundo: azul profundo nas bordas, ciano luminoso no centro
  const bg = ctx.createRadialGradient(c, c, 0, c, c, c);
  bg.addColorStop(0, "#2f8fe0");
  bg.addColorStop(0.5, "#1f5fd0");
  bg.addColorStop(1, "#0c1f6a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // 2) Vidros coloridos: 24 fatias, a maioria azul/ciano, algumas âmbar
  const wedges = 24;
  for (let i = 0; i < wedges; i++) {
    const a0 = (i / wedges) * Math.PI * 2;
    const a1 = ((i + 1) / wedges) * Math.PI * 2;
    ctx.fillStyle =
      rand() < 0.15
        ? "rgba(255,170,60,0.30)"
        : i % 2 === 0
          ? "rgba(80,220,255,0.22)"
          : "rgba(20,50,160,0.30)";
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.arc(c, c, c, a0, a1);
    ctx.closePath();
    ctx.fill();
  }

  // 3) Chumbo dourado: anéis concêntricos e raios
  ctx.strokeStyle = "#e8b84a";
  ctx.lineWidth = 5;
  for (const r of [0.97, 0.78, 0.55, 0.3]) {
    ctx.beginPath();
    ctx.arc(c, c, r * c, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.lineWidth = 3;
  for (let i = 0; i < wedges; i++) {
    const a = (i / wedges) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * c * 0.3, c + Math.sin(a) * c * 0.3);
    ctx.lineTo(c + Math.cos(a) * c * 0.97, c + Math.sin(a) * c * 0.97);
    ctx.stroke();
  }

  // 4) Árvore da vida: galhos que se dividem recursivamente.
  // Primeiro só guardamos os segmentos; depois desenhamos TODOS os contornos escuros
  // e, por cima, TODO o dourado. Assim a árvore se destaca do fundo do vidro.
  ctx.lineCap = "round";
  const segments: { x: number; y: number; x2: number; y2: number; w: number }[] = [];
  const leaves: { x: number; y: number; r: number }[] = [];
  const branch = (x: number, y: number, angle: number, len: number, depth: number) => {
    if (depth === 0 || len < 6) {
      leaves.push({ x, y, r: 5 + rand() * 3 }); // ponta do galho: uma folha
      return;
    }
    const x2 = x + Math.cos(angle) * len;
    const y2 = y + Math.sin(angle) * len;
    segments.push({ x, y, x2, y2, w: depth * 2.4 });

    branch(x2, y2, angle - 0.45 + (rand() - 0.5) * 0.2, len * 0.72, depth - 1);
    branch(x2, y2, angle + 0.45 + (rand() - 0.5) * 0.2, len * 0.72, depth - 1);
    if (depth > 3) branch(x2, y2, angle + (rand() - 0.5) * 0.2, len * 0.68, depth - 1);
  };
  const baseY = c + c * 0.55;
  branch(c, baseY, -Math.PI / 2, 150, 7); // copa (cresce para cima: -90°)
  branch(c, baseY, Math.PI / 2 + 0.5, 80, 4); // raízes
  branch(c, baseY, Math.PI / 2 - 0.5, 80, 4);

  // Duas passadas: contorno escuro (mais grosso) e depois o dourado
  for (const [color, extra] of [
    ["#1a1440", 7],
    ["#ffcf5a", 0],
  ] as const) {
    ctx.strokeStyle = color;
    for (const s of segments) {
      ctx.lineWidth = s.w + extra;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();
    }
  }
  for (const l of leaves) {
    ctx.fillStyle = "#1a1440";
    ctx.beginPath();
    ctx.arc(l.x, l.y, l.r + 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffe08a";
    ctx.beginPath();
    ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
