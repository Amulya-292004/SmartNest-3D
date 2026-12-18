import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Appliance } from '../types/smartHome';

interface RoomAppliancesProps {
  appliances: Appliance[];
  selectedApplianceId: string | null;
  onSelectAppliance: (id: string) => void;
}

export const APPLIANCE_POSITIONS: Record<string, [number, number, number]> = {
  'lr-lights': [-3.0, 2.7, 2.2],
  'lr-fan': [-3.0, 2.55, 2.2],
  'lr-tv': [-0.35, 0.95, 2.15],
  'lr-ac': [-5.82, 2.25, 2.2],

  'br-lights': [-3.0, 2.7, -2.3],
  'br-fan': [-3.0, 2.55, -2.3],
  'br-ac': [-5.82, 2.25, -2.3],

  'kt-fridge': [5.28, 0.3, 0.72],
  'kt-lights': [3.0, 2.7, 2.0],
  'kt-dishwasher': [2.2, 0.3, 0.55],

  'ba-heater': [2.58, 1.82, -4.15],
  'ba-lights': [0.65, 2.15, -4.28],

  'la-washer': [5.12, 0.3, -3.72],
};

export const APPLIANCE_LABEL_ANCHORS: Record<string, [number, number, number]> = {
  'lr-lights': [-1.65, 2.95, 1.35],
  'lr-fan': [-3.0, 2.2, 2.2],
  'lr-tv': [-0.6, 1.9, 2.15],
  'lr-ac': [-5.5, 2.6, 2.2],
  'br-lights': [-1.65, 2.95, -3.15],
  'br-fan': [-3.0, 2.2, -2.3],
  'br-ac': [-5.5, 2.6, -2.3],
  'kt-fridge': [5.28, 2.45, 0.72],
  'kt-lights': [3.0, 3.0, 2.0],
  'kt-dishwasher': [2.2, 1.45, 0.55],
  'ba-heater': [2.58, 2.48, -4.15],
  'ba-lights': [0.65, 2.5, -4.28],
  'la-washer': [5.12, 1.5, -3.72],
};

function SelectionRing({ active, hovered }: { active: boolean; hovered: boolean }) {
  if (!active && !hovered) return null;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
      <ringGeometry args={[0.42, 0.52, 24]} />
      <meshBasicMaterial
        color={active ? '#22d3ee' : '#38bdf8'}
        transparent
        opacity={active ? 0.95 : 0.55}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

/**
 * Animated 5-blade Ceiling Fan (rotates smoothly proportional to speed level)
 */
function CeilingFan3D({
  app,
  selected,
  onSelect,
  showLabel,
}: {
  app: Appliance;
  selected: boolean;
  onSelect: () => void;
  showLabel: boolean;
}) {
  const bladesRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((_, delta) => {
    if (bladesRef.current && app.isOn) {
      const speed = 4 + app.level * 11;
      bladesRef.current.rotation.y += delta * speed;
    }
  });

  const pos = APPLIANCE_POSITIONS[app.id];
  return (
    <group
      position={pos}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'default';
      }}
    >
      {/* Downrod */}
      <mesh position={[0, 0.18, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 0.35, 10]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.25} metalness={0.85} />
      </mesh>
      {/* Motor Hub */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[0.18, 0.2, 0.14, 16]} />
        <meshStandardMaterial
          color={selected ? '#22d3ee' : hovered ? '#38bdf8' : '#334155'}
          roughness={0.3}
          metalness={0.75}
        />
      </mesh>
      {/* Rotating 5 Blades */}
      <group ref={bladesRef}>
        {[0, 1, 2, 3, 4].map((i) => {
          const angle = (i * Math.PI * 2) / 5;
          return (
            <mesh
              key={i}
              position={[Math.cos(angle) * 0.45, 0, Math.sin(angle) * 0.45]}
              rotation={[0, -angle, 0.08]}
              castShadow
            >
              <boxGeometry args={[0.72, 0.025, 0.14]} />
              <meshStandardMaterial
                color={app.isOn ? '#cbd5e1' : '#64748b'}
                roughness={0.45}
                metalness={0.35}
              />
            </mesh>
          );
        })}
      </group>
      {/* Status LED Ring */}
      <mesh position={[0, -0.08, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.03, 12]} />
        <meshStandardMaterial
          color={app.isOn ? '#22d3ee' : '#334155'}
          emissive={app.isOn ? '#22d3ee' : '#000000'}
          emissiveIntensity={app.isOn ? 1.2 : 0}
        />
      </mesh>
      {showLabel && <ApplianceTag app={app} selected={selected} onSelect={onSelect} offset={[0, -0.35, 0]} />}
    </group>
  );
}

