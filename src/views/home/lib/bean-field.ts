import {
  Group,
  InstancedMesh,
  MathUtils,
  Mesh,
  Object3D,
  Vector3,
} from "three";

import { type BeanSpot, type Layout, type Shot, SHOTS } from "../config/shots";

import { createBeanGeometry } from "./bean-geometry";
import { type BeanSplit, createBeanMaterial } from "./bean-material";
import type { Pause } from "./pace";
import { FAR, MIDDLE, NEAR, seeded, StudioScene } from "./studio-scene";

type Floater = {
  position: Vector3;
  turn: Vector3;
  scale: number;
  phase: number;
};

type Plane = { mesh: InstancedMesh; beans: Floater[] };

const { lerp, smoothstep } = MathUtils;
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

/**
 * Первый экран: зёрна парят тремя планами — размытые у камеры, резкие вокруг
 * главного зерна, тающие вдали. Прокрутка раскрывает главное зерно.
 */
export class BeanField extends StudioScene {
  private readonly heroPivot = new Group();
  private readonly split: BeanSplit = {
    open: { value: 0 },
    glow: { value: 0 },
    spread: { value: 0 },
  };
  private readonly shot: Shot;
  private readonly planes: Plane[] = [];
  private readonly dummy = new Object3D();
  private appear: number;

  constructor(
    canvas: HTMLCanvasElement,
    fogColor: string,
    animated: boolean,
    layout: Layout,
    light: boolean,
  ) {
    super(canvas, fogColor, animated, false, light);
    this.shot = SHOTS[layout];
    // На телефоне зерно уже на экране — картинкой (ui/BeanStill), и первый кадр
    // обязан с ней совпасть; на компьютере оно прилетает.
    this.appear = animated && !light ? 0 : 1;
  }

  protected async build(pause: Pause) {
    const material = createBeanMaterial(this.noise);
    const splitting = createBeanMaterial(this.noise, { split: this.split });
    const fine = this.light
      ? await createBeanGeometry(110, 130, pause)
      : await createBeanGeometry(180, 210, pause);
    const rough = this.light
      ? await createBeanGeometry(24, 30, pause)
      : await createBeanGeometry(36, 44, pause);
    this.disposables.push(material, splitting, fine, rough);

    const hero = new Mesh(fine, splitting);
    // Половины расходятся шире исходной формы — по её границам не отсечь.
    hero.frustumCulled = false;
    this.heroPivot.add(hero);
    this.scene.add(this.heroPivot);

    const random = seeded(41);
    const { far } = this.shot;
    const farSpots = Array.from({ length: far.count }, (_, index): BeanSpot => {
      // Ровный шаг по ширине с небольшим разбросом: без комков и дыр.
      const step = (index + 0.2 + random() * 0.6) / far.count;
      return [
        MathUtils.lerp(...far.x, step),
        MathUtils.lerp(...far.y, random()),
        MathUtils.lerp(-5, -12, random()),
        MathUtils.lerp(0.26, 0.42, random()),
      ];
    });
    for (const [layer, spots] of [
      [MIDDLE, this.shot.middle],
      [FAR, farSpots],
      [NEAR, this.shot.near],
    ] as const) {
      const mesh = new InstancedMesh(rough, material, spots.length);
      mesh.layers.set(layer);
      // Зёрна плывут каждый кадр — общая сфера всё равно устареет.
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      this.disposables.push(mesh);
      this.planes.push({
        mesh,
        beans: spots.map(([x, y, z, scale]) => ({
          position: new Vector3(x, y, z),
          turn: new Vector3(random(), random(), random()).multiplyScalar(6.28),
          scale,
          phase: random() * 6.28,
        })),
      });
    }
  }

  protected pose(dt: number) {
    const { time, look: p, scroll: s } = this;
    this.appear = Math.min(1, this.appear + dt / 2);
    const away = 1 - easeOutCubic(this.appear);
    const { gate } = this.shot;
    // Проход: зерно поворачивается бороздой к зрителю, щель светится,
    // раскрывается, и камера проходит между половинами.
    const turn = smoothstep(s, 0, 0.45);
    const open = smoothstep(s, 0.42, 1) ** 1.4;
    this.split.open.value = open * 0.95;
    this.split.glow.value =
      smoothstep(s, 0.1, 0.4) * lerp(1.5, 0.8, smoothstep(s, 0.4, 0.6));
    // Чем ближе камера, тем тоньше полоска света — иначе она зальёт кадр.
    this.split.spread.value = lerp(0.028, 0.004, smoothstep(s, 0.1, 0.5));
    // Когда щель раскрыта, мелкие зёрна не должны заслонять напитки.
    const crowd = 1 - smoothstep(s, 0.4, 0.6);
    this.blurred = crowd > 0;

    // Главное зерно медленно поворачивается туда и обратно: борозда,
    // по которой его узнают, всегда остаётся на виду.
    const [x, y, z, scale] = this.shot.hero;
    this.heroPivot.position.set(
      x,
      y + Math.sin(time * 0.42) * 0.045 - away * 0.5,
      z - away * 2.5,
    );
    this.heroPivot.scale.setScalar(scale);
    // Порядок YZX: наклон вокруг длинной оси, потом крен, потом разворот.
    this.heroPivot.rotation.set(
      lerp(1.12 + Math.sin(time * 0.21) * 0.16, Math.PI / 2, turn),
      lerp(-0.38 + Math.sin(time * 0.26 + 1) * 0.24 - away * 0.7, 0, turn),
      lerp(0.72 + Math.sin(time * 0.17) * 0.07, gate.roll, turn),
      "YZX",
    );

    const { dummy } = this;
    for (const { mesh, beans } of this.planes) {
      beans.forEach(({ position, turn, scale: size, phase }, index) => {
        dummy.position.copy(position);
        dummy.position.y += Math.sin(time * 0.35 + phase) * 0.07;
        dummy.rotation.set(
          turn.x + time * 0.06,
          turn.y + time * 0.045,
          turn.z + Math.sin(time * 0.2 + phase) * 0.15,
        );
        dummy.scale.setScalar(size * crowd);
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }

    // Курсор чуть сдвигает точку взгляда. Прокрутка подводит камеру к борозде:
    // расстояние убывает в разы, а не на метры, — так наезд идёт ровно.
    const { camera } = this;
    const surface = z + scale * 0.2;
    const reach = this.shot.cameraZ - surface;
    const near = smoothstep(s, 0, 0.5);
    const calm = 1 - near;
    camera.position.set(
      p.x * 0.28 * calm + x * near,
      -p.y * 0.16 * calm + y * near,
      surface + reach * (0.02 / reach) ** (s ** 1.5),
    );
    camera.lookAt(x * near, y * near, -6);
    // Сдвиг кадра объективом: щель встаёт в луч, а перспектива не косит.
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] = -gate.shift * near;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
}
