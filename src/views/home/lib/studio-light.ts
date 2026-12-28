import {
  CubeUVReflectionMapping,
  DataTexture,
  DataUtils,
  HalfFloatType,
  LinearFilter,
  LinearSRGBColorSpace,
  RGBAFormat,
} from "three";

const URL = "/textures/studio-light.png";
// Яркость сжата корнем; предел — тот же, что в scripts/bake-studio-light.html.
const MAX = 16;

type Light = { data: Uint16Array<ArrayBuffer>; width: number; height: number };

let light: Promise<Light> | undefined;

async function read(): Promise<Light> {
  const response = await fetch(URL);
  if (!response.ok) throw new Error(`Нет текстуры света: ${response.status}`);
  const image = await createImageBitmap(await response.blob(), {
    colorSpaceConversion: "none",
  });
  const { width, height } = image;
  const canvas = document.createElement("canvas");
  Object.assign(canvas, { width, height });
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Нет 2D-холста");
  context.drawImage(image, 0, 0);
  image.close();
  // Значений яркости всего 256 — переводим их один раз, а не каждую точку.
  const table = Uint16Array.from({ length: 256 }, (_, value) =>
    DataUtils.toHalfFloat((value / 255) ** 2 * MAX),
  );
  const pixels = context.getImageData(0, 0, width, height).data;
  const one = DataUtils.toHalfFloat(1);
  const data = new Uint16Array(pixels.length);
  for (let index = 0; index < pixels.length; index += 1)
    data[index] = index % 4 === 3 ? one : table[pixels[index]];
  return { data, width, height };
}

/**
 * Отражения студии: тёмная комната с одной длинной лампой. Готовятся заранее
 * (scripts/bake-studio-light.html): расчёт в браузере останавливал страницу
 * на секунду. Не загрузились — сцена остаётся со своими источниками света.
 */
export async function loadStudioLight() {
  light ??= read();
  try {
    const { data, width, height } = await light;
    const texture = new DataTexture(
      data,
      width,
      height,
      RGBAFormat,
      HalfFloatType,
    );
    texture.mapping = CubeUVReflectionMapping;
    texture.magFilter = LinearFilter;
    texture.minFilter = LinearFilter;
    texture.colorSpace = LinearSRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  } catch {
    light = undefined;
    return undefined;
  }
}
