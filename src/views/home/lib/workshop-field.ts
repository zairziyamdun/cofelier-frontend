import {
  Group,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  PointLight,
  ShadowMaterial,
  Vector3,
} from "three";

import type { Layout } from "../config/shots";
import { CUP, WORKSHOP, WORKSHOP_SHOTS } from "../config/workshop";

import { createBeanGeometry } from "./bean-geometry";
import { createBeanMaterial } from "./bean-material";
import { createCup } from "./cup";
import { createDripper, DRIPPER_BED } from "./dripper";
import { createGrounds } from "./grounds";
import type { Pause } from "./pace";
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

const { clamp, degToRad, inverseLerp, lerp, smoothstep } = MathUtils;
const during = (range: readonly [number, number], q: number) =>
  clamp(inverseLerp(range[0], range[1], q), 0, 1);

/**
 * «Мастерская»: сырое зерно сыплется сквозь луч, одно остаётся, темнеет в
 * обжарке и рассыпается в помол. Потом камера спускается за струёй, и та
 * наполняет чашку. Всё ведёт прокрутка (lib/story-moment); само по себе
 * движется только лёгкое покачивание, крошка, струя и пар. На телефоне без
 * воронки и струи: помол тает, а чашка ждёт уже полной.
 */
export class WorkshopField extends StudioScene {
  private readonly bean = new Group();
  private readonly roast = { value: 0 };
  private readonly grind = { value: 0 };
  private readonly ember = new PointLight(0xff8a3c, 0, 9, 1.6);
  private readonly dummy = new Object3D();
  private readonly rains: Rain[] = [];
  private readonly shot: (typeof WORKSHOP_SHOTS)[Layout];
  private cup?: ReturnType<typeof createCup>;
  private dripper?: ReturnType<typeof createDripper>;
  private grounds?: ReturnType<typeof createGrounds>;
  private whole?: Mesh;
  private caster?: Mesh;

  constructor(
    canvas: HTMLCanvasElement,
    fogColor: string,
    animated: boolean,
    layout: Layout,
    light: boolean,
  ) {
    super(canvas, fogColor, animated, true, light);
    this.shot = WORKSHOP_SHOTS[layout];
    this.hasFar = false;
  }

  protected async build(pause: Pause) {
    const { shot, roast, grind } = this;
    const random = seeded(73);

    const material = createBeanMaterial(this.noise, { roast, grind });
    const small = createBeanMaterial(this.noise, { roast });
    const fine = this.light
      ? await createBeanGeometry(90, 110, pause)
      : await createBeanGeometry(130, 160, pause);
    const rough = await createBeanGeometry(30, 36, pause);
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

    await pause();
    this.grounds = createGrounds({
      source: rough.getAttribute("position").array,
      count: shot.grains,
      light: this.light,
      random,
      grind,
      noise: this.noise,
      fall: this.fallTo(
        shot.dripper.y - this.screen + DRIPPER_BED * shot.dripper.scale,
      ),
    });
    this.scene.add(this.grounds.mesh);
    this.disposables.push(...this.grounds.disposables);

    await pause();
    // Чашка ждёт ровно на экран ниже: камера приходит к ней со страницей.
    this.cup = createCup(this.noise);
    const { group, disposables } = this.cup;
    group.scale.setScalar(shot.cup.scale);
    const floorShape = new PlaneGeometry(14, 9);
    const floorShadow = new ShadowMaterial({
      opacity: 0.55,
      fog: false,
      depthWrite: false,
    });
    const floor = new Mesh(floorShape, floorShadow);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);
    this.scene.add(group);
    this.disposables.push(...disposables, floorShape, floorShadow);

    if (!this.light) {
      await pause();
      const dripper = createDripper(this.noise);
      this.dripper = dripper;
      dripper.group.position.set(shot.cup.x, shot.dripper.y - this.screen, 0);
      dripper.group.scale.setScalar(shot.dripper.scale);
      this.scene.add(dripper.group);
      this.disposables.push(...dripper.disposables);
    }

    // Жар снизу: в обжарке зерно подсвечено, как над барабаном.
    this.ember.position.set(shot.bean[0] - 0.6, shot.bean[1] - 2.2, 1.6);
    this.ember.layers.enableAll();
    this.scene.add(this.ember);
  }

  protected pose() {
    const { time, look, scroll: q, shot, camera } = this;
    const [x, y, z, scale] = shot.bean;

    const arrive = smoothstep(q, ...WORKSHOP.arrive);
    const roast = during(WORKSHOP.roast, q);
    const grind = during(WORKSHOP.grind, q);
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
      const drain = during(this.light ? CUP.melt : CUP.drain, q);
      mesh.visible = grind > 0 && drain < 1;
      uniforms.uDrain.value = drain;
      uniforms.uTime.value = time;
      uniforms.uSize.value = scale;
      uniforms.uBean.value.copy(this.bean.matrixWorld);
    }

    this.pour(inverseLerp(...WORKSHOP.rain, q));

    // Спуск мягко начинается и мягко заканчивается, а к его концу камера чуть
    // приподнимается, чтобы было видно, как прибывает кофе. Всё встаёт на
    // место разом: иначе чашка доезжала бы рывком.
    const down = MathUtils.smootherstep(q, 1, 2) * this.screen;
    const tilt = MathUtils.smootherstep(q, 1.15, 2);
    const pitch = tilt * degToRad(21);
    // Камера встаёт против чашки, а кадр сдвигаем объективом: сбоку струя
    // под наклоном камеры косила бы.
    const aside = shot.cup.x * tilt;
    camera.position.set(
      look.x * 0.28 + aside,
      -look.y * 0.16 - down + Math.sin(pitch) * shot.cameraZ,
      Math.cos(pitch) * shot.cameraZ,
    );
    camera.lookAt(aside, -down, -6 * (1 - tilt));
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] =
      (-2 * aside) / (this.screen * camera.aspect);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();

    this.grounded = q > 1;
    this.moveLight(-down);
    // На низком экране шапка и заголовок занимают большую долю кадра —
    // чашка под ними встаёт ниже.
    const { lower } = shot.cup;
    const sink = lower * clamp((812 - this.height) / 244, 0, 1);
    if (this.dripper) this.dripper.group.visible = q > 0.98;
    const { cup } = this;
    if (!cup) return;
    cup.group.visible = q > 1;
    cup.group.position.set(shot.cup.x, shot.cup.y - sink - this.screen, 0);
    if (q > 1) cup.update({ ...this.pouring(q, cup.group.position.y), time });
  }

  private pouring(q: number, cupY: number) {
    if (!this.dripper) return { top: 0, fill: 1, reach: 0, flow: 0 };
    const from = this.dripper.group.position.y - cupY;
    return {
      top: from / this.shot.cup.scale,
      fill: during(CUP.fill, q),
      reach: during(CUP.reach, q),
      flow: 1 - smoothstep(q, ...CUP.stop),
    };
  }

  // Помол падает из-под воронки жерновов ровно в фильтр (см. millAt).
  private fallTo(y: number) {
    const [, from, , scale] = this.shot.bean;
    return (from - y) / scale - 0.5;
  }

  /** Высота экрана в единицах сцены — на ней стоит история. */
  private get screen() {
    return 2 * Math.tan(degToRad(this.camera.fov / 2)) * this.shot.cameraZ;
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