/**
 * Ceiling / Vanity LED Fixture with real PointLight & Emissive Diffuser
 */
function LightFixture3D({
  app,
  selected,
  onSelect,
  showLabel,
}: {
  app: Appliance;
  selected: boolean;
  onSelect: () => void;
  showLabel: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const pos = APPLIANCE_POSITIONS[app.id];
  const isVanity = app.id === 'ba-lights';
  const isFanRoom = app.id === 'lr-lights' || app.id === 'br-lights';
  const offsetPos: [number, number, number] = isFanRoom
    ? [pos[0] + 1.35, pos[1], pos[2] - 0.85]
    : pos;

  const intensity = app.isOn ? 0.45 + app.level * 1.4 : 0;

  return (
    <group
      position={offsetPos}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'default';
      }}
    >
      {/* Trim Housing */}
      <mesh>
        {isVanity ? (
          <boxGeometry args={[0.75, 0.1, 0.14]} />
        ) : (
          <cylinderGeometry args={[0.3, 0.34, 0.08, 20]} />
        )}
        <meshStandardMaterial
          color={selected ? '#22d3ee' : hovered ? '#38bdf8' : '#334155'}
          roughness={0.35}
          metalness={0.7}
        />
      </mesh>
      {/* LED Diffuser */}
      <mesh position={[0, -0.04, isVanity ? 0.04 : 0]}>
        {isVanity ? (
          <boxGeometry args={[0.68, 0.07, 0.08]} />
        ) : (
          <cylinderGeometry args={[0.25, 0.25, 0.04, 20]} />
        )}
        <meshStandardMaterial
          color={app.isOn ? '#fef3c7' : '#475569'}
          emissive={app.isOn ? '#fde68a' : '#000000'}
          emissiveIntensity={app.isOn ? 1.2 + app.level * 1.4 : 0}
          roughness={0.2}
        />
      </mesh>
      {app.isOn && (
        <pointLight
          position={[0, -0.45, 0]}
          color="#fef08a"
          intensity={intensity}
          distance={6.5}
          decay={2}
        />
      )}
      {showLabel && <ApplianceTag app={app} selected={selected} onSelect={onSelect} offset={[0, 0.3, 0]} />}
    </group>
  );
}

/**
 * Wall-Mounted Split Air Conditioner with animated cool airflow streaks
 */
function AirConditioner3D({
  app,
  selected,
  onSelect,
  showLabel,
}: {
  app: Appliance;
  selected: boolean;
  onSelect: () => void;
  showLabel: boolean;
}) {
  const airflowRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  useFrame(({ clock }) => {
    if (airflowRef.current && app.isOn) {
      const t = clock.getElapsedTime();
      airflowRef.current.children.forEach((child, idx) => {
        const phase = ((t * (1.2 + app.level) + idx * 0.33) % 1);
        child.position.x = 0.22 + phase * 1.1;
        child.position.y = -0.14 - phase * 0.55;
        child.scale.setScalar(0.6 + Math.sin(phase * Math.PI) * 0.6);
      });
    }
  });

  const pos = APPLIANCE_POSITIONS[app.id];
  return (
    <group
      position={pos}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'default';
      }}
    >
      {/* Main Indoor Unit Chassis */}
      <mesh castShadow>
        <boxGeometry args={[0.26, 0.34, 1.15]} />
        <meshStandardMaterial
          color={selected ? '#cffafe' : hovered ? '#e0f2fe' : '#e2e8f0'}
          roughness={0.28}
          metalness={0.25}
        />
      </mesh>
      {/* Louver Vent */}
      <mesh position={[0.14, -0.11, 0]} rotation={[0, 0, app.isOn ? -0.45 : 0]}>
        <boxGeometry args={[0.04, 0.08, 0.96]} />
        <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.5} />
      </mesh>
      {/* LED Temperature Indicator */}
      <mesh position={[0.14, 0.06, 0.36]}>
        <boxGeometry args={[0.02, 0.07, 0.16]} />
        <meshStandardMaterial
          color={app.isOn ? '#38bdf8' : '#475569'}
          emissive={app.isOn ? '#0ea5e9' : '#000000'}
          emissiveIntensity={app.isOn ? 1.8 : 0}
        />
      </mesh>
      {/* Animated Cool Airflow Ribbons */}
      {app.isOn && (
        <group ref={airflowRef}>
          {[-0.32, 0, 0.32].map((zOff, idx) => (
            <mesh key={idx} position={[0.5, -0.3, zOff]}>
              <boxGeometry args={[0.35, 0.03, 0.14]} />
              <meshBasicMaterial color="#38bdf8" transparent opacity={0.55} />
            </mesh>
          ))}
        </group>
      )}
      {showLabel && <ApplianceTag app={app} selected={selected} onSelect={onSelect} offset={[0.3, 0.35, 0]} />}
    </group>
  );
}

