import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export function CafeFloor3D({ tables = [], onSelectTable }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const current = mountRef.current;
    if (!current) return;

    // 1. Scene & Renderer Setup
    const width = current.clientWidth || 800;
    const height = 420;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0f19);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 14, 18);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    current.innerHTML = '';
    current.appendChild(renderer.domElement);

    // 2. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xf59e0b, 1.2);
    dirLight.position.set(10, 20, 10);
    dirLight.castShadow = true;
    scene.add(dirLight);

    // 3. Café Floor Grid
    const floorGeo = new THREE.PlaneGeometry(22, 16);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.8,
      metalness: 0.1,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(22, 22, 0x334155, 0x1f2937);
    grid.position.y = 0.01;
    scene.add(grid);

    // 4. Render Tables with color coding per status
    // FREE = Emerald (0x10b981), OCCUPIED = Amber (0xf59e0b), BILLING = Rose (0xf43f5e)
    const tableMeshes = [];
    tables.forEach((tbl) => {
      const coords = tbl.coordinates || { x: 0, y: 0, z: 0 };
      const status = (tbl.status || 'FREE').toUpperCase();
      const color =
        status === 'FREE' ? 0x10b981 : status === 'OCCUPIED' ? 0xf59e0b : 0xf43f5e;

      // Tabletop cylinder
      const tableGeo = new THREE.CylinderGeometry(0.85, 0.85, 0.15, 32);
      const tableMat = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.2 });
      const mesh = new THREE.Mesh(tableGeo, tableMat);
      mesh.position.set(coords.x, 0.75, coords.z);
      mesh.castShadow = true;
      mesh.userData = tbl;

      // Center leg
      const legGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.75, 16);
      const legMat = new THREE.MeshStandardMaterial({ color: 0x475569 });
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(0, -0.375, 0);
      mesh.add(leg);

      scene.add(mesh);
      tableMeshes.push(mesh);
    });

    // 5. Raycasting for click selection
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handlePointerDown = (event) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(tableMeshes);
      if (intersects.length > 0) {
        const clickedTable = intersects[0].object.userData;
        if (onSelectTable) onSelectTable(clickedTable);
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);

    // 6. Smooth Subtle Orbit Animation
    let reqId;
    let angle = 0;
    const animate = () => {
      reqId = requestAnimationFrame(animate);
      angle += 0.002;
      camera.position.x = Math.sin(angle) * 3;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(reqId);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.dispose();
    };
  }, [tables, onSelectTable]);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-800 glass-panel">
      <div className="absolute top-3 left-3 z-10 flex items-center gap-3 bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-700/60 text-xs">
        <span className="flex items-center gap-1.5 font-semibold text-emerald-400">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Free
        </span>
        <span className="flex items-center gap-1.5 font-semibold text-amber-400">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Occupied
        </span>
        <span className="flex items-center gap-1.5 font-semibold text-rose-400">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> Billing
        </span>
      </div>
      <div ref={mountRef} className="w-full h-[420px] cursor-pointer" />
      <div className="absolute bottom-3 right-3 text-[10px] text-slate-400 bg-slate-900/80 px-2 py-1 rounded">
        Tap table cylinder to inspect
      </div>
    </div>
  );
}
