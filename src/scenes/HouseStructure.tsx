import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoomId } from '../types/smartHome';
import { createTileFloorTexture, createWoodFloorTexture } from './webglCapabilities';

interface HouseStructureProps {
  viewMode: 'cutaway' | 'exterior';
  onSelectRoom: (room: RoomId) => void;
  simHour: number;
  sunlightIntensity: number;
  isSoftwareGl: boolean;
  isDark?: boolean;
}

/**
 * Generates a procedural RoomEnvironment IBL map so metallic & glass materials
 * reflect crisp daylight studio highlights with zero external HDR dependencies.
 */
export function StudioEnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envScene = new RoomEnvironment();
    const envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    envScene.dispose();
    pmrem.dispose();
    return () => {
      envRT.dispose();
      scene.environment = null;
    };
  }, [gl, scene]);

  return null;
}

/**
 * Composite procedural botanical tree (birch trunk + layered sage & spring blossom crowns).
 */
function GardenTree({
  position,
  scale = 1,
  blossom = false,
}: {
  position: [number, number, number];
  scale?: number;
  blossom?: boolean;
}) {
  const crownRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (crownRef.current) {
      crownRef.current.rotation.z =
        Math.sin(clock.getElapsedTime() * 0.9 + position[0]) * 0.025;
    }
  });

  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.11, 0.16, 1.1, 8]} />
        <meshStandardMaterial color="#a68a73" roughness={0.88} metalness={0.02} />
      </mesh>
      <group ref={crownRef} position={[0, 1.4, 0]}>
        <mesh castShadow>
          <dodecahedronGeometry args={[0.72, 1]} />
          <meshStandardMaterial
            color={blossom ? '#f9a8d4' : '#86efac'}
            roughness={0.82}
            metalness={0.02}
          />
        </mesh>
        <mesh position={[0.26, 0.44, 0.14]} castShadow>
          <dodecahedronGeometry args={[0.5, 1]} />
          <meshStandardMaterial
            color={blossom ? '#fbcfe8' : '#6ee7b7'}
            roughness={0.78}
            metalness={0.02}
          />
        </mesh>
        <mesh position={[-0.24, 0.34, -0.15]} castShadow>
          <dodecahedronGeometry args={[0.45, 1]} />
          <meshStandardMaterial
            color={blossom ? '#f472b6' : '#a7f3d0'}
            roughness={0.8}
            metalness={0.02}
          />
        </mesh>
      </group>
    </group>
  );
}

