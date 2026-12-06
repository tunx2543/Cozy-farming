import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {
  AccessoryStyle,
  AuraStyle,
  CharacterId,
  EyewearStyle,
  HatStyle,
  OutfitStyle,
} from '../game/types';
import type { HumanoidAnimState, HumanoidRig } from '../game3d/characterRig';
import { createGlbPlayerRig } from '../game3d/meshyCharacter';

interface CharacterPreview3DProps {
  characterId: CharacterId;
  avatarColor: string;
  hatStyle: HatStyle;
  outfitStyle: OutfitStyle;
  accessory: AccessoryStyle;
  eyewear?: EyewearStyle;
  aura?: AuraStyle;
  animState?: HumanoidAnimState;
  interactive?: boolean;
  autoRotate?: boolean;
  initialYaw?: number;
  className?: string;
}

export const CharacterPreview3D: React.FC<CharacterPreview3DProps> = ({
  characterId,
  avatarColor,
  hatStyle,
  outfitStyle,
  accessory,
  eyewear = 'none',
  aura = 'none',
  animState = 'idle',
  interactive = true,
  autoRotate = true,
  initialYaw = 0.25,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const stateRef = useRef({
    characterId,
    avatarColor,
    hatStyle,
    outfitStyle,
    accessory,
    eyewear,
    aura,
    animState,
    interactive,
    autoRotate,
  });
  stateRef.current = {
    characterId,
    avatarColor,
    hatStyle,
    outfitStyle,
    accessory,
    eyewear,
    aura,
    animState,
    interactive,
    autoRotate,
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    setWebglFailed(false);

    const createSafePreviewRenderer = (): THREE.WebGLRenderer | null => {
      const attempts: Array<() => THREE.WebGLRenderer> = [
        () => {
          const canvas = document.createElement('canvas');
          return new THREE.WebGLRenderer({
            canvas,
            alpha: true,
            antialias: true,
            powerPreference: 'default',
          });
        },
        () => {
          const canvas = document.createElement('canvas');
          return new THREE.WebGLRenderer({
            canvas,
            alpha: true,
            antialias: false,
            powerPreference: 'default',
            failIfMajorPerformanceCaveat: false,
          });
        },
      ];
      for (const attempt of attempts) {
        try {
          const instance = attempt();
          const gl = instance.getContext();
          if (gl && !gl.isContextLost()) {
            return instance;
          }
          instance.dispose();
        } catch {
          // Try next fallback
        }
      }
      return null;
    };

    const renderer = createSafePreviewRenderer();
    if (!renderer) {
      setWebglFailed(true);
      return;
    }

    const isSoftwareGl = (() => {
      try {
        const gl = renderer.getContext();
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const rendererStr = String(
          gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''
        );
        const vendorStr = String(
          gl.getParameter(ext ? ext.UNMASKED_VENDOR_WEBGL : gl.VENDOR) || ''
        );
        if (/SwiftShader|llvmpipe|softpipe|Software|Basic Render|Mesa OffScreen/i.test(`${vendorStr} ${rendererStr}`)) {
          return true;
        }
        return renderer.capabilities.maxTextures < 16 || renderer.capabilities.maxFragmentUniforms < 256;
      } catch {
        return true;
      }
    })();

    const width = Math.max(120, container.clientWidth || 220);
    const height = Math.max(140, container.clientHeight || 240);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const supportsPmremEnv =
      !isSoftwareGl &&
      renderer.capabilities.isWebGL2 &&
      (renderer.extensions.has('EXT_color_buffer_half_float') ||
        renderer.extensions.has('EXT_color_buffer_float'));
    if (supportsPmremEnv) {
      try {
        const envRoom = new RoomEnvironment();
        const pmrem = new THREE.PMREMGenerator(renderer);
        scene.environment = pmrem.fromScene(envRoom, 0.04).texture;
        envRoom.dispose();
        pmrem.dispose();
      } catch {
        scene.environment = null;
      }
    }

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 25);
    camera.position.set(0, 1.12, 3.35);
    camera.lookAt(0, 0.86, 0);

    // Cozy studio lighting
    const hemi = new THREE.HemisphereLight('#fff8eb', '#6b8e4e', 1.05);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff5df', 1.85);
    keyLight.position.set(2.4, 3.6, 3.0);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#bae6fd', 0.55);
    rimLight.position.set(-2.5, 2.2, -2.2);
    scene.add(rimLight);

    // Subtle meadow pedestal base
    const pedestalGroup = new THREE.Group();
    const grassTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.64, 0.68, 0.07, 28),
      new THREE.MeshStandardMaterial({ color: '#74b856', roughness: 0.85 })
    );
    grassTop.position.y = -0.035;
    const woodRim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7, 0.74, 0.06, 28),
      new THREE.MeshStandardMaterial({ color: '#8d5b34', roughness: 0.78 })
    );
    woodRim.position.y = -0.08;
    pedestalGroup.add(grassTop, woodRim);
    scene.add(pedestalGroup);

    let activeCharId: CharacterId = stateRef.current.characterId;
    const spawnRig = (charId: CharacterId): HumanoidRig => {
      const s = stateRef.current;
      return createGlbPlayerRig({
        profileId: charId,
        fallbackAppearance: {
          shirtColor: s.avatarColor,
          hatStyle: s.hatStyle,
          outfitStyle: s.outfitStyle,
          accessory: s.accessory,
          eyewear: s.eyewear,
          aura: s.aura,
          isFemale: charId === 'farmer_female',
        },
      });
    };

    let rig: HumanoidRig = spawnRig(activeCharId);
    let yaw = initialYaw;
    let dragging = false;
    let lastPointerX = 0;
    rig.root.rotation.y = yaw;
    scene.add(rig.root);

    const onPointerDown = (e: PointerEvent) => {
      if (!stateRef.current.interactive) return;
      dragging = true;
      lastPointerX = e.clientX;
      try {
        renderer.domElement.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastPointerX;
      lastPointerX = e.clientX;
      yaw += dx * 0.015;
    };

    const onPointerUp = (e: PointerEvent) => {
      dragging = false;
      try {
        if (renderer.domElement.hasPointerCapture(e.pointerId)) {
          renderer.domElement.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            const nw = Math.max(120, container.clientWidth || 220);
            const nh = Math.max(140, container.clientHeight || 240);
            camera.aspect = nw / nh;
            camera.updateProjectionMatrix();
            renderer.setSize(nw, nh, false);
          })
        : null;
    resizeObserver?.observe(container);

    let disposed = false;
    let contextLost = false;
    const onLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onRestored = () => {
      contextLost = false;
    };
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    const clock = new THREE.Clock();
    let frameId = 0;

    const animate = () => {
      if (disposed || contextLost) return;
      const delta = Math.min(0.05, clock.getDelta());
      const cur = stateRef.current;

      if (cur.characterId !== activeCharId) {
        scene.remove(rig.root);
        rig.dispose?.();
        activeCharId = cur.characterId;
        rig = spawnRig(activeCharId);
        rig.root.rotation.y = yaw;
        scene.add(rig.root);
      }

      rig.setAppearance({
        shirtColor: cur.avatarColor,
        hatStyle: cur.hatStyle,
        outfitStyle: cur.outfitStyle,
        accessory: cur.accessory,
        eyewear: cur.eyewear,
        aura: cur.aura,
        isFemale: activeCharId === 'farmer_female',
      });
      rig.playAnimation(cur.animState, 0.14);
      rig.update(delta);

      if (!dragging && cur.autoRotate) {
        yaw += delta * 0.45;
      }
      rig.root.rotation.y = yaw;
      pedestalGroup.rotation.y = yaw;

      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };

    frameId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      resizeObserver?.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);

      scene.remove(rig.root);
      rig.dispose?.();
      pedestalGroup.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material.dispose();
        }
      });
      if (scene.environment) {
        scene.environment.dispose();
        scene.environment = null;
      }
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [initialYaw]);

  return (
    <div
      ref={containerRef}
      className={`relative select-none overflow-hidden ${
        interactive ? 'cursor-grab active:cursor-grabbing' : ''
      } ${className}`}
      title={interactive ? 'ลากซ้าย-ขวาเพื่อหมุนดูตัวละคร 360°' : undefined}
    >
      {webglFailed && (
        <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-[#6e4c2f] bg-[#eedec0]/70">
          {characterId === 'farmer_female' ? 'ชาวไร่หญิง 3D' : 'ชาวไร่ชาย 3D'}
        </div>
      )}
    </div>
  );
};
