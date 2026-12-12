import { COUNTRY_GEO, LANDMASSES } from "../../data/geo";

// Desenho e projeção do globo terrestre. Tudo feito à mão com canvas 2D, sem imagens
// externas: o mapa vem de data/geo.ts (contornos simplificados).
//   drawEarth      -> textura "plana" (equirretangular) usada no globo 3D do salão
//   GlobeRenderer  -> desenha o globo de frente (projeção ortográfica) no painel, com giro
//   projectPoint   -> onde cai na tela um ponto (latitude, longitude)

const DEG = Math.PI / 180;

/** Textura plana do mundo: oceano, continentes, grade e (opcionalmente) marcas dos países. */
export function drawEarth(w: number, h: number, markCountries: string[] = []) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível neste navegador");
  const X = (lon: number) => ((lon + 180) / 360) * w;
  const Y = (lat: number) => ((90 - lat) / 180) * h;

  const sea = ctx.createLinearGradient(0, 0, 0, h);
  sea.addColorStop(0, "#0d3a63");
  sea.addColorStop(0.5, "#0a2d52");
  sea.addColorStop(1, "#0d3a63");
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, w, h);

  // Grade de latitudes e longitudes (a cada 30°)
  ctx.strokeStyle = "rgba(160,200,255,0.12)";
  ctx.lineWidth = 1;
  for (let lon = -180; lon <= 180; lon += 30) {
    ctx.beginPath();
    ctx.moveTo(X(lon), 0);
    ctx.lineTo(X(lon), h);
    ctx.stroke();
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    ctx.beginPath();
    ctx.moveTo(0, Y(lat));
    ctx.lineTo(w, Y(lat));
    ctx.stroke();
  }

  // Continentes
  for (const poly of LANDMASSES) {
    ctx.beginPath();
    poly.forEach(([lon, lat], i) => (i === 0 ? ctx.moveTo(X(lon), Y(lat)) : ctx.lineTo(X(lon), Y(lat))));
    ctx.closePath();
    ctx.fillStyle = "#3f7b53";
    ctx.fill();
    ctx.strokeStyle = "#8fd0a0";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Marcas douradas nos países que têm livros
  for (const name of markCountries) {
    const g = COUNTRY_GEO[name];
    if (!g) continue;
    const grad = ctx.createRadialGradient(X(g.lon), Y(g.lat), 0, X(g.lon), Y(g.lat), 9);
    grad.addColorStop(0, "rgba(255,226,140,1)");
    grad.addColorStop(0.4, "rgba(255,200,90,0.7)");
    grad.addColorStop(1, "rgba(255,200,90,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(X(g.lon) - 9, Y(g.lat) - 9, 18, 18);
  }
  return canvas;
}

/** Posição de um ponto (lat, lon) na tela do globo. x, y de -1 a 1; z > 0 = lado visível. */
export function projectPoint(latDeg: number, lonDeg: number, rot: number, tilt: number) {
  const lat = latDeg * DEG;
  const lon = lonDeg * DEG - rot;
  const px = Math.cos(lat) * Math.sin(lon);
  const py = Math.sin(lat);
  const pz = Math.cos(lat) * Math.cos(lon);
  const c = Math.cos(tilt);
  const s = Math.sin(tilt);
  return { x: px, y: py * c - pz * s, z: py * s + pz * c };
}

/**
 * Desenha a Terra como uma bola vista de frente. Para cada pixel do disco descobre qual
 * ponto da textura plana ele mostra (projeção inversa) e pinta com um sombreado leve.
 * O que não muda entre quadros (latitude e posição de cada pixel) é calculado uma vez.
 */
export class GlobeRenderer {
  readonly size: number;
  private texture: Uint8ClampedArray;
  private tw: number;
  private th: number;
  private lat: Float32Array;
  private lon0: Float32Array;
  private shade: Float32Array;
  private inside: Uint8Array;
  private image: ImageData;

  constructor(ctx: CanvasRenderingContext2D, size: number, earth: HTMLCanvasElement, tilt: number) {
    this.size = size;
    const ectx = earth.getContext("2d");
    if (!ectx) throw new Error("Canvas 2D indisponível neste navegador");
    this.tw = earth.width;
    this.th = earth.height;
    this.texture = ectx.getImageData(0, 0, earth.width, earth.height).data;
    const n = size * size;
    this.lat = new Float32Array(n);
    this.lon0 = new Float32Array(n);
    this.shade = new Float32Array(n);
    this.inside = new Uint8Array(n);
    this.image = ctx.createImageData(size, size);
    const R = size / 2 - 2;
    const c = Math.cos(tilt);
    const s = Math.sin(tilt);
    for (let j = 0; j < size; j++) {
      for (let i = 0; i < size; i++) {
        const x = (i + 0.5 - size / 2) / R;
        const y = (size / 2 - j - 0.5) / R;
        const r2 = x * x + y * y;
        if (r2 > 1) continue;
        const z = Math.sqrt(1 - r2);
        const k = j * size + i;
        // desfaz a inclinação: do espaço da tela para o espaço do mundo
        const py = y * c + z * s;
        const pz = -y * s + z * c;
        this.lat[k] = Math.asin(py);
        this.lon0[k] = Math.atan2(x, pz);
        this.shade[k] = 0.35 + 0.65 * Math.pow(z, 0.6);
        this.inside[k] = 1;
      }
    }
  }

  render(ctx: CanvasRenderingContext2D, rot: number) {
    const { size, tw, th, texture } = this;
    const out = this.image.data;
    for (let k = 0; k < size * size; k++) {
      const o = k * 4;
      if (!this.inside[k]) {
        out[o + 3] = 0;
        continue;
      }
      let u = (this.lon0[k] + rot) / (2 * Math.PI) + 0.5;
      u -= Math.floor(u);
      const v = 0.5 - this.lat[k] / Math.PI;
      const tx = Math.min(tw - 1, Math.floor(u * tw));
      const ty = Math.min(th - 1, Math.max(0, Math.floor(v * th)));
      const t = (ty * tw + tx) * 4;
      const sh = this.shade[k];
      out[o] = texture[t] * sh;
      out[o + 1] = texture[t + 1] * sh;
      out[o + 2] = texture[t + 2] * sh;
      out[o + 3] = 255;
    }
    ctx.putImageData(this.image, 0, 0);
  }
}
