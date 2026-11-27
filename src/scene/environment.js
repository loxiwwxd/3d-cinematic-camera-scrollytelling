import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Lensflare, LensflareElement } from 'three/addons/objects/Lensflare.js';

/**
 * Generates procedural soft radial & hexagonal bokeh textures on Canvas
 * so Lensflare works cleanly with zero external network assets.
 */
function createFlareTexture(size, type = 'glow') {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;

  if (type === 'glow') {
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, 'rgba(255, 252, 244, 1.0)');
    grad.addColorStop(0.18, 'rgba(255, 234, 195, 0.72)');
    grad.addColorStop(0.45, 'rgba(255, 195, 130, 0.18)');
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  } else {
    // Hexagonal aperture element
    ctx.save();
    ctx.translate(half, half);
    ctx.beginPath();
    const r = half * 0.85;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    const grad = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
    grad.addColorStop(0, 'rgba(255, 240, 210, 0.14)');
    grad.addColorStop(0.75, 'rgba(255, 220, 175, 0.28)');
    grad.addColorStop(1, 'rgba(255, 200, 150, 0.0)');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a soft mottled organic earth/moss color texture so the terrain
 * beneath the grass has natural micro-variation instead of flat plastic color.
 */
function createGroundTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0e140c';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 1 + Math.random() * 6;
    const shade = Math.random();
    ctx.fillStyle =
      shade > 0.65
        ? 'rgba(38, 62, 24, 0.18)'
        : shade > 0.3
          ? 'rgba(22, 30, 18, 0.22)'
          : 'rgba(10, 11, 13, 0.26)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Shared procedural meadow elevation function in world coordinates.
 * Keeps the camera chassis zone and orchid base flat so nothing clips.
 */
export function getTerrainOffset(worldX, worldZ) {
  const distCamera = Math.hypot(worldX, worldZ);
  const distFlower = Math.hypot(worldX, worldZ - 5.2);
  const camMask = THREE.MathUtils.smoothstep(distCamera, 1.5, 3.6);
  const flowerMask = THREE.MathUtils.smoothstep(distFlower, 0.45, 1.5);
  const mask = camMask * flowerMask;

  const hill =
    Math.sin(worldX * 0.65) * Math.cos(worldZ * 0.55) * 0.14 +
    Math.sin(worldX * 1.35 + worldZ * 1.1) * 0.04;
  return hill * mask;
}

/**
 * Builds studio PMREM environment lighting, soft directional shadows,
 * undulating terrain ground, and natural horizon lens flare.
 */
export function setupEnvironment(renderer, scene, groundY, isMobile) {
  // Enable soft shadows
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  // Studio PMREM reflection map (crucial for Canon metallic dials & lens glass)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envTex = pmrem.fromScene(roomEnv, 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.36;
  roomEnv.dispose();
  pmrem.dispose();

  // Base Hemisphere + Ambient fill
  const hemiLight = new THREE.HemisphereLight(0xb8c9e8, 0x161b12, 0.55);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.28);
  scene.add(ambientLight);

  // Main warm key light with soft PCF shadow map
  const mainSun = new THREE.DirectionalLight(0xfff4e4, 1.45);
  mainSun.position.set(4.5, 6.5, 4.5);
  mainSun.castShadow = true;
  const mapRes = isMobile ? 1024 : 2048;
  mainSun.shadow.mapSize.set(mapRes, mapRes);
  mainSun.shadow.camera.near = 0.5;
  mainSun.shadow.camera.far = 22;
  const d = 5.5;
  mainSun.shadow.camera.left = -d;
  mainSun.shadow.camera.right = d;
  mainSun.shadow.camera.top = d;
  mainSun.shadow.camera.bottom = -d;
  mainSun.shadow.bias = -0.0002;
  mainSun.shadow.normalBias = 0.02;
  mainSun.shadow.radius = 3;
  scene.add(mainSun);

  // Cool blue-violet rim light behind the Canon chassis
  const backLight = new THREE.DirectionalLight(0x6d93ff, 1.1);
  backLight.position.set(-4.5, 3.8, -5.0);
  scene.add(backLight);

  // Warm macro spot light illuminating the orchid bloom & floating emblem
  const orchidLight = new THREE.SpotLight(0xffe7c2, 16, 12, Math.PI / 4.2, 0.7, 2);
  orchidLight.position.set(1.2, 2.1, 6.5);
  orchidLight.target.position.set(0, 0.3, 5.2);
  scene.add(orchidLight.target);
  scene.add(orchidLight);

  // Undulating meadow ground plane (positioned at world Z=2.5, matching world offsets)
  const groundOffsetZ = 2.5;
  const groundGeo = new THREE.PlaneGeometry(24, 24, 64, 64);
  groundGeo.rotateX(-Math.PI / 2);

  const posAttr = groundGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const worldX = posAttr.getX(i);
    const worldZ = posAttr.getZ(i) + groundOffsetZ;
    posAttr.setY(i, getTerrainOffset(worldX, worldZ));
  }
  groundGeo.computeVertexNormals();

  const groundTex = createGroundTexture();
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    roughness: 0.94,
    metalness: 0.02
  });

  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.position.set(0, groundY, groundOffsetZ);
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  // Distant sunlight source with Lensflare aligned for Stage 4 lens emergence
  const flareLight = new THREE.PointLight(0xffe8c4, 1.5, 30, 1);
  flareLight.position.set(1.6, 1.55, 13.5);
  scene.add(flareLight);

  const glowTex = createFlareTexture(256, 'glow');
  const hexTex = createFlareTexture(128, 'hex');
  const lensflare = new Lensflare();
  lensflare.addElement(new LensflareElement(glowTex, isMobile ? 220 : 320, 0, new THREE.Color(0xfff1d6)));
  lensflare.addElement(new LensflareElement(hexTex, 65, 0.35, new THREE.Color(0xffcfa0)));
  lensflare.addElement(new LensflareElement(hexTex, 110, 0.6, new THREE.Color(0xd2e4ff)));
  lensflare.addElement(new LensflareElement(hexTex, 50, 0.85, new THREE.Color(0xffe0b2)));
  flareLight.add(lensflare);

  return {
    envTex,
    groundMesh,
    flareLight,
    lensflare,
    dispose() {
      envTex.dispose();
      groundGeo.dispose();
      groundTex.dispose();
      groundMat.dispose();
      lensflare.dispose();
    }
  };
}
