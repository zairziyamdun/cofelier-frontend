import {
  type Camera,
  Mesh,
  type Scene,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from "three";

import type { Pause } from "./pace";

/**
 * Шейдеры собираются заранее и в фоне (KHR_parallel_shader_compile), по
 * предмету за раз: иначе первый кадр блокирует поток прямо во время анимаций.
 * Где расширения нет, Three.js просто дожидается сборки. У размытых планов
 * своя версия шейдеров, поэтому каждый готовим под его текстуру (targetOf).
 */
export async function compileScene(
  renderer: WebGLRenderer,
  scene: Scene,
  camera: Camera,
  pause: Pause,
  targetOf: (mesh: Mesh) => WebGLRenderTarget | null,
) {
  const meshes: Mesh[] = [];
  scene.traverse((object) => {
    if (object instanceof Mesh) meshes.push(object);
  });
  const compiled: Promise<unknown>[] = [];
  for (const mesh of meshes) {
    await pause();
    renderer.setRenderTarget(targetOf(mesh));
    compiled.push(renderer.compileAsync(mesh, camera, scene));
    renderer.setRenderTarget(null);
  }
  await Promise.all(compiled);
}
