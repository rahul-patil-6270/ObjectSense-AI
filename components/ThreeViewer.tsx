import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Approximate3DShape, Compound3DResult } from '../types';

interface ThreeViewerProps {
  // Support both single shape (legacy) and compound parts
  shapeData?: Approximate3DShape;
  compoundData?: Compound3DResult;
}

export const ThreeViewer: React.FC<ThreeViewerProps> = ({ shapeData, compoundData }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);
  const frameIdRef = useRef<number>(0);

  useEffect(() => {
    if (!containerRef.current) return;

    // --- Init Scene ---
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color('#0f1720'); // Matches card color
    
    // Grid Helper
    const gridHelper = new THREE.GridHelper(10, 10, 0x444444, 0x222222);
    scene.add(gridHelper);

    // --- Init Camera ---
    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(3, 3, 5);
    cameraRef.current = camera;

    // --- Init Renderer ---
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // --- Controls ---
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controlsRef.current = controls;

    // --- Lighting ---
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(5, 10, 7);
    scene.add(dirLight);
    
    const pointLight = new THREE.PointLight(0xC9A43B, 1, 10); // Accent color light
    pointLight.position.set(-2, 2, -2);
    scene.add(pointLight);

    // --- Animation Loop ---
    const animate = () => {
      frameIdRef.current = requestAnimationFrame(animate);
      if (controlsRef.current) controlsRef.current.update();
      if (groupRef.current) {
        groupRef.current.rotation.y += 0.005; // Auto rotate object group
      }
      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
    };
    animate();

    // --- Cleanup ---
    return () => {
      cancelAnimationFrame(frameIdRef.current);
      if (rendererRef.current && containerRef.current) {
        containerRef.current.removeChild(rendererRef.current.domElement);
        rendererRef.current.dispose();
      }
    };
  }, []);

  // --- Handle Geometry/Material Updates ---
  useEffect(() => {
    if (!sceneRef.current) return;

    // Clean up old group
    if (groupRef.current) {
      sceneRef.current.remove(groupRef.current);
      groupRef.current.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach((m: any) => m.dispose());
          } else {
            child.material.dispose();
          }
        }
      });
    }

    const newGroup = new THREE.Group();
    groupRef.current = newGroup;

    // Determine parts to render
    let parts: Approximate3DShape[] = [];
    if (compoundData && compoundData.parts) {
      parts = compoundData.parts;
    } else if (shapeData) {
      parts = [shapeData];
    }

    parts.forEach((part) => {
      let geometry: THREE.BufferGeometry;
      const { shape, dimensions_ratio, color_hex, metalness, roughness, position_offset, rotation_euler } = part;
      const { x, y, z } = dimensions_ratio;

      // Normalize scale - assuming max dimension roughly 2 units for screen fit
      // If compound, we respect relative sizes more strictly
      const scaleFactor = compoundData ? 1.0 : (2.0 / Math.max(x, y, z)); 
      
      const sx = x * scaleFactor;
      const sy = y * scaleFactor;
      const sz = z * scaleFactor;

      switch (shape) {
          case 'Box':
              geometry = new THREE.BoxGeometry(sx, sy, sz);
              break;
          case 'Sphere':
              geometry = new THREE.SphereGeometry(sx / 2, 32, 32);
              break;
          case 'Cylinder':
              geometry = new THREE.CylinderGeometry(sx / 2, sx / 2, sy, 32);
              break;
          case 'Cone':
              geometry = new THREE.ConeGeometry(sx / 2, sy, 32);
              break;
          case 'Capsule':
              geometry = new THREE.CapsuleGeometry(sx / 2, sy - sx, 4, 16);
              break;
          default:
              geometry = new THREE.BoxGeometry(sx, sy, sz);
      }

      const material = new THREE.MeshStandardMaterial({
          color: new THREE.Color(color_hex),
          metalness: metalness || 0.1,
          roughness: roughness || 0.5,
      });

      const mesh = new THREE.Mesh(geometry, material);
      
      // Position
      if (position_offset) {
          mesh.position.set(position_offset.x, position_offset.y, position_offset.z);
      } else {
          // If simple shape, lift it up half height so it sits on grid
          mesh.position.y = sy / 2;
      }

      // Rotation
      if (rotation_euler) {
          mesh.rotation.set(
              THREE.MathUtils.degToRad(rotation_euler.x),
              THREE.MathUtils.degToRad(rotation_euler.y),
              THREE.MathUtils.degToRad(rotation_euler.z)
          );
      }

      newGroup.add(mesh);
    });

    sceneRef.current.add(newGroup);

  }, [shapeData, compoundData]);

  return (
    <div ref={containerRef} className="w-full h-full min-h-[300px] cursor-move relative">
        <div className="absolute top-4 left-4 pointer-events-none bg-black/50 p-2 rounded text-xs text-muted z-10">
            <p>Interactive 3D View</p>
            <p className="opacity-75">Left Click: Rotate</p>
            <p className="opacity-75">Right Click: Pan</p>
            <p className="opacity-75">Scroll: Zoom</p>
            {compoundData && <p className="text-accent mt-1">Compound: {compoundData.parts.length} parts</p>}
        </div>
    </div>
  );
};