import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

/**
 * Detects whether to load lightweight Draco+WebP mobile models or full original desktop GLBs.
 */
export function isMobileDevice() {
  const narrow = window.innerWidth < 820;
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  const lowMem = typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 4;
  return narrow || coarse || lowMem;
}

/**
 * Loads camera and flower GLB assets using LoadingManager for accurate 0-100% progress.
 * Desktop uses untouched originals (19.5 MB + 55.7 MB); mobile uses Draco+WebP compressed variants.
 */
export function loadModels({ scene, groundY, isMobile, onProgress, onError }) {
  const manager = new THREE.LoadingManager();

  manager.onProgress = (_url, itemsLoaded, itemsTotal) => {
    const pct = itemsTotal > 0 ? Math.round((itemsLoaded / itemsTotal) * 100) : 0;
    onProgress?.(pct);
  };

  // Smooth byte-level progress tracking across both downloads
  const byteTracker = {
    camera: { loaded: 0, total: isMobile ? 382648 : 19505580 },
    flower: { loaded: 0, total: isMobile ? 2055000 : 55756692 }
  };

  const emitByteProgress = () => {
    const loaded = byteTracker.camera.loaded + byteTracker.flower.loaded;
    const total = byteTracker.camera.total + byteTracker.flower.total;
    if (total > 0) {
      onProgress?.(Math.min(99, Math.round((loaded / total) * 100)));
    }
  };

  const loader = new GLTFLoader(manager);
  if (isMobile) {
    const dracoLoader = new DRACOLoader();
    loader.setDRACOLoader(dracoLoader);
  }

  const cameraUrl = isMobile ? '/models/camera-mobile.glb' : '/models/camera.glb';
  const flowerUrl = isMobile ? '/models/flower-mobile.glb' : '/models/flower.glb';

  const loadCamera = new Promise((resolve, reject) => {
    loader.load(
      cameraUrl,
      (gltf) => {
        const cameraModel = gltf.scene;
        cameraModel.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            const fixMat = (mat) => {
              if (mat.name && mat.name.toLowerCase().includes('glass')) {
                mat.transparent = true;
                mat.opacity = 0.35;
              } else {
                mat.transparent = false;
                mat.depthWrite = true;
                mat.depthTest = true;
                mat.side = THREE.FrontSide;
              }
            };
            if (Array.isArray(child.material)) child.material.forEach(fixMat);
            else if (child.material) fixMat(child.material);
          }
        });

        const box = new THREE.Box3().setFromObject(cameraModel);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());

        cameraModel.position.x -= center.x;
        cameraModel.position.y -= center.y;
        cameraModel.position.z -= center.z;

        const maxDim = Math.max(size.x, size.y, size.z);
        if (maxDim > 0) {
          cameraModel.scale.setScalar(1.4 / maxDim);
        }

        scene.add(cameraModel);
        resolve(cameraModel);
      },
      (xhr) => {
        if (xhr.lengthComputable && xhr.total > 0) {
          byteTracker.camera.total = xhr.total;
        }
        byteTracker.camera.loaded = xhr.loaded;
        emitByteProgress();
      },
      reject
    );
  });

  const flowerWrapper = new THREE.Group();
  flowerWrapper.position.set(0, groundY, 5.2);
  scene.add(flowerWrapper);

  const loadFlower = new Promise((resolve, reject) => {
    loader.load(
      flowerUrl,
      (gltf) => {
        const flowerModel = gltf.scene;
        flowerModel.traverse((child) => {
          if (child.isMesh && child.material) {
            child.castShadow = true;
            child.receiveShadow = true;
            child.material.depthWrite = true;
            child.material.side = THREE.DoubleSide;
          }
        });

        const box = new THREE.Box3().setFromObject(flowerModel);
        const center = box.getCenter(new THREE.Vector3());

        flowerModel.position.x = -center.x;
        flowerModel.position.y = -box.min.y;
        flowerModel.position.z = -center.z;

        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        if (maxDim > 0) {
          flowerWrapper.scale.setScalar(1.35 / maxDim);
        }

        flowerWrapper.add(flowerModel);
        resolve(flowerWrapper);
      },
      (xhr) => {
        if (xhr.lengthComputable && xhr.total > 0) {
          byteTracker.flower.total = xhr.total;
        }
        byteTracker.flower.loaded = xhr.loaded;
        emitByteProgress();
      },
      reject
    );
  });

  return Promise.all([loadCamera, loadFlower])
    .then(([cameraModel]) => {
      onProgress?.(100);
      return { cameraModel, flowerWrapper };
    })
    .catch((err) => {
      console.error('Model yükleme hatası:', err);
      onError?.(err);
      throw err;
    });
}
