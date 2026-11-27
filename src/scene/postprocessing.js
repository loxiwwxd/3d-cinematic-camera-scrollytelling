import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/**
 * Combined linear-space shader pass for Chromatic Aberration (lens refraction),
 * subtle optical Vignette, and delicate animated Film Grain.
 */
const CinematicLensShader = {
  uniforms: {
    tDiffuse: { value: null },
    uAberration: { value: 0.0005 },
    uVignette: { value: 0.42 },
    uGrain: { value: 0.022 },
    uTime: { value: 0 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uAberration;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uTime;
    varying vec2 vUv;

    float randomGrain(vec2 uv, float t) {
      return fract(sin(dot(uv + fract(t), vec2(12.9898, 78.233))) * 43758.5453123);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float dist = length(centered);
      vec2 dir = dist > 0.0001 ? centered / dist : vec2(0.0);

      // Radial Chromatic Aberration (strongest at screen edges & during lens traversal)
      float offset = uAberration * dist * 1.45;
      float r = texture2D(tDiffuse, clamp(vUv + dir * offset, 0.001, 0.999)).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, clamp(vUv - dir * offset, 0.001, 0.999)).b;
      vec3 color = vec3(r, g, b);

      // Optical Vignette
      float vig = smoothstep(0.95, 0.25, dist);
      color *= mix(1.0 - uVignette, 1.0, vig);

      // Subtle animated analog film grain
      float grain = (randomGrain(vUv, uTime) - 0.5) * uGrain;
      color = max(color + grain, 0.0);

      gl_FragColor = vec4(color, 1.0);
    }
  `
};

/**
 * Sets up linear-space EffectComposer pipeline:
 * RenderPass -> UnrealBloomPass -> BokehPass (desktop) -> CinematicLensShader -> OutputPass.
 */
export function createPostProcessing(renderer, scene, camera, isMobile) {
  const width = window.innerWidth;
  const height = window.innerHeight;

  // samples: 0 ensures Lensflare's copyFramebufferToTexture works cleanly without MSAA FBO errors;
  // anti-aliasing is handled crisply by SMAAPass before OutputPass on desktop.
  const renderTarget = new THREE.WebGLRenderTarget(width, height, {
    type: THREE.HalfFloatType
  });

  const composer = new EffectComposer(renderer, renderTarget);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(width, height);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    0.14, // strength
    0.32, // radius
    1.2   // threshold — only true HDR highlights bloom, preventing chrome washout
  );
  composer.addPass(bloomPass);

  let bokehPass = null;
  let smaaPass = null;
  if (!isMobile) {
    bokehPass = new BokehPass(scene, camera, {
      focus: 3.8,
      aperture: 0.0022,
      maxblur: 0.0
    });
    composer.addPass(bokehPass);

    // Run SMAA before film grain / chromatic aberration so edge detection sees clean scene edges
    smaaPass = new SMAAPass();
    composer.addPass(smaaPass);
  }

  const lensPass = new ShaderPass(CinematicLensShader);
  if (isMobile) {
    lensPass.uniforms.uGrain.value = 0.014;
  }
  composer.addPass(lensPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  return {
    composer,
    update({ bloomStrength, aberration, dofBlur, dofFocus, time }) {
      bloomPass.strength = bloomStrength * 0.45;
      lensPass.uniforms.uAberration.value = aberration;
      lensPass.uniforms.uTime.value = time;

      if (bokehPass) {
        bokehPass.enabled = dofBlur > 0.0002;
        bokehPass.uniforms.maxblur.value = dofBlur;
        bokehPass.uniforms.focus.value = dofFocus;
      }
    },
    resize(w, h, pr) {
      composer.setPixelRatio(pr);
      composer.setSize(w, h);
    },
    render() {
      composer.render();
    },
    dispose() {
      if (bokehPass) bokehPass.dispose();
      if (smaaPass) smaaPass.dispose();
      bloomPass.dispose();
      composer.dispose();
    }
  };
}
