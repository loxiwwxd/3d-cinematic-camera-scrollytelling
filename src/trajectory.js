import * as THREE from 'three';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const TOTAL_TIMELINE_DURATION = 17.5;
export const STAGE_PROGRESS_TARGETS = [0.0, 0.22, 0.48, 0.72, 0.94];

/**
 * Coordinates Lenis smooth scrolling, the 5-stage GSAP camera trajectory,
 * hybrid OrbitControls inspection, reactive post-processing states, and audio cues.
 */
export function initTrajectory({
  camera,
  controls,
  renderer,
  creditGroup,
  soundEngine,
  isMobile,
  onStateUpdate,
  onInspectChange
}) {
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const lenis = new Lenis({
    lerp: prefersReducedMotion ? 1 : 0.085,
    smoothWheel: !prefersReducedMotion
  });
  lenis.stop(); // Unlocked once preloader transitions out

  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);

  // Responsive initial framing so portrait mobile doesn't clip the camera sides
  const aspect = window.innerWidth / window.innerHeight;
  const initialZ = aspect < 0.7 ? 5.1 : aspect < 1.0 ? 4.4 : 3.8;
  camera.position.set(0, 0.35, initialZ);

  const pathCam = {
    x: 0,
    y: 0.35,
    z: initialZ,
    targetX: 0,
    targetY: 0.2,
    targetZ: 0
  };

  const cinematicState = {
    bloomStrength: 0.28,
    aberration: 0.0004,
    dofBlur: 0.0,
    viewfinderOpacity: 0.0,
    progress: 0.0,
    stageIndex: 0
  };

  let isInspecting = false;
  let returnTween = null;
  const transition = { value: 1 };
  const startPos = new THREE.Vector3();
  const startTarget = new THREE.Vector3();

  // Audio cue hysteresis flags
  let shutterFired = false;
  let focusFired = false;
  let prevProgress = 0;

  controls.addEventListener('start', () => {
    isInspecting = true;
    if (returnTween) returnTween.kill();
    transition.value = 0;
    onInspectChange?.(true);
  });

  function returnToRail() {
    if (!isInspecting) return;
    isInspecting = false;
    onInspectChange?.(false);

    startPos.copy(camera.position);
    startTarget.copy(controls.target);
    transition.value = 0;

    if (returnTween) returnTween.kill();
    returnTween = gsap.to(transition, {
      value: 1,
      duration: 1.0,
      ease: 'power2.out'
    });
  }

  window.addEventListener('wheel', returnToRail, { passive: true });
  window.addEventListener('scroll', returnToRail, { passive: true });

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: '#scroll-track',
      start: 'top top',
      end: 'bottom bottom',
      scrub: prefersReducedMotion ? 0.2 : 1.6,
      onUpdate: (self) => {
        returnToRail();
        const p = self.progress;
        cinematicState.progress = p;

        // Compute discrete stage index (0..4)
        let stage = 0;
        if (p >= 0.84) stage = 4;
        else if (p >= 0.63) stage = 3;
        else if (p >= 0.42) stage = 2;
        else if (p >= 0.18) stage = 1;
        cinematicState.stageIndex = stage;

        // Trigger shutter release audio crossing into viewfinder
        if (p >= 0.34 && prevProgress < 0.34 && !shutterFired) {
          shutterFired = true;
          soundEngine?.playShutter();
        } else if (p < 0.25) {
          shutterFired = false;
        }

        // Trigger delicate AF focus lock beep at macro orchid stage
        if (p >= 0.85 && prevProgress < 0.85 && !focusFired) {
          focusFired = true;
          soundEngine?.playFocusBeep();
        } else if (p < 0.78) {
          focusFired = false;
        }

        prevProgress = p;
        onStateUpdate?.(cinematicState);
      }
    }
  });

  // STAGE 1: Behind-the-body approach & alignment with viewfinder
  tl.to(pathCam, { x: 2.3, y: 0.55, z: 0.8, duration: 3, ease: 'power1.inOut' }, 0)
    .to(pathCam, { x: 0, y: 0.58, z: -1.75, duration: 3, ease: 'power1.inOut' }, 3)
    .to(pathCam, { targetX: 0, targetY: 0.58, targetZ: 0, duration: 6, ease: 'power1.inOut' }, 0)
    .to(cinematicState, { viewfinderOpacity: 1, duration: 1.6, ease: 'power2.out' }, 3.2);

  // STAGE 2: Entering the optical viewfinder prism
  tl.to(pathCam, { x: 0, y: 0.58, z: -0.05, duration: 3, ease: 'power1.in' }, 6)
    .to(pathCam, { targetX: 0, targetY: 0.58, targetZ: 1.5, duration: 3, ease: 'power1.in' }, 6)
    .to(cinematicState, { viewfinderOpacity: 0, duration: 1.1, ease: 'power2.in' }, 8.1);

  // STAGE 3: Descending into lens barrel (Y: 0.24) + glass chromatic aberration spike
  tl.to(pathCam, { targetX: 0, targetY: 0.24, targetZ: 2.0, duration: 2.2, ease: 'power2.inOut' }, 9)
    .to(pathCam, { x: 0, y: 0.24, z: 0.45, duration: 2.4, ease: 'power2.inOut' }, 9)
    .to(renderer, { toneMappingExposure: 0.28, duration: 1.5, ease: 'power1.in' }, 9.2)
    .to(cinematicState, { aberration: 0.0065, duration: 1.4, ease: 'power2.in' }, 9.4);

  // STAGE 4: Bursting out the front element into golden-hour meadow + bloom flash
  tl.to(pathCam, { targetX: 0, targetY: 0.45, targetZ: 5.2, duration: 2.5, ease: 'power2.out' }, 11.4)
    .to(pathCam, { x: 0, y: 0.24, z: 2.3, duration: 2.5, ease: 'power2.inOut' }, 11.4)
    .to(renderer, { toneMappingExposure: 1.38, duration: 1.8, ease: 'power2.out' }, 11.6)
    .to(cinematicState, { bloomStrength: 0.72, aberration: 0.0012, duration: 1.0, ease: 'power2.out' }, 11.4)
    .to(cinematicState, { bloomStrength: 0.34, aberration: 0.0005, duration: 2.0, ease: 'power1.out' }, 12.6);

  // STAGE 5: Macro focus on orchid + 3D signature emergence + shallow DOF bokeh
  tl.to(pathCam, { x: 0, y: 0.48, z: isMobile ? 4.1 : 4.3, duration: 3.5, ease: 'power1.out' }, 14)
    .to(pathCam, { targetX: 0, targetY: 0.48, targetZ: 5.2, duration: 3.5, ease: 'power1.out' }, 14)
    .to(creditGroup.scale, { x: 1, y: 1, z: 1, duration: 2.0, ease: 'back.out(1.4)' }, 14.8)
    .to(renderer, { toneMappingExposure: 1.2, duration: 2, ease: 'power1.out' }, 14.5)
    .to(cinematicState, { dofBlur: 0.0055, duration: 2.5, ease: 'power2.out' }, 14.0);

  // Pad end duration cleanly so Stage 5 sits steadily at 100%
  tl.set({}, {}, TOTAL_TIMELINE_DURATION);

  const currentPathPos = new THREE.Vector3();
  const currentPathTarget = new THREE.Vector3();

  return {
    lenis,
    cinematicState,
    startExperience() {
      lenis.start();
    },
    scrollToStage(index) {
      const targetP = STAGE_PROGRESS_TARGETS[index] ?? 0;
      const track = document.querySelector('#scroll-track');
      if (!track) return;
      const maxScroll = Math.max(0, track.scrollHeight - window.innerHeight);
      returnToRail();
      lenis.scrollTo(maxScroll * targetP, { duration: 1.8 });
    },
    scrollToTop() {
      returnToRail();
      lenis.scrollTo(0, { duration: 2.2 });
    },
    resetCamera: returnToRail,
    updateCamera() {
      currentPathPos.set(pathCam.x, pathCam.y, pathCam.z);
      currentPathTarget.set(pathCam.targetX, pathCam.targetY, pathCam.targetZ);

      if (isInspecting) {
        controls.update();
      } else if (transition.value < 1) {
        camera.position.lerpVectors(startPos, currentPathPos, transition.value);
        controls.target.lerpVectors(startTarget, currentPathTarget, transition.value);
        controls.update();
      } else {
        camera.position.copy(currentPathPos);
        controls.target.copy(currentPathTarget);
        camera.lookAt(controls.target);
        controls.update();
      }

      return camera.position.distanceTo(controls.target);
    },
    refresh() {
      ScrollTrigger.refresh();
    }
  };
}