/**
 * 55-inch 4K Smart TV on Console with illuminated animated display
 */
function SmartTV3D({
  app,
  selected,
  onSelect,
  showLabel,
}: {
  app: Appliance;
  selected: boolean;
  onSelect: () => void;
  showLabel: boolean;
}) {
  const screenMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const [hovered, setHovered] = useState(false);

  useFrame(({ clock }) => {
    if (screenMatRef.current) {
      if (app.isOn) {
        const pulse = 0.8 + Math.sin(clock.getElapsedTime() * 2.2) * 0.18;
        screenMatRef.current.emissiveIntensity = (0.7 + app.level * 0.9) * pulse;
      } else {
        screenMatRef.current.emissiveIntensity = 0;
      }
    }
  });

  const pos = APPLIANCE_POSITIONS[app.id];
  return (
    <group
      position={pos}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'default';
      }}
    >
      {/* Media Console */}
      <mesh position={[0, -0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.48, 0.44, 1.95]} />
        <meshStandardMaterial color="#1e293b" roughness={0.65} metalness={0.2} />
      </mesh>
      {/* TV Stand Pedestal */}
      <mesh position={[0, -0.15, 0]}>
        <boxGeometry args={[0.16, 0.2, 0.42]} />
        <meshStandardMaterial color="#475569" roughness={0.3} metalness={0.8} />
      </mesh>
      {/* TV Bezel */}
      <mesh position={[0, 0.35, 0]} castShadow>
        <boxGeometry args={[0.09, 0.88, 1.56]} />
        <meshStandardMaterial
          color={selected ? '#22d3ee' : hovered ? '#38bdf8' : '#0f172a'}
          roughness={0.25}
          metalness={0.75}
        />
      </mesh>
      {/* Illuminated Screen */}
      <mesh position={[-0.055, 0.35, 0]}>
        <boxGeometry args={[0.02, 0.8, 1.46]} />
        <meshStandardMaterial
          ref={screenMatRef}
          color={app.isOn ? '#0ea5e9' : '#090d16'}
          emissive={app.isOn ? '#38bdf8' : '#000000'}
          emissiveIntensity={app.isOn ? 1.2 : 0}
          roughness={0.12}
          metalness={0.35}
        />
      </mesh>
      {showLabel && <ApplianceTag app={app} selected={selected} onSelect={onSelect} offset={[-0.25, 0.95, 0]} />}
    </group>
  );
}

/**
 * Stainless Steel Double-Door Refrigerator
 */
function Refrigerator3D({
  app,
  selected,
  onSelect,
  showLabel,
}: {
  app: Appliance;
  selected: boolean;
  onSelect: () => void;
  showLabel: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const pos = APPLIANCE_POSITIONS[app.id];
  return (
    <group
      position={pos}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'default';
      }}
    >
      <SelectionRing active={selected} hovered={hovered} />
      {/* Body */}
      <mesh position={[0, 0.96, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.88, 1.92, 0.84]} />
        <meshStandardMaterial
          color={selected ? '#cbd5e1' : hovered ? '#cbd5e1' : '#94a3b8'}
          roughness={0.22}
          metalness={0.88}
        />
      </mesh>
      {/* Door Seam */}
      <mesh position={[0, 0.96, 0.43]}>
        <boxGeometry args={[0.02, 1.84, 0.02]} />
        <meshStandardMaterial color="#1e293b" roughness={0.6} />
      </mesh>
      {/* Brushed Handles */}
      <mesh position={[-0.08, 1.05, 0.45]}>
        <boxGeometry args={[0.03, 0.56, 0.04]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.18} metalness={0.95} />
      </mesh>
      <mesh position={[0.08, 1.05, 0.45]}>
        <boxGeometry args={[0.03, 0.56, 0.04]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.18} metalness={0.95} />
      </mesh>
      {/* Dispenser / Eco LED */}
      <mesh position={[-0.24, 1.18, 0.43]}>
        <boxGeometry args={[0.18, 0.28, 0.02]} />
        <meshStandardMaterial
          color={app.isOn ? '#10b981' : '#334155'}
          emissive={app.isOn ? '#10b981' : '#000000'}
          emissiveIntensity={app.isOn ? 1.1 : 0}
        />
      </mesh>
      {showLabel && <ApplianceTag app={app} selected={selected} onSelect={onSelect} offset={[0, 2.15, 0]} />}
    </group>
  );
}

