import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RotateCw, Pause, Play, Maximize2 } from 'lucide-react';
import { getSharedGLTFLoader, normalizeTrophyObject } from '../lib/trophy3DRenderer';

/**
 * Live Interactive 360° Three.js 3D Trophy Studio Viewer.
 * Renders a real .glb trophy model with museum spotlighting, PBR reflections,
 * auto-turntable rotation, and drag-to-rotate / scroll-to-zoom OrbitControls.
 */
export default function Trophy3DViewer({
  modelUrl,
  height = 290,
  initialAutoRotate = true,
  fallback = null,
}) {
  const containerRef = useRef(null);
  const controlsRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [autoRotate, setAutoRotate] = useState(initialAutoRotate);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !modelUrl) return undefined;

    let cancelled = false;
    let animId = null;

    setLoading(true);
    setFailed(false);

    const width = container.clientWidth || 320;
    const h = container.clientHeight || height;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const scene = new THREE.Scene();
    scene.environment = envMap;

    // Museum studio lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.45));

    const keyLight = new THREE.DirectionalLight(0xfff6dd, 2.4);
    keyLight.position.set(2.8, 5.0, 3.8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.3);
    rimLight.position.set(-3.2, 2.8, -2.6);
    scene.add(rimLight);

    const topSpot = new THREE.PointLight(0xfbbf24, 1.2, 12);
    topSpot.position.set(0, 3.6, 1.5);
    scene.add(topSpot);

    // Subtle reflective glass pedestal disc under trophy
    const discGeo = new THREE.CylinderGeometry(1.15, 1.22, 0.06, 48);
    const discMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.7,
      roughness: 0.22,
    });
    const pedestal = new THREE.Mesh(discGeo, discMat);
    pedestal.position.y = -0.04;
    scene.add(pedestal);

    const ringGeo = new THREE.RingGeometry(1.14, 1.19, 48);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.008;
    scene.add(ring);

    const camera = new THREE.PerspectiveCamera(34, width / h, 0.1, 50);
    camera.position.set(0, 1.25, 4.25);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.95, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 2.1;
    controls.maxDistance = 6.5;
    controls.minPolarAngle = 0.2;
    controls.maxPolarAngle = Math.PI / 2 + 0.12;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 2.2;
    controls.update();
    controlsRef.current = controls;

    let loadedTrophy = null;

    const loader = getSharedGLTFLoader();
    loader
      .loadAsync(modelUrl)
      .then((gltf) => {
        if (cancelled) return;
        loadedTrophy = normalizeTrophyObject(gltf.scene, 2.05);
        scene.add(loadedTrophy);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.warn('Trophy3DViewer failed to load:', modelUrl, err);
        setFailed(true);
        setLoading(false);
      });

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 320;
      const nh = container.clientHeight || height;
      camera.aspect = w / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(w, nh);
    };
    window.addEventListener('resize', handleResize);

    const animate = () => {
      if (cancelled) return;
      animId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelled = true;
      window.removeEventListener('resize', handleResize);
      if (animId) cancelAnimationFrame(animId);
      controls.dispose();
      controlsRef.current = null;

      if (loadedTrophy) {
        loadedTrophy.traverse((child) => {
          if (child.isMesh) {
            child.geometry?.dispose();
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            mats.forEach((m) => m?.dispose());
          }
        });
      }
      discGeo.dispose();
      discMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      envMap.dispose();
      renderer.dispose();
    };
  }, [modelUrl, height]);

  if (failed && fallback) {
    return fallback;
  }

  return (
    <div
      className="relative w-full select-none rounded-2xl overflow-hidden"
      style={{ height: `${height}px` }}
    >
      <div
        ref={containerRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />

      {loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 pointer-events-none">
          <div className="w-8 h-8 rounded-full border-2 border-amber-400/30 border-t-amber-300 animate-spin" />
          <span className="text-[11px] font-bold text-amber-200/80">
            กำลังโหลดโมเดล 3D...
          </span>
        </div>
      )}

      {/* Bottom Interactive Controls Hint */}
      {!loading && !failed && (
        <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-between pointer-events-none">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/65 backdrop-blur-xs border border-white/10 text-[10px] font-semibold text-slate-300">
            <RotateCw className="w-3 h-3 text-amber-300" />
            ลากเพื่อหมุน 360° • ซูมได้
          </span>

          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-950/70 hover:bg-slate-900 border border-white/15 text-[10px] font-bold text-amber-200 transition-colors cursor-pointer"
              title={autoRotate ? 'หยุดหมุนอัตโนมัติ' : 'หมุนอัตโนมัติ'}
            >
              {autoRotate ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              {autoRotate ? 'หยุดหมุน' : 'หมุนโชว์'}
            </button>
            <button
              type="button"
              onClick={() => controlsRef.current?.reset()}
              className="p-1.5 rounded-full bg-slate-950/70 hover:bg-slate-900 border border-white/15 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="รีเซ็ตมุมกล้อง"
            >
              <Maximize2 className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
