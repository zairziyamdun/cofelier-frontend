// Качество 3D под устройство: во сколько раз снижать чёткость холста.
// Чистая логика без браузера — сцена сообщает время кадров, а уровень решаем
// здесь.

/** Доля обычной чёткости на каждом уровне; 0 — полная. */
export const LEVELS = [1, 0.85, 0.72, 0.6] as const;
const WORST = LEVELS.length - 1;

/** Кадров в одном замере и сколько первых после старта не считаем. */
const WINDOW = 24;
const SKIP = 10;
const LATE = 1 / 54;
/** Замеров подряд: медленных — чтобы снизить, быстрых — чтобы вернуть. */
const LATE_RUN = 2;
const FAST_RUN = 10;
/** Ниже этой доли прежнего времени кадра снижение считаем полезным. */
const GAIN = 0.9;

/**
 * Не успевает видеокарта — чёткость падает, есть запас — возвращается.
 * Если и на худшем уровне не стало быстрее, дело не в ней (режим экономии
 * держит 30 кадров): возвращаем качество и больше не трогаем.
 */
export class Quality {
  level: number;
  private frames = -SKIP;
  private spent = 0;
  private late = 0;
  private fast = 0;
  /** Лучший уровень, который ещё имеет смысл пробовать. */
  private best = 0;
  private startedAt?: { average: number; level: number };
  private settled = false;

  constructor(level = 0) {
    this.level = Math.min(Math.max(level, 0), WORST);
  }

  /** Сцена снова пошла: первые кадры медленные всегда. */
  restart() {
    this.frames = -SKIP;
    this.spent = 0;
  }

  /** Время кадра в секундах; true — уровень изменился. */
  frame(dt: number): boolean {
    this.frames += 1;
    if (this.settled || this.frames <= 0) return false;
    this.spent += dt;
    if (this.frames < WINDOW) return false;
    const average = this.spent / this.frames;
    this.frames = 0;
    this.spent = 0;
    return average < LATE ? this.onFast() : this.onLate(average);
  }

  private onFast() {
    this.late = 0;
    this.startedAt = undefined;
    this.fast += 1;
    if (this.fast < FAST_RUN || this.level <= this.best) return false;
    this.fast = 0;
    return this.go(this.level - 1);
  }

  private onLate(average: number) {
    this.fast = 0;
    this.late += 1;
    // Один медленный замер — это загрузка страницы, а не слабая видеокарта.
    if (this.late < LATE_RUN) return false;
    this.late = 0;
    this.startedAt ??= { average, level: this.level };
    if (this.level < WORST) {
      // Сюда больше не вернёмся: иначе чёткость прыгала бы туда и обратно.
      this.best = this.level + 1;
      return this.go(this.level + 1);
    }
    this.settled = true;
    const { startedAt } = this;
    return average > startedAt.average * GAIN && this.go(startedAt.level);
  }

  private go(level: number) {
    if (level === this.level) return false;
    this.level = level;
    this.restart();
    return true;
  }
}

/** С чего начать: у телефона с малой памятью и видеокарта слабая. */
export function firstLevel(light: boolean, memory?: number) {
  return light && memory !== undefined && memory <= 3 ? 1 : 0;
}