/**
 * Built-in Smart Dishwasher
 */
function Dishwasher3D({
  app,
  selected,
  onSelect,
  showLabel,
}: {
  app: Appliance;
  selected: boolean;
  onSelect: () => void;
  showLabel: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const pos = APPLIANCE_POSITIONS[app.id];
  return (
    <group
      position={pos}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'default';
      }}
    >
      <SelectionRing active={selected} hovered={hovered} />
      <mesh position={[0, 0.43, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.66, 0.86, 0.72]} />
        <meshStandardMaterial
          color={selected ? '#bae6fd' : hovered ? '#cbd5e1' : '#64748b'}
          roughness={0.28}
          metalness={0.82}
        />
      </mesh>
      {/* Top Control Fascia */}
      <mesh position={[0, 0.78, 0.37]}>
        <boxGeometry args={[0.6, 0.1, 0.03]} />
        <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.4} />
      </mesh>
      {/* Cycle LED Bar */}
      <mesh position={[0, 0.78, 0.39]}>
        <boxGeometry args={[0.32, 0.03, 0.02]} />
        <meshStandardMaterial
          color={app.isOn ? '#22d3ee' : '#334155'}
          emissive={app.isOn ? '#06b6d4' : '#000000'}
          emissiveIntensity={app.isOn ? 1.8 : 0}
        />
      </mesh>
      {showLabel && <ApplianceTag app={app} selected={selected} onSelect={onSelect} offset={[0, 1.15, 0]} />}
    </group>
  );
}

/**
 * Cylindrical Wall-Mounted Electric Water Heater (Geyser) with Copper Pipes
 */
function WaterHeater3D({
  app,
  selected,
  onSelect,
  showLabel,
}: {
  app: Appliance;
  selected: boolean;
  onSelect: () => void;
  showLabel: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const pos = APPLIANCE_POSITIONS[app.id];
  return (
    <group
      position={pos}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'default';
      }}
    >
      {/* Cylindrical Insulated Tank */}
      <mesh castShadow>
        <cylinderGeometry args={[0.28, 0.28, 0.88, 20]} />
        <meshStandardMaterial
          color={selected ? '#e0f2fe' : hovered ? '#f1f5f9' : '#cbd5e1'}
          roughness={0.25}
          metalness={0.45}
        />
      </mesh>
      {/* Thermal Heating Glow Ring */}
      <mesh position={[0, -0.22, 0]}>
        <cylinderGeometry args={[0.295, 0.295, 0.09, 20]} />
        <meshStandardMaterial
          color={app.isOn ? '#f97316' : '#334155'}
          emissive={app.isOn ? '#ea580c' : '#000000'}
          emissiveIntensity={app.isOn ? 1.6 : 0}
        />
      </mesh>
      {/* Copper Hot & Cold Pipes */}
      <mesh position={[-0.1, -0.62, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.4, 10]} />
        <meshStandardMaterial color="#b45309" roughness={0.25} metalness={0.9} />
      </mesh>
      <mesh position={[0.1, -0.62, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.4, 10]} />
        <meshStandardMaterial color="#60a5fa" roughness={0.25} metalness={0.85} />
      </mesh>
      {showLabel && <ApplianceTag app={app} selected={selected} onSelect={onSelect} offset={[0, 0.65, 0]} />}
    </group>
  );
}

/**
 * Front-Load Washing Machine with rotating porthole drum
 */
