import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ExteriorSelection, HourlyEnergyPoint, SolarBatteryConfig } from '../types/smartHome';
import { createSolarCellTexture } from './webglCapabilities';

interface ExteriorPowerAssetsProps {
  solarBattery: SolarBatteryConfig;
  currentFlow: HourlyEnergyPoint;
  selectedExteriorId: ExteriorSelection['id'] | null;
  onSelectExterior: (id: ExteriorSelection['id']) => void;
}

const _dummy = new THREE.Object3D();
const _vec = new THREE.Vector3();

interface EnergyPathSpec {
  id: string;
  curve: THREE.CatmullRomCurve3;
  color: string;
  activeKw: number;
}

/**
 * InstancedMesh energy particle stream moving smoothly along electrical conduit paths.
 * Strictly zero per-frame allocations.
 */
function EnergyParticleStream({
  curve,
  color,
  activeKw,
}: {
  curve: THREE.CatmullRomCurve3;
  color: string;
  activeKw: number;
}) {
  const count = 8;
  const instRef = useRef<THREE.InstancedMesh>(null);

  useFrame(({ clock }) => {
    const mesh = instRef.current;
    if (!mesh) return;
    if (activeKw <= 0.01) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    const speed = 0.22 + Math.min(1.1, activeKw * 0.28);
    const tBase = clock.getElapsedTime() * speed;
    for (let i = 0; i < count; i++) {
      const u = (tBase + i / count) % 1;
      curve.getPointAt(u, _vec);
      _dummy.position.copy(_vec);
      const scale = 0.08 + Math.min(0.06, activeKw * 0.02);
      _dummy.scale.setScalar(scale);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  const tubeGeo = useMemo(() => new THREE.TubeGeometry(curve, 24, 0.024, 6, false), [curve]);

  useEffect(() => {
    return () => tubeGeo.dispose();
  }, [tubeGeo]);

  return (
    <group>
      {/* Electrical Conduit Line */}
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial
          color={activeKw > 0.01 ? color : '#1e293b'}
          emissive={activeKw > 0.01 ? color : '#000000'}
          emissiveIntensity={activeKw > 0.01 ? 0.55 : 0}
          roughness={0.4}
          metalness={0.6}
        />
      </mesh>
      {/* Flowing Energy Particles */}
      <instancedMesh ref={instRef} args={[undefined, undefined, count]} frustumCulled={false}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshBasicMaterial color={color} />
      </instancedMesh>
    </group>
  );
}

export function ExteriorPowerAssets({
  solarBattery,
  currentFlow,
  selectedExteriorId,
  onSelectExterior,
}: ExteriorPowerAssetsProps) {
  const [hovered, setHovered] = useState<string | null>(null);
  const solarTex = useMemo(() => createSolarCellTexture(), []);

  useEffect(() => {
    return () => solarTex.dispose();
  }, [solarTex]);

  const solarActive = currentFlow.solarKw > 0.02;
  const batteryCharging = currentFlow.solarToBatteryKw > 0.02;
  const batteryDischarging = currentFlow.batteryToLoadKw > 0.02;
  const socSegments = Math.max(1, Math.round((solarBattery.batterySocPercent / 100) * 5));

  // Electrical flow paths (world coordinates matching Solar Roof, Wall Battery, Grid Pole, Main Inverter)
  const paths: EnergyPathSpec[] = useMemo(() => {
    return [
      {
        id: 'solar-to-inverter',
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(2.8, 3.35, -2.5),
          new THREE.Vector3(6.15, 3.1, -2.5),
          new THREE.Vector3(6.25, 2.0, -2.1),
          new THREE.Vector3(6.25, 1.55, -0.9),
        ]),
        color: '#facc15',
        activeKw: currentFlow.solarToLoadKw + currentFlow.solarToBatteryKw,
      },
      {
        id: 'solar-to-battery',
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(6.25, 1.55, -0.9),
          new THREE.Vector3(6.3, 1.55, -1.6),
          new THREE.Vector3(6.3, 1.35, -2.1),
        ]),
        color: '#f59e0b',
        activeKw: currentFlow.solarToBatteryKw,
      },
      {
        id: 'battery-to-home',
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(6.3, 1.25, -2.1),
          new THREE.Vector3(6.3, 1.25, -0.9),
          new THREE.Vector3(5.6, 1.25, -0.6),
          new THREE.Vector3(1.5, 0.45, 0.2),
        ]),
        color: '#10b981',
        activeKw: currentFlow.batteryToLoadKw,
      },
      {
        id: 'grid-to-home',
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(8.1, 3.2, 1.8),
          new THREE.Vector3(7.1, 2.4, 0.6),
          new THREE.Vector3(6.25, 1.55, -0.7),
          new THREE.Vector3(5.5, 1.55, -0.5),
        ]),
        color: '#3b82f6',
        activeKw: currentFlow.gridToLoadKw,
      },
      {
        id: 'inverter-to-living',
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(6.0, 1.5, -0.8),
          new THREE.Vector3(3.2, 0.4, 0.1),
          new THREE.Vector3(-0.2, 0.4, 0.6),
          new THREE.Vector3(-2.6, 0.4, 1.6),
        ]),
        color: '#22d3ee',
        activeKw: currentFlow.loadKw,
      },
    ];
  }, [
    currentFlow.solarToLoadKw,
    currentFlow.solarToBatteryKw,
    currentFlow.batteryToLoadKw,
    currentFlow.gridToLoadKw,
    currentFlow.loadKw,
  ]);

  return (
    <group>
      {/* 1. ROOFTOP SOLAR PV ARRAY (mounted on the permanent rear roof canopy) */}
      <group
        position={[0, 3.36, -2.6]}
        rotation={[0.22, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectExterior('ext-solar');
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered('ext-solar');
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(null);
          document.body.style.cursor = 'default';
        }}
      >
        {/* Aluminum Mounting Rails */}
        <mesh position={[0, -0.05, -0.75]}>
          <boxGeometry args={[9.4, 0.06, 0.08]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.88} />
        </mesh>
        <mesh position={[0, -0.05, 0.75]}>
          <boxGeometry args={[9.4, 0.06, 0.08]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.88} />
        </mesh>

        {/* 6 High-Efficiency Monocrystalline PV Panels */}
        {[-3.75, -2.25, -0.75, 0.75, 2.25, 3.75].map((xPos, idx) => (
          <group key={idx} position={[xPos, 0.04, 0]}>
            {/* Anodized Aluminum Frame */}
            <mesh castShadow>
              <boxGeometry args={[1.38, 0.06, 2.15]} />
              <meshStandardMaterial
                color={
                  selectedExteriorId === 'ext-solar'
                    ? '#facc15'
                    : hovered === 'ext-solar'
                      ? '#fde047'
                      : '#cbd5e1'
                }
                roughness={0.25}
                metalness={0.85}
              />
            </mesh>
            {/* Silicon PV Cells */}
            <mesh position={[0, 0.036, 0]}>
              <boxGeometry args={[1.28, 0.02, 2.04]} />
              <meshStandardMaterial
                map={solarTex}
                roughness={0.14}
                metalness={0.45}
                emissive={solarActive ? '#f59e0b' : '#000000'}
                emissiveIntensity={solarActive ? 0.14 + Math.min(0.45, currentFlow.solarKw * 0.12) : 0}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* 2. HOME BATTERY STORAGE SYSTEM (Right Exterior Wall) */}
      <group
        position={[6.22, 1.32, -2.15]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectExterior('ext-battery');
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered('ext-battery');
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(null);
          document.body.style.cursor = 'default';
        }}
      >
        {/* Main Wall-Mounted LiFePO4 Enclosure */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.32, 1.38, 0.92]} />
          <meshStandardMaterial
            color={selectedExteriorId === 'ext-battery' ? '#d1fae5' : hovered === 'ext-battery' ? '#e2e8f0' : '#cbd5e1'}
            roughness={0.28}
            metalness={0.45}
          />
        </mesh>
        {/* Dark Front Accent Bezel */}
        <mesh position={[0.165, 0, 0]}>
          <boxGeometry args={[0.02, 1.18, 0.74]} />
          <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.4} />
        </mesh>
        {/* Dynamic 5-Segment SoC LED Bar */}
        {[0, 1, 2, 3, 4].map((seg) => {
          const lit = seg < socSegments;
          const ledColor = batteryCharging
            ? '#facc15'
            : batteryDischarging
              ? '#10b981'
              : '#22d3ee';
          return (
            <mesh key={seg} position={[0.185, -0.36 + seg * 0.18, 0]}>
              <boxGeometry args={[0.02, 0.11, 0.44]} />
              <meshStandardMaterial
                color={lit ? ledColor : '#1e293b'}
                emissive={lit ? ledColor : '#000000'}
                emissiveIntensity={lit ? 1.5 : 0}
              />
            </mesh>
          );
        })}
      </group>

      {/* Main Hybrid Inverter Box on Exterior Wall */}
      <mesh position={[6.2, 1.55, -0.82]} castShadow>
        <boxGeometry args={[0.26, 0.62, 0.48]} />
        <meshStandardMaterial color="#1e293b" roughness={0.38} metalness={0.65} />
      </mesh>
      <mesh position={[6.34, 1.62, -0.82]}>
        <boxGeometry args={[0.02, 0.18, 0.24]} />
        <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={0.9} />
      </mesh>

      {/* 3. UTILITY ELECTRICITY GRID CONNECTION & FEEDER POLE */}
      <group
        position={[8.1, 0.08, 1.8]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectExterior('ext-grid');
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered('ext-grid');
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(null);
          document.body.style.cursor = 'default';
        }}
      >
        {/* Pole Base */}
        <mesh position={[0, 1.85, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.12, 3.7, 12]} />
          <meshStandardMaterial
            color={selectedExteriorId === 'ext-grid' ? '#60a5fa' : hovered === 'ext-grid' ? '#93c5fd' : '#475569'}
            roughness={0.45}
            metalness={0.72}
          />
        </mesh>
        {/* Crossarm */}
        <mesh position={[0, 3.35, 0]} castShadow>
          <boxGeometry args={[0.14, 0.12, 1.15]} />
          <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.75} />
        </mesh>
        {/* Ceramic Insulators */}
        {[-0.42, 0, 0.42].map((zOff, i) => (
          <mesh key={i} position={[0, 3.48, zOff]}>
            <cylinderGeometry args={[0.055, 0.065, 0.14, 10]} />
            <meshStandardMaterial
              color="#3b82f6"
              emissive={currentFlow.gridToLoadKw > 0.01 ? '#3b82f6' : '#000000'}
              emissiveIntensity={currentFlow.gridToLoadKw > 0.01 ? 1.1 : 0}
              roughness={0.2}
            />
          </mesh>
        ))}
        {/* Transformer Drum */}
        <mesh position={[-0.24, 2.75, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.22, 0.56, 14]} />
          <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.7} />
        </mesh>
        {/* Smart Meter Pedestal */}
        <mesh position={[-0.42, 0.72, 0.35]} castShadow>
          <boxGeometry args={[0.26, 0.42, 0.24]} />
          <meshStandardMaterial color="#1e293b" roughness={0.35} metalness={0.6} />
        </mesh>
      </group>

      {/* 4. ANIMATED 3D ENERGY FLOW PARTICLES */}
      {paths.map((p) => (
        <EnergyParticleStream
          key={p.id}
          curve={p.curve}
          color={p.color}
          activeKw={p.activeKw}
        />
      ))}
    </group>
  );
}
