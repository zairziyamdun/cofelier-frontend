import {
  ACESFilmicToneMapping,
  AmbientLight,
  BoxGeometry,
  Color,
  DirectionalLight,
  Fog,
  Group,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShadowMaterial,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";

import { type BeanSpot, type Layout, type Shot, SHOTS } from "../config/shots";

import { createBeanGeometry } from "./bean-geometry";
import { type BeanSplit, createBeanMaterial } from "./bean-material";
import { FocusLayer } from "./focus-layer";

type BeanFieldOptions = { layout: Layout; fogColor: string };

type Floater = {
  position: Vector3;
  turn: Vector3;
  scale: number;
  phase: number;
};

type Plane = { mesh: InstancedMesh; beans: Floater[] };

// Планы сцены — слои Three.js: каждый рисуется со своей резкостью.
const MIDDLE = 0;
const FAR = 1;
const NEAR = 2;

// Стена, на которой «написан» заголовок: на неё падают тени зёрен.
const WALL_Z = -1.5;
const SHADOW = 0.6;
// Ключевой свет — справа сверху, как луч на фоне.
const KEY_POSITION = new Vector3(6.5, 4.2, 4);

// Экспоненциальное сглаживание, не зависящее от частоты кадров.
const damp = (from: number, to: number, lambda: number, dt: number) =>
  MathUtils.damp(from, to, lambda, dt);

const { lerp, smoothstep } = MathUtils;
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

// Свой генератор вместо Math.random: раскладка зёрен — композиция кадра,
// она должна быть одинаковой при каждом заходе.
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

/**
 * 3D-сцена hero без React: зёрна парят тремя планами — размытые у камеры,
 * резкие вокруг главного зерна, тающие вдали. Холст прозрачный и лежит
 * между строками заголовка.
 */
export class BeanField {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(35, 1, 0.1, 40);
  private readonly heroPivot = new Group();
  private readonly split: BeanSplit = {
    open: { value: 0 },
    glow: { value: 0 },
    spread: { value: 0 },
  };
  private readonly shadow = new ShadowMaterial({
    opacity: SHADOW,
    fog: false,
    depthWrite: false,
  });
  private readonly key = new DirectionalLight(0xffdfb8, 6.5);
  private readonly shot: Shot;
  private readonly farFocus = new FocusLayer(FAR, 360, 1.1);
  private readonly nearFocus = new FocusLayer(NEAR, 220, 2.1);
  private readonly planes: Plane[] = [];
  private readonly dummy = new Object3D();
  private readonly disposables: { dispose(): void }[] = [];

  private frame = 0;
  private lastTime = 0;
  private time = 0;
  private ratio = 1;
  private pace = { frames: 0, spent: 0 };
  private running = false;
  private animated = true;
  private disposed = false;
  private compiling: Promise<unknown> = Promise.resolve();

  private appear = 0;
  private crowd = 1;
  private scroll = 0;
  private scrollSmooth = 0;
  private pointer = { x: 0, y: 0, sx: 0, sy: 0 };

  constructor(canvas: HTMLCanvasElement, options: BeanFieldOptions) {
    const dpr = window.devicePixelRatio || 1;
    this.renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      // На ретине сглаживание почти не видно, а стоит дорого.
      antialias: dpr < 2,
      powerPreference: "high-performance",
    });
    this.ratio = Math.min(dpr, 1.75);
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.autoClear = false;
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    // Тени считаются раз за кадр, а не для каждого плана.
    this.renderer.shadowMap.autoUpdate = false;

    this.shot = SHOTS[options.layout];
    this.scene.fog = new Fog(options.fogColor, 10, 27);
    this.addLight();
    this.disposables.push(this.farFocus, this.nearFocus);
  }

  async load(): Promise<void> {
    // Пауза: в dev React сразу размонтирует первый экземпляр — зря не строим.
    await new Promise((resolve) => setTimeout(resolve));
    if (this.disposed) return;

    const material = createBeanMaterial();
    const splitting = createBeanMaterial(this.split);
    const fine = createBeanGeometry(180, 210);
    const rough = createBeanGeometry(36, 44);
    this.disposables.push(material, splitting, fine, rough);

    const hero = new Mesh(fine, splitting);
    // Половины расходятся шире исходной формы — по её границам не отсечь.
    hero.frustumCulled = false;
    hero.castShadow = true;
    hero.receiveShadow = true;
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
      mesh.castShadow = layer === MIDDLE;
      mesh.receiveShadow = layer === MIDDLE;
      // Зёрна плывут каждый кадр — общая сфера всё равно устареет.
      mesh.frustumCulled = false;
      this.scene.add(mesh);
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

    // Шейдеры компилируются в фоне: иначе первый кадр блокирует поток
    // на десятки мс прямо во время появления hero.
    this.camera.layers.enableAll();
    this.compiling = this.renderer.compileAsync(this.scene, this.camera);
    await this.compiling;
  }

  setAnimated(animated: boolean) {
    this.animated = animated;
    if (!animated) this.appear = 1;
  }

  setScroll(progress: number) {
    this.scroll = progress;
  }

  setPointer(x: number, y: number) {
    this.pointer.x = x;
    this.pointer.y = y;
  }

  resize(width: number, height: number) {
    if (!width || !height) return;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.farFocus.resize(this.camera.aspect);
    this.nearFocus.resize(this.camera.aspect);
    if (!this.running) this.renderOnce();
  }

  renderOnce() {
    this.update(0);
    this.draw();
  }

  start() {
    if (this.running || !this.animated || this.disposed) return;
    this.running = true;
    this.lastTime = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.frame);
  }

  dispose() {
    this.stop();
    this.disposed = true;
    // Three.js падает, если убрать материалы посреди фоновой компиляции.
    void this.compiling.finally(() => this.release());
  }

  private release() {
    for (const { mesh } of this.planes) mesh.dispose();
    for (const item of this.disposables) item.dispose();
    this.renderer.dispose();
    // В dev React монтирует компонент дважды — освобождаем контекст сразу.
    this.renderer.forceContextLoss();
  }

  private tick = (now: number) => {
    if (!this.running) return;
    this.frame = requestAnimationFrame(this.tick);
    // Ограничение шага: после возврата на вкладку сцена не «прыгает».
    const dt = Math.min(Math.max(0, now - this.lastTime) / 1000, 1 / 20);
    this.lastTime = now;
    this.keepPace(dt);
    this.update(dt);
    this.draw();
  };

  // Слабая видеокарта не успевает — снижаем чёткость холста, а не плавность.
  private keepPace(dt: number) {
    const { pace } = this;
    pace.frames += 1;
    pace.spent += dt;
    if (pace.frames < 45) return;
    const average = pace.spent / pace.frames;
    this.pace = { frames: 0, spent: 0 };
    if (average < 1 / 48 || this.ratio <= 0.75) return;
    this.ratio = Math.max(0.75, this.ratio * 0.85);
    this.renderer.setPixelRatio(this.ratio);
  }

  // Один направленный свет, тонкий контур сзади и почти чёрная тень.
  private addLight() {
    const { shadow } = this.key;
    this.key.position.copy(KEY_POSITION);
    this.key.castShadow = true;
    shadow.mapSize.setScalar(1024);
    shadow.radius = 4;
    shadow.bias = -0.0004;
    shadow.normalBias = 0.02;
    Object.assign(shadow.camera, {
      left: -6,
      right: 6,
      top: 5,
      bottom: -5,
      near: 0.5,
      far: 20,
    });

    const rim = new DirectionalLight(0xe0a368, 3.2);
    rim.position.set(-5, 2.5, -4.5);
    const ambient = new AmbientLight(0xefd9c0, 0.32);
    // Свет должен доставать до всех трёх планов.
    for (const light of [this.key, rim, ambient]) light.layers.enableAll();
    this.scene.add(this.key, this.key.target, rim, ambient);

    // Отражения — тёмная комната с одной длинной лампой, а не белый павильон:
    // блик на зерне узкий и направленный.
    const room = new Scene();
    const box = new BoxGeometry();
    const lamp = new MeshBasicMaterial({
      color: new Color(0xffd9a8).multiplyScalar(14),
    });
    const strip = new Mesh(box, lamp);
    strip.position.set(5, 4, 2);
    strip.scale.set(0.4, 0.4, 7);
    const glow = new MeshBasicMaterial({
      color: new Color(0x795035).multiplyScalar(0.5),
    });
    const back = new Mesh(box, glow);
    back.position.set(-7, 1, -3);
    back.scale.set(0.3, 5, 5);
    room.add(strip, back);
    const pmrem = new PMREMGenerator(this.renderer);
    const environment = pmrem.fromScene(room, 0.03);
    this.scene.environment = environment.texture;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();
    box.dispose();
    lamp.dispose();
    glow.dispose();

    // Стена сама не видна, видна только тень на ней — и на буквах.
    const geometry = new PlaneGeometry(40, 24);
    const wall = new Mesh(geometry, this.shadow);
    wall.position.z = WALL_Z;
    wall.receiveShadow = true;
    this.scene.add(wall);
    this.disposables.push(environment, geometry, this.shadow);
  }

  private draw() {
    const { renderer, scene, camera } = this;
    renderer.setRenderTarget(null);
    renderer.clear();
    // Вблизи борозды теней на стене и мелких зёрен уже нет — не рисуем их.
    renderer.shadowMap.needsUpdate = this.shadow.opacity > 0.01;
    if (this.crowd > 0) this.farFocus.render(renderer, scene, camera);
    camera.layers.set(MIDDLE);
    renderer.render(scene, camera);
    if (this.crowd > 0) this.nearFocus.render(renderer, scene, camera);
  }

  private update(dt: number) {
    this.time += dt;
    const { time, pointer: p } = this;
    this.appear = Math.min(1, this.appear + dt / 2);
    const away = 1 - easeOutCubic(this.appear);

    p.sx = damp(p.sx, p.x, 2.2, dt);
    p.sy = damp(p.sy, p.y, 2.2, dt);
    this.scrollSmooth = damp(this.scrollSmooth, this.scroll, 10, dt);
    const s = this.scrollSmooth;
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
    this.crowd = 1 - smoothstep(s, 0.4, 0.6);
    this.shadow.opacity = SHADOW * (1 - turn);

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
        dummy.scale.setScalar(size * this.crowd);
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
      p.sx * 0.28 * calm + x * near,
      -p.sy * 0.16 * calm + y * near,
      surface + reach * (0.02 / reach) ** (s ** 1.5),
    );
    camera.lookAt(x * near, y * near, -6);
    // Сдвиг кадра объективом: щель встаёт в луч, а перспектива не косит.
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] = -gate.shift * near;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
}