function WashingMachine3D({
  app,
  selected,
  onSelect,
  showLabel,
}: {
  app: Appliance;
  selected: boolean;
  onSelect: () => void;
  showLabel: boolean;
}) {
  const drumRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((_, delta) => {
    if (drumRef.current && app.isOn) {
      drumRef.current.rotation.z -= delta * 6.5;
    }
  });

  const pos = APPLIANCE_POSITIONS[app.id];
  return (
    <group
      position={pos}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'default';
      }}
    >
      <SelectionRing active={selected} hovered={hovered} />
      {/* Chassis */}
      <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.74, 0.92, 0.72]} />
        <meshStandardMaterial
          color={selected ? '#e0f2fe' : hovered ? '#f1f5f9' : '#e2e8f0'}
          roughness={0.28}
          metalness={0.35}
        />
      </mesh>
      {/* Top Control Console */}
      <mesh position={[0, 0.84, 0.365]}>
        <boxGeometry args={[0.68, 0.12, 0.02]} />
        <meshStandardMaterial color="#0f172a" roughness={0.35} />
      </mesh>
      {/* Status LED */}
      <mesh position={[0.2, 0.84, 0.38]}>
        <boxGeometry args={[0.14, 0.04, 0.015]} />
        <meshStandardMaterial
          color={app.isOn ? '#22d3ee' : '#475569'}
          emissive={app.isOn ? '#22d3ee' : '#000000'}
          emissiveIntensity={app.isOn ? 1.8 : 0}
        />
      </mesh>
      {/* Porthole Outer Ring */}
      <mesh position={[0, 0.44, 0.36]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 0.06, 20]} />
        <meshStandardMaterial color="#334155" roughness={0.22} metalness={0.88} />
      </mesh>
      {/* Rotating Inner Drum */}
      <group ref={drumRef} position={[0, 0.44, 0.395]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.19, 0.19, 0.02, 18]} />
          <meshStandardMaterial
            color={app.isOn ? '#0284c7' : '#1e293b'}
            emissive={app.isOn ? '#0ea5e9' : '#000000'}
            emissiveIntensity={app.isOn ? 0.7 : 0}
            roughness={0.18}
            metalness={0.5}
          />
        </mesh>
        {/* Drum Paddles to make rotation unmistakably visible */}
        <mesh position={[0, 0.09, 0.015]}>
          <boxGeometry args={[0.04, 0.14, 0.02]} />
          <meshStandardMaterial color="#e0f2fe" />
        </mesh>
        <mesh position={[0, -0.09, 0.015]}>
          <boxGeometry args={[0.04, 0.14, 0.02]} />
          <meshStandardMaterial color="#e0f2fe" />
        </mesh>
      </group>
      {showLabel && <ApplianceTag app={app} selected={selected} onSelect={onSelect} offset={[0, 1.2, 0]} />}
    </group>
  );
}

function ApplianceTag(_props: {
  app: Appliance;
  selected: boolean;
  onSelect: () => void;
  offset: [number, number, number];
}) {
  return null;
}

export function RoomAppliances({
  appliances,
  selectedApplianceId,
  onSelectAppliance,
}: RoomAppliancesProps) {
  const sorted = useMemo(() => appliances, [appliances]);

  return (
    <group>
      {sorted.map((app) => {
        const selected = selectedApplianceId === app.id;
        const onSelect = () => onSelectAppliance(app.id);

        if (app.category === 'fan') {
          return (
            <CeilingFan3D
              key={app.id}
              app={app}
              selected={selected}
              onSelect={onSelect}
              showLabel={false}
            />
          );
        }
        if (app.category === 'lighting') {
          return (
            <LightFixture3D
              key={app.id}
              app={app}
              selected={selected}
              onSelect={onSelect}
              showLabel={false}
            />
          );
        }
        if (app.category === 'cooling') {
          return (
            <AirConditioner3D
              key={app.id}
              app={app}
              selected={selected}
              onSelect={onSelect}
              showLabel={false}
            />
          );
        }
        if (app.category === 'entertainment') {
          return (
            <SmartTV3D
              key={app.id}
              app={app}
              selected={selected}
              onSelect={onSelect}
              showLabel={false}
            />
          );
        }
        if (app.id === 'kt-fridge') {
          return (
            <Refrigerator3D
              key={app.id}
              app={app}
              selected={selected}
              onSelect={onSelect}
              showLabel={false}
            />
          );
        }
        if (app.id === 'kt-dishwasher') {
          return (
            <Dishwasher3D
              key={app.id}
              app={app}
              selected={selected}
              onSelect={onSelect}
              showLabel={false}
            />
          );
        }
        if (app.category === 'water-heating') {
          return (
            <WaterHeater3D
              key={app.id}
              app={app}
              selected={selected}
              onSelect={onSelect}
              showLabel={false}
            />
          );
        }
        return (
          <WashingMachine3D
            key={app.id}
            app={app}
            selected={selected}
            onSelect={onSelect}
            showLabel={false}
          />
        );
      })}
    </group>
  );
}
