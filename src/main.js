import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { SoundEngine } from './audio/soundEngine.js';
import { setupEnvironment } from './scene/environment.js';
import { createFoliage } from './scene/foliage.js';
import { createCreditSignature } from './scene/creditSignature.js';
import { createPostProcessing } from './scene/postprocessing.js';
import { loadModels, isMobileDevice } from './loaders/modelLoader.js';
import { initTrajectory } from './trajectory.js';
import { createHUD } from './ui/hud.js';

// Prevent context menu when right-click panning OrbitControls
window.addEventListener('contextmenu', (e) => e.preventDefault());

if (!document.querySelector('#scroll-track')) {
  const track = document.createElement('div');
  track.id = 'scroll-track';
  document.body.appendChild(track);
}

const GROUND_Y = -0.38;
const mobile = isMobileDevice();
const soundEngine = new SoundEngine();

let trajectoryApi = null;

const hud = createHUD({
  isMobile: mobile,
  soundEngine,
  onEnter: () => trajectoryApi?.startExperience(),
  onSelectStage: (idx) => trajectoryApi?.scrollToStage(idx),
  onResetCamera: () => trajectoryApi?.resetCamera(),
  onReplay: () => trajectoryApi?.scrollToTop()
});

// Check WebGL availability cleanly before initializing renderer
function hasWebGL() {
  try {
    const testCanvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (testCanvas.getContext('webgl2') || testCanvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

if (!hasWebGL()) {
  hud.showError('webgl');
} else {
  initApp();
}

function initApp() {
  const canvas = document.querySelector('#webgl');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060709);
  scene.fog = new THREE.FogExp2(0x060709, 0.024);

  const camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.01,
    100
  );

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.enableZoom = false;
  controls.mouseButtons = {
    LEFT: THREE.MOUSE.ROTATE,
    MIDDLE: THREE.MOUSE.DOLLY,
    RIGHT: THREE.MOUSE.PAN
  };

  // Build scene systems
  const envSystem = setupEnvironment(renderer, scene, GROUND_Y, mobile);
  const foliageSystem = createFoliage(scene, GROUND_Y, mobile);
  const creditSystem = createCreditSignature();
  foliageSystem.natureGroup.add(creditSystem.creditGroup);

  const postProcessing = createPostProcessing(renderer, scene, camera, mobile);

  let flowerWrapperRef = null;

  loadModels({
    scene,
    groundY: GROUND_Y,
    isMobile: mobile,
    onProgress: (pct) => hud.setProgress(pct),
    onError: () => hud.showError('load')
  })
    .then(({ flowerWrapper }) => {
      flowerWrapperRef = flowerWrapper;
      trajectoryApi = initTrajectory({
        camera,
        controls,
        renderer,
        creditGroup: creditSystem.creditGroup,
        soundEngine,
        isMobile: mobile,
        onStateUpdate: (state) => hud.update(state),
        onInspectChange: (inspecting) => hud.setInspecting(inspecting)
      });
      trajectoryApi.startExperience();
    })
    .catch(() => {
      // Error surfaced cleanly via hud.showError('load')
    });

  // Handle window resizing cleanly
  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const pr = Math.min(window.devicePixelRatio, mobile ? 1.5 : 2);

    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    renderer.setSize(w, h);
    renderer.setPixelRatio(pr);
    postProcessing.resize(w, h, pr);
    foliageSystem.setPixelRatio(pr);
    trajectoryApi?.refresh();
  });

  // Render loop driven by THREE.Timer (r187)
  const timer = new THREE.Timer();
  timer.connect(document);

  function animate() {
    timer.update();
    const elapsedTime = timer.getElapsed();

    let dofFocus = 3.8;
    if (trajectoryApi) {
      dofFocus = trajectoryApi.updateCamera();
    } else {
      camera.lookAt(0, 0.2, 0);
    }

    if (flowerWrapperRef) {
      flowerWrapperRef.rotation.z = Math.sin(elapsedTime * 1.4) * 0.038;
      flowerWrapperRef.rotation.x = Math.cos(elapsedTime * 1.15) * 0.022;
    }

    foliageSystem.update(elapsedTime);
    creditSystem.update(elapsedTime);

    const state = trajectoryApi?.cinematicState;
    postProcessing.update({
      bloomStrength: state ? state.bloomStrength : 0.28,
      aberration: state ? state.aberration : 0.0004,
      dofBlur: state ? state.dofBlur : 0.0,
      dofFocus,
      time: elapsedTime
    });

    postProcessing.render();
  }

  renderer.setAnimationLoop(animate);

  // Clean disposal on page teardown
  window.addEventListener('beforeunload', () => {
    renderer.setAnimationLoop(null);
    envSystem.dispose();
    foliageSystem.dispose();
    creditSystem.dispose();
    postProcessing.dispose();
    renderer.dispose();
  });
}
