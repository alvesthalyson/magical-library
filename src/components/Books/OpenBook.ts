import * as THREE from "three";
import {
  BOOK,
  PAGE,
  blockThickness,
  coverPose,
  leafProfile,
  restZLeft,
  restZRight,
  spineThickness,
} from "./bookGeometry";
import type { BookTextures } from "./pageTextures";

// O livro 3D: capa, contracapa, lombada, blocos de páginas e as folhas que se viram.
// Não é um componente React: é um objeto three.js comum, criado uma vez e reaproveitado
// para qualquer livro (só trocamos as texturas e a cor). A cada quadro, o
// BookInteraction chama update() com o quanto a capa e cada folha estão abertas.
//
// Peças (todas dentro de `group`):
//   - contracapa e capa da frente: caixas finas (a da frente gira em torno da lombada)
//   - lombada: caixa que afina quando o livro abre
//   - blocos direito/esquerdo: o "miolo" de páginas que vai passando de um lado a outro
//   - folhas: faixas dobráveis (geometria recalculada a cada quadro), com frente e verso

type Leaf = {
  geometry: THREE.BufferGeometry;
  positions: Float32Array;
  profile: Float32Array;
  front: THREE.MeshStandardMaterial;
  back: THREE.MeshStandardMaterial;
};

function makeLeafGeometry() {
  const n = BOOK.segments;
  const positions = new Float32Array((n + 1) * 2 * 3);
  const uv = new Float32Array((n + 1) * 2 * 2);
  const index: number[] = [];
  for (let j = 0; j <= n; j++) {
    // vértice de cima (2j) e de baixo (2j+1); x e z são preenchidos a cada quadro
    positions[(2 * j) * 3 + 1] = PAGE.h / 2;
    positions[(2 * j + 1) * 3 + 1] = -PAGE.h / 2;
    uv.set([j / n, 1], 2 * j * 2);
    uv.set([j / n, 0], (2 * j + 1) * 2);
    if (j < n) index.push(2 * j, 2 * j + 1, 2 * j + 2, 2 * j + 1, 2 * j + 3, 2 * j + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return { geometry, positions };
}

export class OpenBook {
  readonly group = new THREE.Group();

  private readonly leaves: Leaf[] = [];
  private readonly placeholder: THREE.DataTexture;
  private readonly edgeMat: THREE.MeshStandardMaterial; // lateral das capas (cor do livro)
  private readonly coverMat: THREE.MeshStandardMaterial; // capa da frente (por fora)
  private readonly endMat: THREE.MeshStandardMaterial; // guarda (por dentro das capas)
  private readonly spineMat: THREE.MeshStandardMaterial;
  private readonly paperMat: THREE.MeshStandardMaterial;
  private readonly frontCover: THREE.Mesh;
  private readonly spine: THREE.Mesh;
  private readonly blockRight: THREE.Mesh;
  private readonly blockLeft: THREE.Mesh;
  private readonly owned: Array<{ dispose: () => void }> = [];

  constructor(private readonly leafCount: number) {
    const { W, H, cover: c } = BOOK;

    // Textura branca 1x1 usada enquanto não há livro: assim o material sempre tem um
    // "map" e o three.js não precisa recompilar o shader quando a textura real chega.
    this.placeholder = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    this.placeholder.colorSpace = THREE.SRGBColorSpace;
    this.placeholder.needsUpdate = true;

    const std = (color: THREE.ColorRepresentation, roughness: number, mapped = true) =>
      new THREE.MeshStandardMaterial({ color, roughness, map: mapped ? this.placeholder : null });

    this.edgeMat = std("#5a2a2a", 0.7, false);
    this.coverMat = std("#ffffff", 0.6);
    this.endMat = std("#ffffff", 0.85);
    this.spineMat = std("#ffffff", 0.6);
    this.paperMat = std("#e6d5a8", 0.95, false);
    this.owned.push(this.edgeMat, this.coverMat, this.endMat, this.spineMat, this.paperMat);

    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    this.owned.push(boxGeo);

    // Contracapa: fica parada. Face de cima (+z) mostra a guarda, a de baixo a cor do livro.
    const backGeo = new THREE.BoxGeometry(W, H, c);
    this.owned.push(backGeo);
    // ordem das faces do BoxGeometry: +x, -x, +y, -y, +z, -z
    const back = new THREE.Mesh(backGeo, [
      this.edgeMat,
      this.edgeMat,
      this.edgeMat,
      this.edgeMat,
      this.endMat,
      this.edgeMat,
    ]);
    back.position.set(W / 2, H / 2, c / 2);
    this.group.add(back);

    // Capa da frente: caixa com a dobradiça na borda da lombada (x = 0)
    const coverGeo = new THREE.BoxGeometry(W, H, c);
    coverGeo.translate(W / 2, 0, 0);
    this.owned.push(coverGeo);
    this.frontCover = new THREE.Mesh(coverGeo, [
      this.edgeMat,
      this.edgeMat,
      this.edgeMat,
      this.edgeMat,
      this.coverMat, // +z: por fora quando fechado
      this.endMat, // -z: por dentro quando aberto
    ]);
    this.group.add(this.frontCover);

    // Lombada: a face -x é a que aparece na estante
    this.spine = new THREE.Mesh(boxGeo, [
      this.edgeMat,
      this.spineMat,
      this.edgeMat,
      this.edgeMat,
      this.edgeMat,
      this.edgeMat,
    ]);
    this.group.add(this.spine);

    // Blocos de páginas (miolo)
    this.blockRight = new THREE.Mesh(boxGeo, this.paperMat);
    this.blockLeft = new THREE.Mesh(boxGeo, this.paperMat);
    this.group.add(this.blockRight, this.blockLeft);

    // Folhas
    for (let i = 0; i < leafCount; i++) {
      const { geometry, positions } = makeLeafGeometry();
      const front = new THREE.MeshStandardMaterial({ map: this.placeholder, roughness: 0.9 });
      const back = new THREE.MeshStandardMaterial({
        map: this.placeholder,
        roughness: 0.9,
        side: THREE.BackSide,
      });
      const frontMesh = new THREE.Mesh(geometry, front);
      const backMesh = new THREE.Mesh(geometry, back);
      // As posições mudam a cada quadro: não deixamos o three.js "descartar" a folha
      // por achar que ela está fora da tela (a esfera de colisão ficaria desatualizada).
      frontMesh.frustumCulled = false;
      backMesh.frustumCulled = false;
      frontMesh.position.y = backMesh.position.y = H / 2;
      this.group.add(frontMesh, backMesh);
      this.owned.push(geometry, front, back);
      this.leaves.push({
        geometry,
        positions,
        profile: new Float32Array((BOOK.segments + 1) * 2),
        front,
        back,
      });
    }

    this.update(0, new Array(leafCount).fill(0));
    this.group.visible = false;
  }

  /** Coloca as texturas de um livro (ou volta ao branco se `textures` for null). */
  setBook(color: string | null, textures: BookTextures | null, spine: THREE.Texture | null) {
    this.edgeMat.color.set(color ?? "#5a2a2a");
    this.coverMat.map = textures?.cover ?? this.placeholder;
    this.endMat.map = textures?.endpaper ?? this.placeholder;
    this.spineMat.map = spine ?? this.placeholder;
    this.leaves.forEach((leaf, i) => {
      leaf.front.map = textures?.pages[2 * i] ?? this.placeholder;
      leaf.back.map = textures?.pages[2 * i + 1] ?? this.placeholder;
    });
  }

  /**
   * Posiciona tudo. `cover` e cada `leaf` vão de 0 (fechado / à direita) a 1 (aberto /
   * à esquerda) e já devem vir suavizados (curva "S").
   */
  update(cover: number, leaf: readonly number[]) {
    const { H, cover: c } = BOOK;

    const bt = blockThickness(this.leafCount, leaf);
    const bw = PAGE.w - 0.002;
    const bh = PAGE.h - 0.004;
    this.blockRight.scale.set(bw, bh, Math.max(bt.right, 1e-4));
    this.blockRight.position.set(PAGE.w / 2 + 0.001, H / 2, c + bt.right / 2);
    this.blockLeft.scale.set(bw, bh, Math.max(bt.left, 1e-4));
    this.blockLeft.position.set(-PAGE.w / 2 - 0.001, H / 2, c + bt.left / 2);
    this.blockLeft.visible = bt.left > 2e-4;
    this.blockRight.visible = bt.right > 2e-4;

    // Capa da frente
    const pose = coverPose(cover);
    this.frontCover.position.set(0, H / 2, pose.hingeZ);
    this.frontCover.rotation.y = -pose.angle; // girar em y por -α aponta o eixo x para (cos α, sen α)

    // Lombada
    const st = spineThickness(cover);
    this.spine.scale.set(c, H, st);
    this.spine.position.set(-c / 2, H / 2, st / 2);

    // Folhas
    this.leaves.forEach((l, i) => {
      const f = leaf[i] ?? 0;
      leafProfile(f, restZRight(i, this.leafCount, bt.right), restZLeft(i, bt.left), l.profile);
      for (let j = 0; j <= BOOK.segments; j++) {
        const x = l.profile[2 * j];
        const z = l.profile[2 * j + 1];
        l.positions[(2 * j) * 3] = x;
        l.positions[(2 * j) * 3 + 2] = z;
        l.positions[(2 * j + 1) * 3] = x;
        l.positions[(2 * j + 1) * 3 + 2] = z;
      }
      l.geometry.attributes.position.needsUpdate = true;
      l.geometry.computeVertexNormals();
    });
  }

  dispose() {
    this.owned.forEach((o) => o.dispose());
    this.placeholder.dispose();
  }
}
