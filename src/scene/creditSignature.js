import * as THREE from 'three';

/**
 * Builds an upgraded double-sided frosted glass & illuminated border 3D emblem
 * reading cleanly forward on both faces as it rotates in Stage 5.
 */
export function createCreditSignature() {
  const creditGroup = new THREE.Group();
  creditGroup.position.set(0, 0.88, 6.4);
  creditGroup.scale.set(0.001, 0.001, 0.001);
  creditGroup.rotation.x = 0.08;

  // High-DPI typography canvas
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Subtle dark frosted backdrop gradient inside rounded card
  const pad = 36;
  const w = canvas.width - pad * 2;
  const h = canvas.height - pad * 2;
  const r = 44;

  ctx.beginPath();
  ctx.roundRect(pad, pad, w, h, r);
  const bgGrad = ctx.createLinearGradient(0, pad, canvas.width, canvas.height - pad);
  bgGrad.addColorStop(0, 'rgba(14, 16, 22, 0.72)');
  bgGrad.addColorStop(0.5, 'rgba(22, 24, 30, 0.58)');
  bgGrad.addColorStop(1, 'rgba(12, 14, 18, 0.76)');
  ctx.fillStyle = bgGrad;
  ctx.fill();

  // Hairline metallic border
  const borderGrad = ctx.createLinearGradient(pad, pad, canvas.width - pad, canvas.height - pad);
  borderGrad.addColorStop(0, 'rgba(255, 225, 175, 0.75)');
  borderGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.25)');
  borderGrad.addColorStop(1, 'rgba(160, 195, 255, 0.65)');
  ctx.lineWidth = 4;
  ctx.strokeStyle = borderGrad;
  ctx.stroke();

  // Primary signature text
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255, 232, 185, 0.55)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 108px "Syne", "Space Grotesk", -apple-system, BlinkMacSystemFont, sans-serif';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '14px';
  ctx.fillText('made by loxiw', canvas.width / 2, canvas.height / 2 - 22);

  // Secondary micro label
  ctx.shadowBlur = 8;
  ctx.fillStyle = 'rgba(255, 218, 162, 0.88)';
  ctx.font = '500 32px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '12px';
  ctx.fillText('OPTICS · WEBGL · 2026', canvas.width / 2, canvas.height / 2 + 88);

  const textTexture = new THREE.CanvasTexture(canvas);
  textTexture.colorSpace = THREE.SRGBColorSpace;
  textTexture.minFilter = THREE.LinearFilter;
  textTexture.magFilter = THREE.LinearFilter;
  textTexture.anisotropy = 8;

  const badgeWidth = 1.75;
  const badgeHeight = 0.4375;
  const planeGeo = new THREE.PlaneGeometry(badgeWidth, badgeHeight);

  // Front & back text layers offset slightly so both sides read forward cleanly
  const textMat = new THREE.MeshBasicMaterial({
    map: textTexture,
    transparent: true,
    side: THREE.FrontSide,
    depthWrite: false
  });

  const frontMesh = new THREE.Mesh(planeGeo, textMat);
  frontMesh.position.z = 0.005;
  creditGroup.add(frontMesh);

  const backMesh = new THREE.Mesh(planeGeo, textMat);
  backMesh.position.z = -0.005;
  backMesh.rotation.y = Math.PI;
  creditGroup.add(backMesh);

  // Subtle glowing warm rim bar at top & bottom (picked up softly by UnrealBloomPass)
  const rimGeo = new THREE.BoxGeometry(badgeWidth * 0.45, 0.004, 0.008);
  const rimMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xffe1ae).multiplyScalar(1.35)
  });
  const topRim = new THREE.Mesh(rimGeo, rimMat);
  topRim.position.set(0, badgeHeight * 0.44, 0);
  creditGroup.add(topRim);

  return {
    creditGroup,
    update(elapsedTime) {
      creditGroup.rotation.y = elapsedTime * 0.65;
      creditGroup.position.y = 0.88 + Math.sin(elapsedTime * 1.45) * 0.032;
    },
    dispose() {
      planeGeo.dispose();
      rimGeo.dispose();
      textMat.dispose();
      rimMat.dispose();
      textTexture.dispose();
    }
  };
}
