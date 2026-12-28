import {
  type Camera,
  CustomBlending,
  HalfFloatType,
  OneFactor,
  OneMinusSrcAlphaFactor,
  type Scene,
  ShaderMaterial,
  Vector2,
  type WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

const VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const BLUR = /* glsl */ `
uniform sampler2D map;
uniform vec2 step1;
varying vec2 vUv;
void main() {
  vec4 sum = texture2D(map, vUv) * 0.1964825;
  sum += (texture2D(map, vUv + step1 * 1.4117647) + texture2D(map, vUv - step1 * 1.4117647)) * 0.2969069;
  sum += (texture2D(map, vUv + step1 * 3.2941176) + texture2D(map, vUv - step1 * 3.2941176)) * 0.0944704;
  sum += (texture2D(map, vUv + step1 * 5.1764706) + texture2D(map, vUv - step1 * 5.1764706)) * 0.0103814;
  gl_FragColor = sum;
}`;

const COMPOSE = /* glsl */ `
uniform sampler2D map;
varying vec2 vUv;
void main() {
  vec4 texel = texture2D(map, vUv);
  gl_FragColor = vec4(texel.rgb / max(texel.a, 0.0001), texel.a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb *= texel.a;
}`;

/**
 * Один план сцены не в фокусе: рисуется в маленькую текстуру, размывается
 * и ложится на холст. Маленькая текстура — и мягкость, и экономия.
 */
export class FocusLayer {
  private readonly targets = [0, 1].map(
    () => new WebGLRenderTarget(1, 1, { type: HalfFloatType }),
  );
  private readonly blur = new FullScreenQuad(
    new ShaderMaterial({
      uniforms: { map: { value: null }, step1: { value: new Vector2() } },
      vertexShader: VERTEX,
      fragmentShader: BLUR,
      depthTest: false,
      depthWrite: false,
    }),
  );
  private readonly compose = new FullScreenQuad(
    new ShaderMaterial({
      uniforms: { map: { value: this.targets[0].texture } },
      vertexShader: VERTEX,
      fragmentShader: COMPOSE,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
    }),
  );

  /**
   * height — высота текстуры в пикселях: чем меньше, тем сильнее размытие;
   * steps — шаги проходов: растущий шаг даёт мягкость без полос.
   */
  constructor(
    private readonly layer: number,
    private readonly height: number,
    private readonly steps: readonly number[],
  ) {}

  /** Текстура, в которую рисуется план: под неё готовят шейдеры. */
  get target() {
    return this.targets[0];
  }

  resize(aspect: number) {
    for (const target of this.targets)
      target.setSize(
        Math.max(1, Math.round(this.height * aspect)),
        this.height,
      );
  }

  render(renderer: WebGLRenderer, scene: Scene, camera: Camera) {
    const [front, back] = this.targets;
    camera.layers.set(this.layer);
    renderer.setRenderTarget(front);
    renderer.clear();
    renderer.render(scene, camera);

    for (const step of this.steps) {
      this.pass(renderer, front, back, step / front.width, 0);
      this.pass(renderer, back, front, 0, step / front.height);
    }

    renderer.setRenderTarget(null);
    this.compose.render(renderer);
  }

  dispose() {
    for (const target of this.targets) target.dispose();
    for (const quad of [this.blur, this.compose]) {
      (quad.material as ShaderMaterial).dispose();
      quad.dispose();
    }
  }

  private pass(
    renderer: WebGLRenderer,
    from: WebGLRenderTarget,
    to: WebGLRenderTarget,
    x: number,
    y: number,
  ) {
    const { uniforms } = this.blur.material as ShaderMaterial;
    uniforms.map.value = from.texture;
    uniforms.step1.value.set(x, y);
    renderer.setRenderTarget(to);
    renderer.clear();
    this.blur.render(renderer);
  }
}
