import {
  ACESFilmicToneMapping,
  AmbientLight,
  type Data3DTexture,
  DirectionalLight,
  Fog,
  MathUtils,
  Mesh,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShadowMaterial,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";

import { createBeanNoise } from "./bean-noise";
import { compileScene } from "./compile-scene";
import { FocusLayer } from "./focus-layer";
import type { Pause } from "./pace";
import { firstLevel, LEVELS, Quality } from "./quality";
import { loadStudioLight } from "./studio-light";

// Планы сцены — слои Three.js: каждый рисуется со своей резкостью.
export const MIDDLE = 0;
export const FAR = 1;
export const NEAR = 2;

export const SHADOW = 0.6;
// Стена, на которой «написан» заголовок: на неё падают тени зёрен.
const WALL_Z = -1.5;
// Предел точек на холсте: на больших экранах мягкому кадру хватает и этого,
// а встроенная видеокарта не успевает закрасить больше.
const MAX_PIXELS = 1_700_000;
// Ключевой свет — справа сверху, как луч на фоне.
const KEY_POSITION = new Vector3(6.5, 4.2, 4);

/** Ниже этой чёткости холст заметно мутный. */
const MIN_RATIO = 0.75;

// Уровень, найденный первой сценой: вторая не подбирает его заново.
let knownLevel: number | undefined;

// Свой генератор вместо Math.random: раскладка зёрен — композиция кадра,
// она должна быть одинаковой при каждом заходе.
export function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

/**
 * Общая основа 3D-сцен главной, без React: один и тот же свет, прозрачный
 * холст, три плана резкости и цикл кадров. Сцена-наследник строит предметы
 * (build) и расставляет их на каждый кадр (pose).
 */
export abstract class StudioScene {
  protected readonly renderer: WebGLRenderer;
  protected readonly scene = new Scene();
  protected readonly camera = new PerspectiveCamera(35, 1, 0.1, 40);
  protected readonly shadow = new ShadowMaterial({
    opacity: SHADOW,
    fog: false,
    depthWrite: false,
  });
  protected readonly disposables: { dispose(): void }[] = [];
  protected time = 0;
  /** Высота холста на странице, px. */
  protected height = 0;
  /** Прокрутка и курсор, сглаженные: сцена догоняет их, а не прыгает. */
  protected scroll = 0;
  protected readonly look = { x: 0, y: 0 };
  /** Есть ли что рисовать на размытых планах. */
  protected blurred = true;
  protected hasFar = true;
  /** Предмет стоит на полу и отбрасывает тень туда, а не на стену. */
  protected grounded = false;

  private noiseTexture?: Data3DTexture;
  private readonly wall = new Mesh(new PlaneGeometry(40, 24), this.shadow);
  private readonly key = new DirectionalLight(0xffdfb8, 6.5);
  private readonly farFocus: FocusLayer;
  private readonly nearFocus: FocusLayer;
  private readonly pointer = { x: 0, y: 0 };
  private scrollTarget = 0;
  private frame = 0;
  private lastTime = 0;
  /** Плотность точек холста на полном качестве. */
  private ratio = 1;
  private readonly quality: Quality;
  /** Ход времени, 0…1: после картинки зерно трогается с места плавно. */
  private flow = 1;
  private odd = false;
  private running = false;
  private disposed = false;
  private loaded = false;
  private skipped = false;
  private work: Promise<unknown> = Promise.resolve();

  constructor(
    canvas: HTMLCanvasElement,
    fogColor: string,
    protected readonly animated: boolean,
    /** Нужны ли тени: на встроенной видеокарте это треть кадра. */
    shadows: boolean,
    /** Телефон: меньше точек, проще размытие и тени. */
    protected readonly light: boolean,
  ) {
    // На телефоне вместо второго прохода — текстура поменьше.
    this.farFocus = new FocusLayer(
      FAR,
      light ? 240 : 360,
      light ? [1] : [1, 1.1],
    );
    this.nearFocus = new FocusLayer(
      NEAR,
      light ? 110 : 220,
      light ? [1.3] : [1, 2.1],
    );
    const { deviceMemory } = navigator as { deviceMemory?: number };
    this.quality = new Quality(knownLevel ?? firstLevel(light, deviceMemory));
    if (light) this.flow = 0;
    const dpr = window.devicePixelRatio || 1;
    this.renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      // На ретине сглаживание почти не видно, а стоит дорого.
      antialias: dpr < 2,
      powerPreference: "high-performance",
    });
    this.ratio = Math.min(dpr, light ? 1.25 : 1.75);
    this.applyQuality();
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.autoClear = false;
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.shadowMap.enabled = shadows;
    this.key.castShadow = shadows;
    this.wall.visible = shadows;
    this.renderer.shadowMap.type = PCFShadowMap;
    // Тени считаются раз за кадр, а не для каждого плана.
    this.renderer.shadowMap.autoUpdate = false;

    this.scene.fog = new Fog(fogColor, 10, 27);
    this.addLight();
    this.disposables.push(this.farFocus, this.nearFocus);
  }

  /** Собирает предметы по частям: между ними — pause. */
  protected abstract build(pause: Pause): Promise<void>;
  protected abstract pose(dt: number): void;

  protected get noise() {
    if (!this.noiseTexture) throw new Error("Шум ещё не посчитан");
    return this.noiseTexture;
  }

  load(pause: Pause): Promise<unknown> {
    this.work = this.assemble(pause);
    return this.work;
  }

  // Каждый шаг короткий, между шагами — пауза: страница остаётся живой.
  private async assemble(pause: Pause) {
    // Пауза и для dev: React сразу размонтирует первый экземпляр.
    await pause();
    if (this.disposed) return;
    const [light, noise] = await Promise.all([
      loadStudioLight(),
      createBeanNoise(pause),
    ]);
    this.noiseTexture = noise;
    this.disposables.push(noise);
    if (light) {
      this.scene.environment = light;
      this.disposables.push(light);
    }
    if (this.disposed) return;
    await this.build(pause);
    this.camera.layers.enableAll();
    for (const texture of [noise, light]) {
      if (this.disposed) return;
      await pause();
      if (texture) this.renderer.initTexture(texture);
    }
    await compileScene(this.renderer, this.scene, this.camera, pause, (mesh) =>
      mesh.layers.isEnabled(MIDDLE) ? null : this.nearFocus.target,
    );
    if (this.disposed) return;
    // Первый кадр — по планам: разом он загружает в видеокарту всё сразу.
    if (this.height) {
      this.pose(0);
      for (const step of this.drawSteps()) {
        step();
        await pause();
        if (this.disposed) return;
      }
    }
    this.loaded = true;
  }

  // Видеокарта готовит буферы и шейдеры при первом показе предмета, и кадр
  // встаёт. Показываем всё заранее, по кадру за раз.
  async warmUp(moments: readonly number[], pause: Pause) {
    for (const moment of moments) {
      if (this.disposed || this.running) return;
      const { scroll } = this;
      this.scroll = moment;
      this.pose(0);
      this.draw();
      this.scroll = scroll;
      await pause();
    }
    if (!this.disposed && !this.running) this.renderOnce();
  }

  setScroll(progress: number) {
    this.scrollTarget = progress;
  }

  setPointer(x: number, y: number) {
    this.pointer.x = x;
    this.pointer.y = y;
  }

  resize(width: number, height: number) {
    if (!width || !height) return;
    this.ratio = Math.min(this.ratio, Math.sqrt(MAX_PIXELS / (width * height)));
    this.applyQuality();
    this.renderer.setSize(width, height, false);
    this.height = height;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.farFocus.resize(this.camera.aspect);
    this.nearFocus.resize(this.camera.aspect);
    if (!this.running) this.renderOnce();
  }

  renderOnce() {
    // Раньше срока рисовать нельзя: видеокарта бросит фоновую сборку шейдеров
    // и соберёт их сразу, а страница на это время замрёт.
    if (!this.loaded || this.disposed) return;
    this.update(0);
    this.draw();
  }

  start() {
    if (this.running || !this.animated || this.disposed) return;
    this.running = true;
    this.lastTime = performance.now();
    this.quality.restart();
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
    void this.work.catch(() => undefined).then(() => this.release());
  }

  private release() {
    for (const item of this.disposables) item.dispose();
    this.renderer.dispose();
    // В dev React монтирует компонент дважды — освобождаем контекст сразу.
    this.renderer.forceContextLoss();
  }

  /** Свет едет за камерой: тени хватает точности только рядом с кадром. */
  protected moveLight(y: number) {
    this.key.position.copy(KEY_POSITION).y += y;
    this.key.target.position.y = y;
  }

  private tick = (now: number) => {
    if (!this.running) return;
    this.frame = requestAnimationFrame(this.tick);
    // Телефон греется и сбавляет ход. Пока страницу не листают, хватает
    // половины кадров: предметы лишь покачиваются.
    const still = Math.abs(this.scrollTarget - this.scroll) < 0.0005;
    this.skipped = this.light && still && !this.skipped;
    if (this.skipped) return;
    // Ограничение шага: после возврата на вкладку сцена не «прыгает».
    const dt = Math.min(Math.max(0, now - this.lastTime) / 1000, 1 / 20);
    this.lastTime = now;
    if ((!this.light || !still) && this.quality.frame(dt)) {
      knownLevel = this.quality.level;
      this.applyQuality();
    }
    this.update(dt);
    this.draw();
  };

  private update(dt: number) {
    const { look, pointer } = this;
    this.flow = Math.min(1, this.flow + dt / 1.5);
    this.time += dt * this.flow;
    look.x = MathUtils.damp(look.x, pointer.x, 2.2, dt);
    look.y = MathUtils.damp(look.y, pointer.y, 2.2, dt);
    this.scroll = this.animated
      ? MathUtils.damp(this.scroll, this.scrollTarget, 10, dt)
      : this.scrollTarget;
    this.pose(dt);
  }

  private draw() {
    this.renderer.setRenderTarget(null);
    this.renderer.clear();
    for (const step of this.drawSteps()) step();
  }

  // Планы от дальнего к ближнему.
  private drawSteps() {
    const { renderer, scene, camera } = this;
    const steps = [() => this.drawMiddle()];
    if (!this.blurred) return steps;
    if (this.hasFar)
      steps.unshift(() => this.farFocus.render(renderer, scene, camera));
    steps.push(() => this.nearFocus.render(renderer, scene, camera));
    return steps;
  }

  private drawMiddle() {
    const { renderer, scene, camera } = this;
    camera.layers.set(MIDDLE);
    // Именно здесь: карта теней берёт предметы того плана, с которым её
    // считают. На размытом плане главного зерна нет — не будет и его тени.
    if (this.key.castShadow) {
      this.wall.visible = this.shadow.opacity > 0.01;
      // На самом слабом устройстве тень обновляем через кадр: она мягкая и
      // отстаёт незаметно.
      this.odd = !this.odd;
      const rest = this.quality.level === LEVELS.length - 1 && this.odd;
      renderer.shadowMap.needsUpdate =
        !rest && (this.wall.visible || this.grounded);
    }
    renderer.render(scene, camera);
  }

  // Слабая видеокарта не успевает — снижаем чёткость холста, а не плавность
  // (lib/quality).
  private applyQuality() {
    const ratio = this.ratio * LEVELS[this.quality.level];
    this.renderer.setPixelRatio(
      Math.max(Math.min(MIN_RATIO, this.ratio), ratio),
    );
  }

  // Один направленный свет, тонкий контур сзади и почти чёрная тень.
  private addLight() {
    const { shadow } = this.key;
    this.key.position.copy(KEY_POSITION);
    shadow.mapSize.setScalar(this.light ? 512 : 1024);
    shadow.radius = 4;
    shadow.bias = -0.0004;
    // Меньше — и по округлому боку зерна идёт полосатая рябь.
    shadow.normalBias = 0.07;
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

    this.scene.environmentIntensity = 0.55;

    // Стена сама не видна, видна только тень на ней — и на буквах.
    this.wall.position.z = WALL_Z;
    this.wall.receiveShadow = true;
    this.scene.add(this.wall);
    this.disposables.push(this.wall.geometry, this.shadow);
  }
}
