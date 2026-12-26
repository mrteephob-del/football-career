/**
 * Shared Offscreen Three.js 3D Trophy Thumbnail Renderer.
 * Uses ONE single WebGLRenderer + RoomEnvironment to render crisp studio-lit
 * PNG previews of .glb trophy models so dozens of trophies can sit in the
 * Glass Trophy Cabinet without hitting browser WebGL context limits.
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const thumbnailCache = new Map();
const inFlightCache = new Map();

let sharedRenderer = null;
let sharedEnvMap = null;
let sharedLoader = null;
let renderQueue = Promise.resolve();

export function getSharedGLTFLoader() {
  if (!sharedLoader) {
    sharedLoader = new GLTFLoader();
    sharedLoader.setMeshoptDecoder(MeshoptDecoder);
  }
  return sharedLoader;
}

/**
 * Normalizes a loaded GLTF scene so its bottom sits at y=0, centered on X/Z,
 * and scaled to fit a target height while enhancing metallic studio reflections.
 */
export function normalizeTrophyObject(root, targetHeight = 2.0) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.y, size.x * 0.85, size.z * 0.85, 0.001);
  const scale = targetHeight / maxDim;

  const wrapper = new THREE.Group();
  root.scale.multiplyScalar(scale);
  root.position.set(
    -center.x * scale,
    -box.min.y * scale,
    -center.z * scale
  );

  // Enhance metallic/glossy museum finish
  root.traverse((child) => {
    if (child.isMesh && child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => {
        if (m.isMeshStandardMaterial) {
          m.envMapIntensity = Math.max(m.envMapIntensity || 1.0, 1.45);
          if (m.roughness > 0.75) m.roughness = 0.45;
          m.needsUpdate = true;
        }
      });
    }
  });

  wrapper.add(root);
  return wrapper;
}

function getOffscreenRenderer() {
  if (!sharedRenderer) {
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(320, 380);
    renderer.setPixelRatio(1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const pmrem = new THREE.PMREMGenerator(renderer);
    sharedEnvMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    sharedRenderer = renderer;
  }
  return { renderer: sharedRenderer, envMap: sharedEnvMap };
}

/**
 * Renders a studio-lit 3D PNG data URL for the given .glb URL (cached).
 */
export function renderTrophyThumbnail(modelUrl) {
  if (!modelUrl) return Promise.resolve(null);
  if (thumbnailCache.has(modelUrl)) {
    return Promise.resolve(thumbnailCache.get(modelUrl));
  }
  if (inFlightCache.has(modelUrl)) {
    return inFlightCache.get(modelUrl);
  }

  const job = (renderQueue = renderQueue.then(async () => {
    try {
      const loader = getSharedGLTFLoader();
      const gltf = await loader.loadAsync(modelUrl);
      const { renderer, envMap } = getOffscreenRenderer();

      const scene = new THREE.Scene();
      scene.environment = envMap;

      // Museum overhead warm spotlight + cool side rim light
      const ambient = new THREE.AmbientLight(0xffffff, 0.45);
      scene.add(ambient);

      const keyLight = new THREE.DirectionalLight(0xfff5dc, 2.2);
      keyLight.position.set(2.5, 4.5, 3.5);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xbae6fd, 1.2);
      rimLight.position.set(-3.0, 2.5, -2.5);
      scene.add(rimLight);

      const fillLight = new THREE.PointLight(0xfbbf24, 1.0, 10);
      fillLight.position.set(0, 3.2, 2.0);
      scene.add(fillLight);

      const trophy = normalizeTrophyObject(gltf.scene, 2.05);
      trophy.rotation.y = 0.25;
      scene.add(trophy);

      const camera = new THREE.PerspectiveCamera(34, 320 / 380, 0.1, 50);
      camera.position.set(0, 1.18, 4.15);
      camera.lookAt(0, 1.0, 0);

      renderer.render(scene, camera);
      const dataUrl = renderer.domElement.toDataURL('image/png');

      // Dispose geometries & materials cleanly
      trophy.traverse((child) => {
        if (child.isMesh) {
          child.geometry?.dispose();
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach((m) => m?.dispose());
        }
      });

      thumbnailCache.set(modelUrl, dataUrl);
      inFlightCache.delete(modelUrl);
      return dataUrl;
    } catch (err) {
      console.warn('3D trophy thumbnail render failed:', modelUrl, err);
      inFlightCache.delete(modelUrl);
      return null;
    }
  }));

  inFlightCache.set(modelUrl, job);
  return job;
}