export function HouseStructure({
  viewMode,
  onSelectRoom,
  simHour,
  sunlightIntensity,
  isSoftwareGl,
  isDark = false,
}: HouseStructureProps) {
  const roofRef = useRef<THREE.Group>(null);
  const frontWallRef = useRef<THREE.Group>(null);

  const woodTex = useMemo(() => createWoodFloorTexture(), []);
  const kitchenTileTex = useMemo(() => createTileFloorTexture('#edf2f7', '#d8e2ee'), []);
  const bathTileTex = useMemo(() => createTileFloorTexture('#e0f2fe', '#bae6fd'), []);

  useEffect(() => {
    return () => {
      woodTex.dispose();
      kitchenTileTex.dispose();
      bathTileTex.dispose();
    };
  }, [woodTex, kitchenTileTex, bathTileTex]);

  useFrame((_, delta) => {
    const targetRoofY = viewMode === 'exterior' ? 0 : 4.2;
    const targetWallScaleY = viewMode === 'exterior' ? 1 : 0.18;
    if (roofRef.current) {
      roofRef.current.position.y = THREE.MathUtils.damp(
        roofRef.current.position.y,
        targetRoofY,
        6,
        delta
      );
      roofRef.current.visible = roofRef.current.position.y < 3.9;
    }
    if (frontWallRef.current) {
      frontWallRef.current.scale.y = THREE.MathUtils.damp(
        frontWallRef.current.scale.y,
        targetWallScaleY,
        7,
        delta
      );
    }
  });

  const isDaytime = simHour >= 6 && simHour <= 18;
  const sunAngle = isDaytime ? ((simHour - 6) / 12) * Math.PI : Math.PI * 0.25;
  const sunX = Math.cos(sunAngle) * -14;
  const sunY = isDaytime ? 8 + Math.sin(sunAngle) * 11 : 10;
  const sunIntensity = isDaytime
    ? 1.15 + (sunlightIntensity / 100) * 0.95
    : 0.72;
  const keyLightColor = isDaytime ? '#fff8eb' : '#bfdbfe';

  return (
    <group>
      {/* Sunlit Pastel / Twilight Pastel Studio 3-Point Rig */}
      <hemisphereLight
        args={[isDark ? '#38bdf8' : '#f0f9ff', isDark ? '#1e293b' : '#cbd5e1', isDark ? 0.65 : 0.95]}
      />
      <directionalLight
        position={[sunX, sunY, 10]}
        intensity={isDark ? sunIntensity * 0.72 : sunIntensity}
        color={isDark ? '#e0e7ff' : keyLightColor}
        castShadow={!isSoftwareGl}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />
      <directionalLight
        position={[-10, 7, -10]}
        intensity={isDark ? 0.62 : 0.55}
        color={isDark ? '#a78bfa' : '#ddd6fe'}
      />

      {/* Horizon Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]} receiveShadow>
        <planeGeometry args={[64, 64]} />
        <meshStandardMaterial color={isDark ? '#0f172a' : '#e6eef7'} roughness={0.95} metalness={0.02} />
      </mesh>

      {/* Soft Sage / Twilight Lawn Plinth */}
      <mesh position={[0.4, 0.02, 0]} receiveShadow>
        <boxGeometry args={[18.8, 0.1, 13.8]} />
        <meshStandardMaterial color={isDark ? '#14332d' : '#d1fae5'} roughness={0.9} metalness={0.02} />
      </mesh>
      {/* Pastel Sandstone Garden Edging */}
      <mesh position={[0.4, 0.09, -6.9]} receiveShadow>
        <boxGeometry args={[18.8, 0.18, 0.16]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.65} metalness={0.08} />
      </mesh>
      <mesh position={[0.4, 0.09, 6.9]} receiveShadow>
        <boxGeometry args={[18.8, 0.18, 0.16]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.65} metalness={0.08} />
      </mesh>

      {/* Front Limestone Walkway */}
      <mesh position={[-1.4, 0.08, 5.6]} receiveShadow>
        <boxGeometry args={[2.3, 0.04, 2.3]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.78} metalness={0.04} />
      </mesh>

      {/* Gentle Swaying Botanical & Blossom Trees */}
      <GardenTree position={[-7.6, 0.07, -4.4]} scale={1.15} />
      <GardenTree position={[-7.9, 0.07, 2.8]} scale={0.92} blossom />
      <GardenTree position={[8.1, 0.07, -4.6]} scale={1.05} blossom />
      <GardenTree position={[-6.2, 0.07, 5.5]} scale={0.78} />

      {/* Architectural Concrete & Birch Foundation Slab */}
      <mesh position={[0, 0.14, 0]} receiveShadow castShadow>
        <boxGeometry args={[12.4, 0.24, 9.4]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.72} metalness={0.08} />
      </mesh>

      {/* Room Floors (Y = 0.28 so zero coplanar Z-fighting) */}
      {/* Living Room Honey-Oak Floor */}
      <mesh
        position={[-3, 0.28, 2.25]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelectRoom('living-room');
        }}
      >
        <boxGeometry args={[5.92, 0.04, 4.42]} />
        <meshStandardMaterial map={woodTex} color="#f5e6d3" roughness={0.68} metalness={0.04} />
      </mesh>

      {/* Bedroom Soft Periwinkle-Lilac Carpet */}
      <mesh
        position={[-3, 0.28, -2.25]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelectRoom('bedroom');
        }}
      >
        <boxGeometry args={[5.92, 0.04, 4.42]} />
        <meshStandardMaterial color="#e0e7ff" roughness={0.92} metalness={0.02} />
      </mesh>

      {/* Kitchen Porcelain Tile Floor */}
      <mesh
        position={[3, 0.28, 2.25]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelectRoom('kitchen');
        }}
      >
        <boxGeometry args={[5.92, 0.04, 4.42]} />
        <meshStandardMaterial map={kitchenTileTex} roughness={0.42} metalness={0.08} />
      </mesh>

      {/* Bathroom Pastel Sky Ceramic Floor */}
      <mesh
        position={[1.6, 0.28, -2.25]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelectRoom('bathroom');
        }}
      >
        <boxGeometry args={[3.12, 0.04, 4.42]} />
        <meshStandardMaterial map={bathTileTex} roughness={0.35} metalness={0.1} />
      </mesh>

      {/* Laundry Mint-Stone Floor */}
      <mesh
        position={[4.6, 0.28, -2.25]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelectRoom('laundry');
        }}
      >
        <boxGeometry args={[2.72, 0.04, 4.42]} />
        <meshStandardMaterial map={kitchenTileTex} color="#ecfdf5" roughness={0.5} metalness={0.06} />
      </mesh>

      {/* Exterior Structural Alabaster Plaster Walls */}
      <mesh position={[0, 1.68, -4.5]} castShadow receiveShadow>
        <boxGeometry args={[12.16, 2.8, 0.18]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.82} metalness={0.04} />
      </mesh>
      <mesh position={[-6.0, 1.68, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.18, 2.8, 9.16]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.82} metalness={0.04} />
      </mesh>
      <mesh position={[6.0, 1.68, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.18, 2.8, 9.16]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.82} metalness={0.04} />
      </mesh>

      {/* Front Cutaway Wall */}
      <group ref={frontWallRef} position={[0, 0.28, 4.5]}>
        <mesh position={[-4.2, 1.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.6, 2.8, 0.16]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.8} metalness={0.05} />
        </mesh>
        <mesh position={[-1.2, 1.5, 0]}>
          <boxGeometry args={[2.4, 1.9, 0.08]} />
          <meshStandardMaterial
            color="#7dd3fc"
            roughness={0.12}
            metalness={0.45}
            transparent
            opacity={0.35}
          />
        </mesh>
        <mesh position={[3.0, 1.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.0, 2.8, 0.16]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.8} metalness={0.05} />
        </mesh>
      </group>

      {/* Interior Pastel Partition Walls */}
      <mesh position={[0, 1.5, -2.5]} castShadow receiveShadow>
        <boxGeometry args={[0.14, 2.48, 3.9]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.85} metalness={0.03} />
      </mesh>
      <mesh position={[0, 1.5, 2.9]} castShadow receiveShadow>
        <boxGeometry args={[0.14, 2.48, 3.1]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.85} metalness={0.03} />
      </mesh>
      <mesh position={[-3.7, 1.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.5, 2.48, 0.14]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.85} metalness={0.03} />
      </mesh>
      <mesh position={[3.4, 1.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[5.1, 2.48, 0.14]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.85} metalness={0.03} />
      </mesh>
      <mesh position={[3.2, 1.5, -2.4]} castShadow receiveShadow>
        <boxGeometry args={[0.12, 2.48, 4.1]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.85} metalness={0.03} />
      </mesh>

      {/* Living Room Pastel Sage L-Sofa + Rug + Oak Coffee Table */}
      <group position={[-3.3, 0.3, 2.1]}>
        <mesh position={[0, 0.02, 0]} receiveShadow>
          <boxGeometry args={[3.2, 0.03, 2.2]} />
          <meshStandardMaterial color="#ccfbf1" roughness={0.95} />
        </mesh>
        <mesh position={[-0.95, 0.28, -0.5]} castShadow receiveShadow>
          <boxGeometry args={[2.2, 0.45, 0.9]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.88} />
        </mesh>
        <mesh position={[-0.95, 0.62, -0.88]} castShadow>
          <boxGeometry args={[2.2, 0.55, 0.22]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.88} />
        </mesh>
        <mesh position={[-1.65, 0.28, 0.3]} castShadow>
          <boxGeometry args={[0.8, 0.45, 1.1]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.88} />
        </mesh>
        {/* Pastel Peach & Lavender Accent Pillows */}
        <mesh position={[-1.4, 0.6, -0.68]} rotation={[0.2, 0.15, 0]} castShadow>
          <boxGeometry args={[0.42, 0.36, 0.14]} />
          <meshStandardMaterial color="#fda4af" roughness={0.9} />
        </mesh>
        <mesh position={[-0.45, 0.6, -0.68]} rotation={[0.18, -0.1, 0]} castShadow>
          <boxGeometry args={[0.42, 0.36, 0.14]} />
          <meshStandardMaterial color="#c4b5fd" roughness={0.9} />
        </mesh>
        <mesh position={[-0.4, 0.34, 0.55]} castShadow receiveShadow>
          <boxGeometry args={[1.15, 0.08, 0.68]} />
          <meshStandardMaterial color="#d6b48c" roughness={0.45} metalness={0.08} />
        </mesh>
        {[
          [-0.88, 0.17, 0.28],
          [0.08, 0.17, 0.28],
          [-0.88, 0.17, 0.82],
          [0.08, 0.17, 0.82],
        ].map((p, idx) => (
          <mesh key={idx} position={p as [number, number, number]}>
            <cylinderGeometry args={[0.025, 0.025, 0.34, 8]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.25} metalness={0.85} />
          </mesh>
        ))}
      </group>

      {/* Bedroom Birch Platform Bed & Lilac Duvet */}
      <group position={[-3.4, 0.3, -2.5]}>
        <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.1, 0.36, 2.35]} />
          <meshStandardMaterial color="#d6b48c" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.5, 0.08]} castShadow>
          <boxGeometry args={[1.95, 0.24, 2.15]} />
          <meshStandardMaterial color="#ffffff" roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.55, 0.38]} castShadow>
          <boxGeometry args={[1.98, 0.18, 1.45]} />
          <meshStandardMaterial color="#a5b4fc" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.78, -1.12]} castShadow>
          <boxGeometry args={[2.2, 0.95, 0.12]} />
          <meshStandardMaterial color="#c49f76" roughness={0.72} />
        </mesh>
        <mesh position={[-0.48, 0.68, -0.78]} castShadow>
          <boxGeometry args={[0.72, 0.16, 0.42]} />
          <meshStandardMaterial color="#fde68a" roughness={0.92} />
        </mesh>
        <mesh position={[0.48, 0.68, -0.78]} castShadow>
          <boxGeometry args={[0.72, 0.16, 0.42]} />
          <meshStandardMaterial color="#fbcfe8" roughness={0.92} />
        </mesh>
        <mesh position={[-1.45, 0.28, -0.82]} castShadow>
          <boxGeometry args={[0.52, 0.54, 0.48]} />
          <meshStandardMaterial color="#d6b48c" roughness={0.72} />
        </mesh>
        <mesh position={[1.45, 0.28, -0.82]} castShadow>
          <boxGeometry args={[0.52, 0.54, 0.48]} />
          <meshStandardMaterial color="#d6b48c" roughness={0.72} />
        </mesh>
      </group>

      {/* Kitchen Soft Sage Cabinetry & Marble Counters */}
      <group position={[3.2, 0.3, 1.4]}>
        <mesh position={[0.4, 0.44, -0.9]} castShadow receiveShadow>
          <boxGeometry args={[4.4, 0.88, 0.76]} />
          <meshStandardMaterial color="#99f6e4" roughness={0.55} metalness={0.12} />
        </mesh>
        <mesh position={[0.4, 0.9, -0.9]} receiveShadow>
          <boxGeometry args={[4.48, 0.06, 0.82]} />
          <meshStandardMaterial color="#ffffff" roughness={0.2} metalness={0.12} />
        </mesh>
        <mesh position={[0.4, 0.94, -0.9]}>
          <boxGeometry args={[0.72, 0.04, 0.48]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.2} metalness={0.9} />
        </mesh>
        <mesh position={[-0.2, 0.44, 1.35]} castShadow receiveShadow>
          <boxGeometry args={[2.2, 0.88, 0.92]} />
          <meshStandardMaterial color="#a7f3d0" roughness={0.55} metalness={0.12} />
        </mesh>
        <mesh position={[-0.2, 0.9, 1.35]} receiveShadow>
          <boxGeometry args={[2.3, 0.06, 1.02]} />
          <meshStandardMaterial color="#ffffff" roughness={0.18} metalness={0.12} />
        </mesh>
      </group>

      {/* Bathroom Vanity, Mirror & Frosted Shower */}
      <group position={[1.6, 0.3, -2.5]}>
        <mesh position={[-0.95, 0.42, -1.55]} castShadow>
          <boxGeometry args={[1.05, 0.84, 0.56]} />
          <meshStandardMaterial color="#bae6fd" roughness={0.58} />
        </mesh>
        <mesh position={[-0.95, 0.88, -1.55]}>
          <cylinderGeometry args={[0.24, 0.2, 0.12, 16]} />
          <meshStandardMaterial color="#ffffff" roughness={0.15} metalness={0.1} />
        </mesh>
        <mesh position={[-0.95, 1.55, -1.84]}>
          <boxGeometry args={[0.92, 0.86, 0.04]} />
          <meshStandardMaterial color="#e0f2fe" roughness={0.08} metalness={0.92} />
        </mesh>
        <mesh position={[0.7, 1.15, -0.25]}>
          <boxGeometry args={[0.06, 2.25, 1.5]} />
          <meshStandardMaterial
            color="#bae6fd"
            roughness={0.15}
            metalness={0.2}
            transparent
            opacity={0.35}
          />
        </mesh>
      </group>

      {/* Laundry Counter Shelf */}
      <group position={[4.6, 0.3, -3.7]}>
        <mesh position={[-0.55, 0.46, 0]} castShadow>
          <boxGeometry args={[1.1, 0.92, 0.72]} />
          <meshStandardMaterial color="#ddd6fe" roughness={0.58} />
        </mesh>
        <mesh position={[-0.55, 0.94, 0]}>
          <boxGeometry args={[1.15, 0.05, 0.76]} />
          <meshStandardMaterial color="#ffffff" roughness={0.3} />
        </mesh>
      </group>

      {/* Permanent Back-Wing Architectural Roof Canopy (Soft Slate-Periwinkle) */}
      <group position={[0, 3.08, -2.55]}>
        <mesh castShadow receiveShadow rotation={[0.16, 0, 0]}>
          <boxGeometry args={[12.8, 0.16, 4.4]} />
          <meshStandardMaterial color="#475569" roughness={0.58} metalness={0.28} />
        </mesh>
        <mesh position={[0, -0.04, 2.18]}>
          <boxGeometry args={[12.8, 0.06, 0.06]} />
          <meshStandardMaterial color="#2dd4bf" emissive="#14b8a6" emissiveIntensity={0.35} />
        </mesh>
      </group>

      {/* Retractable Front Roof Wing */}
      <group ref={roofRef} position={[0, 4.2, 1.95]}>
        <mesh castShadow receiveShadow rotation={[-0.14, 0, 0]}>
          <boxGeometry args={[12.8, 0.18, 5.4]} />
          <meshStandardMaterial color="#475569" roughness={0.58} metalness={0.28} />
        </mesh>
        <mesh position={[0, -0.05, 2.68]}>
          <boxGeometry args={[12.8, 0.07, 0.07]} />
          <meshStandardMaterial color="#2dd4bf" emissive="#14b8a6" emissiveIntensity={0.35} />
        </mesh>
      </group>
    </group>
  );
}
