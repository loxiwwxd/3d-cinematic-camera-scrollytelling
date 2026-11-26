import * as THREE from 'three';
import { getTerrainOffset } from './environment.js';

/**
 * Creates per-blade vertex-animated instanced grass and drifting golden-hour
 * pollen/dust particles anchored cleanly to the meadow terrain.
 */
export function createFoliage(scene, groundY, isMobile) {
  const natureGroup = new THREE.Group();
  scene.add(natureGroup);

  // 1. Subdivided blade geometry so blades bend organically from root to tip
  const grassBladeGeo = new THREE.ConeGeometry(0.015, 0.24, 3, 4);
  grassBladeGeo.translate(0, 0.12, 0);

  const grassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.58,
    metalness: 0.04
  });

  // Inject custom GLSL wind sway into built-in MeshStandardMaterial
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    grassMat.userData.shader = shader;

    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      /* glsl */ `
      #include <begin_vertex>
      vec4 instWorldPos = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float tipWeight = smoothstep(0.0, 0.24, position.y);
      float swayX = sin(instWorldPos.x * 2.2 + instWorldPos.z * 1.4 + uTime * 2.05) * 0.055;
      float swayZ = cos(instWorldPos.z * 1.9 - instWorldPos.x * 1.1 + uTime * 1.6) * 0.04;
      float gust = sin(instWorldPos.x * 0.65 + uTime * 0.85) * 0.025;
      transformed.x += (swayX + gust) * tipWeight * tipWeight;
      transformed.z += swayZ * tipWeight * tipWeight;
      `
    );
  };
  grassMat.customProgramCacheKey = () => 'wind-instanced-grass-v1';

  const grassCount = isMobile ? 1600 : 4200;
  const grassInstanced = new THREE.InstancedMesh(grassBladeGeo, grassMat, grassCount);
  grassInstanced.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const palette = [0x2f6b21, 0x3d8528, 0x4b9433, 0x26581c, 0x568d30];

  let placed = 0;
  let guard = 0;
  while (placed < grassCount && guard < grassCount * 4) {
    guard++;
    const x = (Math.random() - 0.5) * 7.2;
    const z = -2.4 + Math.random() * 10.2;

    // Exclude Canon camera chassis & lens barrel tunnel
    const isInsideCameraBody = Math.abs(x) < 0.72 && Math.abs(z) < 0.88;
    const isLensTunnel = Math.abs(x) < 0.3 && z > 0.45 && z < 1.85;
    if (isInsideCameraBody || isLensTunnel) continue;

    const y = groundY + getTerrainOffset(x, z);
    dummy.position.set(x, y, z);
    dummy.scale.set(
      0.75 + Math.random() * 0.45,
      0.6 + Math.random() * 0.7,
      0.75 + Math.random() * 0.45
    );
    dummy.rotation.y = Math.random() * Math.PI * 2;
    dummy.rotation.x = (Math.random() - 0.5) * 0.22;
    dummy.updateMatrix();

    grassInstanced.setMatrixAt(placed, dummy.matrix);
    color.setHex(palette[placed % palette.length]);
    color.offsetHSL((Math.random() - 0.5) * 0.03, 0, (Math.random() - 0.5) * 0.06);
    grassInstanced.setColorAt(placed, color);
    placed++;
  }

  grassInstanced.count = placed;
  grassInstanced.instanceMatrix.needsUpdate = true;
  if (grassInstanced.instanceColor) grassInstanced.instanceColor.needsUpdate = true;
  natureGroup.add(grassInstanced);

  // 2. Atmospheric Pollen & Studio Dust Motes (THREE.Points + custom shader)
  const particleCount = isMobile ? 140 : 340;
  const positions = new Float32Array(particleCount * 3);
  const scales = new Float32Array(particleCount);
  const phases = new Float32Array(particleCount);

  for (let i = 0; i < particleCount; i++) {
    const inNature = i > particleCount * 0.25;
    positions[i * 3] = (Math.random() - 0.5) * (inNature ? 6.5 : 3.2);
    positions[i * 3 + 1] = groundY + 0.1 + Math.random() * 1.9;
    positions[i * 3 + 2] = inNature ? 2.0 + Math.random() * 7.5 : -2.0 + Math.random() * 4.0;
    scales[i] = 0.5 + Math.random() * 1.4;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  particleGeo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
  particleGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const particleMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      uColorWarm: { value: new THREE.Color(0xffe4ad) },
      uColorCool: { value: new THREE.Color(0x9fc0ff) }
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPixelRatio;
      attribute float aScale;
      attribute float aPhase;
      varying float vAlpha;
      varying float vMix;

      void main() {
        vec3 pos = position;
        pos.y += sin(uTime * 0.65 + aPhase) * 0.09;
        pos.x += cos(uTime * 0.45 + aPhase * 1.3) * 0.08;
        pos.z += sin(uTime * 0.38 + aPhase * 0.7) * 0.06;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = aScale * 24.0 * uPixelRatio / max(-mvPosition.z, 0.35);

        float twinkle = 0.55 + 0.45 * sin(uTime * 1.5 + aPhase * 3.0);
        float nearFade = smoothstep(0.15, 0.6, -mvPosition.z);
        vAlpha = twinkle * nearFade * 0.72;
        vMix = smoothstep(1.5, 4.0, pos.z);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColorWarm;
      uniform vec3 uColorCool;
      varying float vAlpha;
      varying float vMix;

      void main() {
        float dist = length(gl_PointCoord - vec2(0.5));
        if (dist > 0.5) discard;
        float glow = pow(1.0 - dist * 2.0, 2.2);
        vec3 col = mix(uColorCool, uColorWarm, vMix);
        gl_FragColor = vec4(col, glow * vAlpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });

  const particles = new THREE.Points(particleGeo, particleMat);
  natureGroup.add(particles);

  return {
    natureGroup,
    update(elapsedTime) {
      if (grassMat.userData.shader) {
        grassMat.userData.shader.uniforms.uTime.value = elapsedTime;
      }
      particleMat.uniforms.uTime.value = elapsedTime;
    },
    setPixelRatio(pr) {
      particleMat.uniforms.uPixelRatio.value = pr;
    },
    dispose() {
      grassBladeGeo.dispose();
      grassMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
    }
  };
}
