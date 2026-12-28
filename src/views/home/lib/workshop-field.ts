import {
  Group,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PointLight,
  Vector3,
} from "three";

import type { Layout } from "../config/shots";
import { WORKSHOP, WORKSHOP_SHOTS } from "../config/workshop";

import { createBeanGeometry } from "./bean-geometry";
import { createBeanMaterial } from "./bean-material";
import { createGrounds } from "./grounds";
import { MIDDLE, NEAR, seeded, SHADOW, StudioScene } from "./studio-scene";

type Drop = {
  x: number;
  z: number;
  /** Откуда падает и насколько быстрее соседей. */
  from: number;
  speed: number;
  turn: Vector3;
  scale: number;
};

type Rain = { mesh: InstancedMesh; drops: Drop[] };

const { lerp, smoothstep } = MathUtils;

/**
 * «Мастерская»: сырое зерно сыплется сквозь луч, одно остаётся, темнеет в
 * обжарке и рассыпается в помол. Всё ведёт прокрутка; само по себе движется
 * только лёгкое покачивание и крошка в воронке.
 */
export class WorkshopField extends StudioScene {
  private readonly bean = new Group();
  private readonly roast = { value: 0 };
  private readonly grind = { value: 0 };
  private readonly ember = new PointLight(0xff8a3c, 0, 9, 1.6);
  private readonly dummy = new Object3D();
  private readonly rains: Rain[] = [];
  private readonly shot: (typeof WORKSHOP_SHOTS)[Layout];
  private grounds?: ReturnType<typeof createGrounds>;
  private whole?: Mesh;
  private caster?: Mesh;

  constructor(
    canvas: HTMLCanvasElement,
    fogColor: string,
    animated: boolean,
    layout: Layout,
  ) {
    super(canvas, fogColor, animated, true);
    this.shot = WORKSHOP_SHOTS[layout];
    this.hasFar = false;
  }

  protected build() {
    const { shot, roast, grind } = this;
    const random = seeded(73);

    const material = createBeanMaterial(this.noise, { roast, grind });
    const small = createBeanMaterial(this.noise, { roast });
    const fine = createBeanGeometry(130, 160);
    const rough = createBeanGeometry(30, 36);
    this.disposables.push(material, small, fine, rough);

    this.whole = new Mesh(fine, material);
    this.whole.receiveShadow = true;
    // Тень отбрасывает упрощённое зерно: край у неё мягкий, разницы не видно,
    // а видеокарте не нужно второй раз обходить подробную форму.
    const hidden = new MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
    });
    this.caster = new Mesh(rough, hidden);
    this.caster.castShadow = true;
    this.disposables.push(hidden);
    this.bean.add(this.whole, this.caster);
    this.scene.add(this.bean);

    const { count, x: width } = shot.rain;
    for (const [layer, amount] of [
      [MIDDLE, count],
      [NEAR, Math.round(count / 5)],
    ] as const) {
      const near = layer === NEAR;
      const mesh = new InstancedMesh(rough, small, amount);
      mesh.layers.set(layer);
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      this.disposables.push(mesh);
      this.rains.push({
        mesh,
        drops: Array.from({ length: amount }, (_, index) => ({
          // Ровный шаг по ширине с разбросом: без комков и дыр.
          x: lerp(
            width[0],
            width[1],
            ((index * 0.618) % 1) * 0.9 + random() * 0.1,
          ),
          z: near ? lerp(3.4, 5, random()) : lerp(-3.5, 2.4, random()),
          from: lerp(4, 11, random()),
          speed: lerp(0.8, 1.35, random()),
          turn: new Vector3(random(), random(), random()).multiplyScalar(6.28),
          scale: near ? lerp(0.24, 0.42, random()) : lerp(0.2, 0.36, random()),
        })),
      });
    }

    this.grounds = createGrounds({
      source: rough.getAttribute("position").array,
      count: shot.grains,
      random,
      grind,
      noise: this.noise,
    });
    this.scene.add(this.grounds.mesh);
    this.disposables.push(...this.grounds.disposables);

    // Жар снизу: в обжарке зерно подсвечено, как над барабаном.
    this.ember.position.set(shot.bean[0] - 0.6, shot.bean[1] - 2.2, 1.6);
    this.ember.layers.enableAll();
    this.scene.add(this.ember);
  }

  protected pose() {
    const { time, look, scroll: q, shot, camera } = this;
    const [x, y, z, scale] = shot.bean;

    const arrive = smoothstep(q, ...WORKSHOP.arrive);
    const roast = MathUtils.clamp(
      MathUtils.inverseLerp(...WORKSHOP.roast, q),
      0,
      1,
    );
    const grind = MathUtils.clamp(
      MathUtils.inverseLerp(...WORKSHOP.grind, q),
      0,
      1,
    );
    this.roast.value = roast;
    this.grind.value = grind;
    this.ember.intensity = 17 * Math.sin(Math.PI * roast) ** 2;
    this.shadow.opacity = SHADOW * arrive * (1 - smoothstep(grind, 0, 0.5));

    // Главное зерно прилетает от зрителя вместе с остальными и встаёт в луч.
    this.bean.position.set(
      lerp(x + 1.2, x, arrive),
      lerp(5.4, y, arrive) + Math.sin(time * 0.42) * 0.045,
      lerp(3.4, z, arrive),
    );
    this.bean.scale.setScalar(scale);
    // В обжарке зерно делает оборот, как в барабане; к концу борозда снова видна.
    this.bean.rotation.set(
      1.12 +
        (1 - arrive) * 2.4 +
        roast * Math.PI * 2 +
        Math.sin(time * 0.21) * 0.12,
      -0.42 + Math.sin(time * 0.26) * 0.14,
      -0.5 + (1 - arrive) * 1.2 + grind * 0.5,
      "YZX",
    );
    this.bean.visible = arrive > 0;
    if (this.whole) this.whole.visible = grind < 0.75;
    // Тень тает вместе с зерном (shadow.opacity), а не пропадает разом.
    if (this.caster) this.caster.visible = grind < 0.5;

    if (this.grounds) {
      const { mesh, uniforms } = this.grounds;
      this.bean.updateMatrixWorld();
      mesh.visible = grind > 0;
      uniforms.uTime.value = time;
      uniforms.uSize.value = scale;
      uniforms.uBean.value.copy(this.bean.matrixWorld);
    }

    this.pour(MathUtils.inverseLerp(...WORKSHOP.rain, q));

    camera.position.set(look.x * 0.28, -look.y * 0.16, shot.cameraZ);
    camera.lookAt(0, 0, -6);
  }

  // Зёрна падают вместе с прокруткой: остановились вы — замерли и они.
  private pour(progress: number) {
    this.blurred = progress < 1;
    const { dummy } = this;
    for (const { mesh, drops } of this.rains) {
      mesh.visible = progress > 0 && progress < 1;
      if (!mesh.visible) continue;
      drops.forEach(({ x, z, from, speed, turn, scale }, index) => {
        const fallen = progress * 20 * speed;
        dummy.position.set(x, from - fallen, z);
        dummy.rotation.set(
          turn.x + fallen * 0.35,
          turn.y + this.time * 0.05,
          turn.z + fallen * 0.22,
        );
        dummy.scale.setScalar(scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
