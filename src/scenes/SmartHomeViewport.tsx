import { Component, MutableRefObject, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { motion } from 'motion/react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  Home,
  Layers,
  Power,
  RotateCcw,
  Sparkles,
  Sun,
  Tag,
  X,
} from 'lucide-react';
import { useHomeStore } from '../state/homeStore';
import { evaluateMamdaniFuzzy } from '../algorithms/fuzzyLogic';
import {
  getApplianceDailyCost,
  getApplianceDailyKwh,
  getAppliancePowerW,
  simulateDailyEnergy,
} from '../simulation/energyModel';
import { formatHourLabel } from '../simulation/tariffModel';
import { RoomId } from '../types/smartHome';
import { HouseStructure, StudioEnvironment } from './HouseStructure';
import { APPLIANCE_LABEL_ANCHORS, RoomAppliances } from './RoomAppliances';
import { ExteriorPowerAssets } from './ExteriorPowerAssets';
import { detectSoftwareWebGL } from './webglCapabilities';

const ROOM_LABEL_ANCHORS: Array<{ id: Exclude<RoomId, 'exterior'>; pos: [number, number, number] }> = [
  { id: 'living-room', pos: [-3.0, 2.9, 2.3] },
  { id: 'bedroom', pos: [-3.0, 2.9, -2.3] },
  { id: 'kitchen', pos: [3.0, 2.9, 2.3] },
  { id: 'bathroom', pos: [1.6, 2.9, -2.3] },
  { id: 'laundry', pos: [4.6, 2.9, -2.3] },
];

const EXTERIOR_LABEL_ANCHORS: Array<{
  id: 'ext-solar' | 'ext-battery' | 'ext-grid';
  pos: [number, number, number];
}> = [
  { id: 'ext-solar', pos: [0, 4.1, -2.6] },
  { id: 'ext-battery', pos: [6.6, 2.25, -2.15] },
  { id: 'ext-grid', pos: [8.1, 4.05, 1.8] },
];

const _projVec = new THREE.Vector3();

function SceneLabelProjector({
  anchors,
  domRefs,
}: {
  anchors: Array<{ key: string; pos: [number, number, number] }>;
  domRefs: MutableRefObject<Map<string, HTMLButtonElement | null>>;
}) {
  const { camera, size } = useThree();

  useFrame(() => {
    const halfW = size.width * 0.5;
    const halfH = size.height * 0.5;
    for (let i = 0; i < anchors.length; i++) {
      const item = anchors[i];
      const el = domRefs.current.get(item.key);
      if (!el) continue;
      _projVec.set(item.pos[0], item.pos[1], item.pos[2]).project(camera);
      const visible =
        _projVec.z >= -1 &&
        _projVec.z <= 1 &&
        _projVec.x >= -1.04 &&
        _projVec.x <= 1.04 &&
        _projVec.y >= -1.04 &&
        _projVec.y <= 1.04;
      if (!visible) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
      } else {
        const x = (_projVec.x * halfW + halfW).toFixed(1);
        const y = (-_projVec.y * halfH + halfH).toFixed(1);
        el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
      }
    }
  });

  return null;
}

function SceneBackdropSync({ isDark }: { isDark: boolean }) {
  const { scene } = useThree();
  useEffect(() => {
    const hex = isDark ? '#0F172A' : '#E6EEF7';
    scene.background = new THREE.Color(hex);
    scene.fog = new THREE.FogExp2(hex, isDark ? 0.017 : 0.015);
  }, [isDark, scene]);
  return null;
}

const CAMERA_PRESETS: Record<
  RoomId | 'overview',
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: { pos: [11.5, 10.2, 12.2], target: [0.3, 1.0, 0] },
  'living-room': { pos: [-3.2, 6.2, 7.6], target: [-3.0, 0.9, 2.0] },
  bedroom: { pos: [-7.5, 6.5, -6.2], target: [-3.1, 0.9, -2.3] },
  kitchen: { pos: [5.2, 6.2, 7.4], target: [3.1, 0.9, 1.8] },
  bathroom: { pos: [1.6, 6.6, -6.6], target: [1.6, 1.0, -2.5] },
  laundry: { pos: [8.4, 5.8, -5.2], target: [4.6, 0.9, -3.2] },
  exterior: { pos: [12.8, 7.2, 5.4], target: [4.6, 1.8, -0.6] },
};

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

function CameraRig({
  focusedRoom,
  resetCounter,
  isSoftwareGl,
}: {
  focusedRoom: RoomId | 'overview';
  resetCounter: number;
  isSoftwareGl: boolean;
}) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const animatingRef = useRef(true);

  useEffect(() => {
    animatingRef.current = true;
  }, [focusedRoom, resetCounter]);

  useFrame((_, delta) => {
    if (!animatingRef.current || !controlsRef.current) return;
    const preset = CAMERA_PRESETS[focusedRoom] ?? CAMERA_PRESETS.overview;
    _targetPos.set(...preset.pos);
    _targetLook.set(...preset.target);

    camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 5.2, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 5.2, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 5.2, delta);

    controlsRef.current.target.x = THREE.MathUtils.damp(
      controlsRef.current.target.x,
      _targetLook.x,
      5.2,
      delta
    );
    controlsRef.current.target.y = THREE.MathUtils.damp(
      controlsRef.current.target.y,
      _targetLook.y,
      5.2,
      delta
    );
    controlsRef.current.target.z = THREE.MathUtils.damp(
      controlsRef.current.target.z,
      _targetLook.z,
      5.2,
      delta
    );
    controlsRef.current.update();

    if (
      camera.position.distanceTo(_targetPos) < 0.08 &&
      controlsRef.current.target.distanceTo(_targetLook) < 0.06
    ) {
      animatingRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping={!isSoftwareGl}
      dampingFactor={0.07}
      maxPolarAngle={Math.PI / 2.08}
      minDistance={5}
      maxDistance={28}
      onStart={() => {
        animatingRef.current = false;
      }}
    />
  );
}

class CanvasErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#EAF1F9] p-8 text-center">
          <Home className="h-10 w-10 text-teal-600 mb-3" />
          <h3 className="text-lg font-semibold text-slate-900">
            3D WebGL Viewport Unavailable
          </h3>
          <p className="mt-2 max-w-md text-sm text-slate-600">
            Your browser graphics context could not be initialized. All SmartNest simulation,
            Appliance Control, Fuzzy Logic, and Genetic Algorithm modules remain fully functional.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

interface SmartHomeViewportProps {
  compact?: boolean;
}

export function SmartHomeViewport({ compact = false }: SmartHomeViewportProps) {
  const {
    appliances,
    rooms,
    tariff,
    solarBattery,
    simHour,
    fuzzyInputs,
    theme,
    viewMode,
    focusedRoom,
    selectedApplianceId,
    selectedExteriorId,
    showRoomLabels,
    showApplianceLabels,
    cameraResetCounter,
    setViewMode,
    setFocusedRoom,
    selectAppliance,
    selectExterior,
    toggleRoomLabels,
    toggleApplianceLabels,
    triggerCameraReset,
    toggleAppliance,
    updateAppliance,
    setSimHour,
    updateSolarBattery,
  } = useHomeStore();

  const isDark = theme === 'dark';

  const [dockOpen, setDockOpen] = useState(true);
  const [contextLost, setContextLost] = useState(false);
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const labelDomRefs = useRef<Map<string, HTMLButtonElement | null>>(new Map());

  const activeAnchors = useMemo(() => {
    const list: Array<{ key: string; pos: [number, number, number] }> = [];
    if (showRoomLabels) {
      ROOM_LABEL_ANCHORS.forEach((r) => list.push({ key: `room:${r.id}`, pos: r.pos }));
      EXTERIOR_LABEL_ANCHORS.forEach((e) => list.push({ key: `ext:${e.id}`, pos: e.pos }));
    }
    if (showApplianceLabels) {
      appliances.forEach((app) => {
        const pos = APPLIANCE_LABEL_ANCHORS[app.id];
        if (pos) list.push({ key: `app:${app.id}`, pos });
      });
    }
    return list;
  }, [showRoomLabels, showApplianceLabels, appliances]);

  const setLabelRef = (key: string) => (el: HTMLButtonElement | null) => {
    if (el) labelDomRefs.current.set(key, el);
    else labelDomRefs.current.delete(key);
  };

  const summary = useMemo(
    () => simulateDailyEnergy(appliances, tariff, solarBattery, simHour),
    [appliances, tariff, solarBattery, simHour]
  );

  const fuzzyResult = useMemo(
    () => evaluateMamdaniFuzzy(fuzzyInputs, appliances, rooms),
    [fuzzyInputs, appliances, rooms]
  );

  const selectedAppliance = useMemo(
    () => appliances.find((a) => a.id === selectedApplianceId) ?? null,
    [appliances, selectedApplianceId]
  );

  const selectedRec = useMemo(
    () =>
      selectedAppliance
        ? fuzzyResult.recommendations.find((r) => r.applianceId === selectedAppliance.id) ?? null
        : null,
    [fuzzyResult, selectedAppliance]
  );

  const roomButtons: Array<{ id: RoomId | 'overview'; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'living-room', label: 'Living' },
    { id: 'bedroom', label: 'Bedroom' },
    { id: 'kitchen', label: 'Kitchen' },
    { id: 'bathroom', label: 'Bath' },
    { id: 'laundry', label: 'Laundry' },
    { id: 'exterior', label: 'Exterior' },
  ];

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-indigo-200/70 dark:border-slate-700/80 bg-[#E6EEF7] dark:bg-[#0F172A] shadow-lg shadow-slate-300/40 dark:shadow-slate-950/60 ${
        compact ? 'h-[440px] lg:h-[520px]' : 'h-[calc(100vh-132px)] min-h-[560px]'
      }`}
    >
      {/* WebGL Canvas Container */}
      <div className="absolute inset-0">
        {contextLost ? (
          <div className="flex h-full items-center justify-center bg-[#E6EEF7] dark:bg-[#0F172A] text-sm text-slate-700 dark:text-slate-300">
            WebGL context paused — waiting for restore…
          </div>
        ) : (
          <CanvasErrorBoundary>
            <Canvas
              shadows={!isSoftwareGl}
              dpr={isSoftwareGl ? 1 : [1, 2]}
              camera={{ position: [11.5, 10.2, 12.2], fov: 40, near: 0.2, far: 140 }}
              gl={{
                antialias: !isSoftwareGl,
                powerPreference: 'high-performance',
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.05,
              }}
              onCreated={({ gl, scene }) => {
                const hex = isDark ? '#0F172A' : '#E6EEF7';
                scene.background = new THREE.Color(hex);
                scene.fog = new THREE.FogExp2(hex, 0.015);
                gl.domElement.addEventListener('webglcontextlost', (e) => {
                  e.preventDefault();
                  setContextLost(true);
                });
                gl.domElement.addEventListener('webglcontextrestored', () => {
                  setContextLost(false);
                });
              }}
              onPointerMissed={() => {
                selectAppliance(null);
                selectExterior(null);
              }}
            >
              <SceneBackdropSync isDark={isDark} />
              <StudioEnvironment />
              <CameraRig
                focusedRoom={focusedRoom}
                resetCounter={cameraResetCounter}
                isSoftwareGl={isSoftwareGl}
              />
              <SceneLabelProjector anchors={activeAnchors} domRefs={labelDomRefs} />
              <HouseStructure
                viewMode={viewMode}
                onSelectRoom={(r) => setFocusedRoom(r)}
                simHour={simHour}
                sunlightIntensity={solarBattery.sunlightIntensity}
                isSoftwareGl={isSoftwareGl}
                isDark={isDark}
              />
              <RoomAppliances
                appliances={appliances}
                selectedApplianceId={selectedApplianceId}
                onSelectAppliance={(id) => selectAppliance(id)}
              />
              <ExteriorPowerAssets
                solarBattery={solarBattery}
                currentFlow={summary.currentHourFlow}
                selectedExteriorId={selectedExteriorId}
                onSelectExterior={(id) => selectExterior(id)}
              />
            </Canvas>
          </CanvasErrorBoundary>
        )}
      </div>

      {/* Sibling Projected 3D Labels Overlay (Zero nested React roots / portals) */}
      <div className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
        {showRoomLabels &&
          ROOM_LABEL_ANCHORS.map(({ id }) => {
            const room = rooms.find((r) => r.id === id);
            const isFocused = focusedRoom === id;
            return (
              <button
                key={`room:${id}`}
                ref={setLabelRef(`room:${id}`)}
                type="button"
                onClick={() => setFocusedRoom(id)}
                style={{ opacity: 0, willChange: 'transform' }}
                  className={`absolute top-0 left-0 px-2.5 py-1 rounded-lg border text-[11px] font-semibold whitespace-nowrap shadow-sm transition-colors cursor-pointer ${
                  isFocused
                    ? 'bg-teal-600 dark:bg-teal-500 text-white dark:text-slate-950 border-teal-500'
                    : 'bg-white/94 dark:bg-slate-900/92 text-slate-800 dark:text-slate-100 border-slate-300/80 dark:border-slate-700 hover:border-teal-500'
                }`}
              >
                <span>{room?.name ?? id}</span>
                {room && (
                  <span className="ml-1.5 font-mono opacity-80">
                    {room.temperatureC}°C · {room.occupancy}p
                  </span>
                )}
              </button>
            );
          })}

        {showRoomLabels && (
          <>
            <button
              ref={setLabelRef('ext:ext-solar')}
              type="button"
              onClick={() => selectExterior('ext-solar')}
              style={{ opacity: 0, willChange: 'transform' }}
              className="absolute top-0 left-0 px-2.5 py-1 rounded-lg border bg-amber-50/95 dark:bg-amber-950/92 border-amber-300 dark:border-amber-500/50 text-amber-900 dark:text-amber-200 text-[11px] font-semibold whitespace-nowrap shadow-sm cursor-pointer"
            >
              Solar PV · {summary.currentHourFlow.solarKw.toFixed(2)} kW
            </button>
            <button
              ref={setLabelRef('ext:ext-battery')}
              type="button"
              onClick={() => selectExterior('ext-battery')}
              style={{ opacity: 0, willChange: 'transform' }}
              className="absolute top-0 left-0 px-2.5 py-1 rounded-lg border bg-emerald-50/95 dark:bg-emerald-950/92 border-emerald-300 dark:border-emerald-500/50 text-emerald-900 dark:text-emerald-200 text-[11px] font-semibold whitespace-nowrap shadow-sm cursor-pointer"
            >
              Battery · {Math.round(solarBattery.batterySocPercent)}% SoC
            </button>
            <button
              ref={setLabelRef('ext:ext-grid')}
              type="button"
              onClick={() => selectExterior('ext-grid')}
              style={{ opacity: 0, willChange: 'transform' }}
              className="absolute top-0 left-0 px-2.5 py-1 rounded-lg border bg-sky-50/95 dark:bg-sky-950/92 border-sky-300 dark:border-sky-500/50 text-sky-900 dark:text-sky-200 text-[11px] font-semibold whitespace-nowrap shadow-sm cursor-pointer"
            >
              Grid · {summary.currentHourFlow.gridToLoadKw.toFixed(2)} kW
            </button>
          </>
        )}

        {showApplianceLabels &&
          appliances.map((app) => {
            const selected = selectedApplianceId === app.id;
            const powerW = getAppliancePowerW(app);
            return (
              <button
                key={`app:${app.id}`}
                ref={setLabelRef(`app:${app.id}`)}
                type="button"
                onClick={() => selectAppliance(app.id)}
                style={{ opacity: 0, willChange: 'transform' }}
                className={`absolute top-0 left-0 px-2 py-0.5 rounded-md border text-[10px] font-semibold whitespace-nowrap shadow-xs cursor-pointer ${
                  selected
                    ? 'bg-teal-600 dark:bg-teal-500 text-white dark:text-slate-950 border-teal-500'
                    : app.isOn
                      ? 'bg-white/95 dark:bg-slate-900/92 text-teal-800 dark:text-teal-300 border-teal-300 dark:border-teal-500/50'
                      : 'bg-slate-100/92 dark:bg-slate-800/90 text-slate-500 dark:text-slate-400 border-slate-300 dark:border-slate-700'
                }`}
              >
                {app.shortName} · {app.isOn ? `${Math.round(powerW)}W` : 'OFF'}
              </button>
            );
          })}
      </div>

      {/* Top-Left Live Energy Readout (Crisp Surface, Zero backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-wrap items-center gap-x-3.5 gap-y-1 rounded-xl border border-slate-200/90 dark:border-slate-700/85 bg-white/94 dark:bg-slate-900/92 px-3.5 py-2 text-xs shadow-sm">
        <span className="font-semibold text-slate-800 dark:text-slate-100">
          {formatHourLabel(simHour)} · {summary.currentHourFlow.tariffTier}
        </span>
        <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">|</span>
        <span className="font-mono font-semibold tabular-nums text-teal-700 dark:text-teal-300">
          Load {(summary.instantaneousPowerW / 1000).toFixed(2)} kW
        </span>
        <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
        <span className="font-mono font-semibold tabular-nums text-amber-700 dark:text-amber-300">
          Solar {summary.currentHourFlow.solarKw.toFixed(2)} kW
        </span>
        <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
        <span className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
          Battery {Math.round(solarBattery.batterySocPercent)}%
        </span>
        <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
        <span className="font-mono font-semibold tabular-nums text-blue-700 dark:text-sky-300">
          Grid {summary.currentHourFlow.gridToLoadKw.toFixed(2)} kW
        </span>
      </div>

      {/* Floating Selected Appliance Control Panel */}
      {selectedAppliance && (
        <motion.div
          key={selectedAppliance.id}
          initial={{ opacity: 0, x: 18, scale: 0.97 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
          className="absolute top-14 right-3 z-20 w-[304px] max-w-[calc(100%-24px)] rounded-2xl border border-teal-200 dark:border-teal-500/35 bg-white/96 dark:bg-slate-900/95 p-4 shadow-xl shadow-slate-400/25 dark:shadow-slate-950/70"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                {selectedAppliance.name}
              </h4>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Rated {selectedAppliance.ratedPowerW} W · {selectedAppliance.isOn ? 'Running' : 'Standby / Off'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => selectAppliance(null)}
              aria-label="Close appliance panel"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 border-y border-slate-100 dark:border-slate-800 py-2.5 text-center">
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Power</div>
              <div className="font-mono text-sm font-bold tabular-nums text-teal-700 dark:text-teal-300">
                {Math.round(getAppliancePowerW(selectedAppliance))} W
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Daily Energy</div>
              <div className="font-mono text-sm font-bold tabular-nums text-slate-800 dark:text-slate-100">
                {getApplianceDailyKwh(selectedAppliance).toFixed(2)} kWh
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Est. Cost</div>
              <div className="font-mono text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                ₹{getApplianceDailyCost(selectedAppliance, tariff).toFixed(2)}
              </div>
            </div>
          </div>

          <div className="mt-3 space-y-3">
            <button
              type="button"
              onClick={() => toggleAppliance(selectedAppliance.id)}
              className={`flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                selectedAppliance.isOn
                  ? 'bg-teal-600 dark:bg-teal-500 text-white dark:text-slate-950 hover:bg-teal-500 dark:hover:bg-teal-400'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Power className="h-3.5 w-3.5" />
              {selectedAppliance.isOn ? 'Switch Off Appliance' : 'Switch On Appliance'}
            </button>

            {selectedAppliance.supportsLevel && (
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-300">{selectedAppliance.levelLabel}</span>
                  <span className="font-mono font-semibold tabular-nums text-teal-700 dark:text-teal-300">
                    {Math.round(selectedAppliance.level * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={100}
                  step={5}
                  value={Math.round(selectedAppliance.level * 100)}
                  onChange={(e) =>
                    updateAppliance(selectedAppliance.id, {
                      level: Number(e.target.value) / 100,
                    })
                  }
                  className="w-full"
                />
              </div>
            )}

            {!selectedAppliance.isEssential && (
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-300">Operating Duration</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-100">
                    {selectedAppliance.durationHours} hrs/day
                  </span>
                </div>
                <input
                  type="range"
                  min={selectedAppliance.minDurationHours}
                  max={selectedAppliance.maxDurationHours}
                  step={1}
                  value={selectedAppliance.durationHours}
                  onChange={(e) =>
                    updateAppliance(selectedAppliance.id, {
                      durationHours: Number(e.target.value),
                    })
                  }
                  className="w-full"
                />
              </div>
            )}

            {selectedRec && (
              <div className="rounded-xl border border-violet-200 dark:border-violet-500/35 bg-violet-50/90 dark:bg-violet-950/60 p-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-violet-800 dark:text-violet-200">
                  <Sparkles className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                  Fuzzy Advice: {selectedRec.action}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {selectedRec.reason}
                </p>
                {!selectedAppliance.isFlexible && (
                  <button
                    type="button"
                    onClick={() =>
                      updateAppliance(selectedAppliance.id, {
                        isOn: selectedRec.suggestedOn,
                        level: selectedAppliance.supportsLevel
                          ? selectedRec.suggestedLevel
                          : selectedAppliance.level,
                      })
                    }
                    className="mt-2 w-full rounded-lg bg-violet-600 dark:bg-violet-500 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-violet-500 dark:hover:bg-violet-400 cursor-pointer"
                  >
                    Apply Suggested Setting
                  </button>
                )}
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* Floating Exterior Asset Inspector */}
      {selectedExteriorId && (
        <motion.div
          key={selectedExteriorId}
          initial={{ opacity: 0, x: 18, scale: 0.97 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
          className="absolute top-14 right-3 z-20 w-[290px] max-w-[calc(100%-24px)] rounded-2xl border border-amber-200 dark:border-amber-500/35 bg-white/96 dark:bg-slate-900/95 p-4 shadow-xl shadow-slate-400/25 dark:shadow-slate-950/70"
        >
          <div className="flex items-start justify-between">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                {selectedExteriorId === 'ext-solar'
                  ? 'Rooftop Solar PV Array'
                  : selectedExteriorId === 'ext-battery'
                    ? 'Home LiFePO4 Battery'
                    : 'Utility Electricity Grid'}
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Simulated exterior energy asset</p>
            </div>
            <button
              type="button"
              onClick={() => selectExterior(null)}
              aria-label="Close exterior asset panel"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {selectedExteriorId === 'ext-solar' && (
            <div className="mt-3 space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Peak Capacity</span>
                <span className="font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {solarBattery.panelPeakKw.toFixed(1)} kW
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Live Generation</span>
                <span className="font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {summary.currentHourFlow.solarKw.toFixed(2)} kW
                </span>
              </div>
              <div>
                <div className="mb-1 flex justify-between">
                  <span className="text-slate-600 dark:text-slate-300">Sunlight Intensity</span>
                  <span className="font-mono font-semibold text-amber-700 dark:text-amber-300">
                    {solarBattery.sunlightIntensity}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={solarBattery.sunlightIntensity}
                  onChange={(e) =>
                    updateSolarBattery({ sunlightIntensity: Number(e.target.value) })
                  }
                  className="w-full"
                />
              </div>
            </div>
          )}

          {selectedExteriorId === 'ext-battery' && (
            <div className="mt-3 space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Capacity / Efficiency</span>
                <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                  {solarBattery.batteryCapacityKwh} kWh · {Math.round(solarBattery.efficiency * 100)}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Flow Status</span>
                <span className="font-mono font-semibold text-slate-800 dark:text-slate-100">
                  {summary.currentHourFlow.solarToBatteryKw > 0.01
                    ? `Charging +${summary.currentHourFlow.solarToBatteryKw.toFixed(2)} kW`
                    : summary.currentHourFlow.batteryToLoadKw > 0.01
                      ? `Discharging -${summary.currentHourFlow.batteryToLoadKw.toFixed(2)} kW`
                      : 'Idle Standby'}
                </span>
              </div>
              <div>
                <div className="mb-1 flex justify-between">
                  <span className="text-slate-600 dark:text-slate-300">Battery State of Charge</span>
                  <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                    {Math.round(solarBattery.batterySocPercent)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={Math.round(solarBattery.batterySocPercent)}
                  onChange={(e) =>
                    updateSolarBattery({ batterySocPercent: Number(e.target.value) })
                  }
                  className="w-full"
                />
              </div>
            </div>
          )}

          {selectedExteriorId === 'ext-grid' && (
            <div className="mt-3 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Current Import</span>
                <span className="font-mono font-semibold text-blue-700 dark:text-sky-300">
                  {summary.currentHourFlow.gridToLoadKw.toFixed(2)} kW
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Active Tariff Tier</span>
                <span className="font-mono font-semibold text-slate-800 dark:text-slate-100">
                  {summary.currentHourFlow.tariffTier} (₹{summary.currentHourFlow.tariff.toFixed(2)}/kWh)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Daily Grid Import</span>
                <span className="font-mono font-semibold text-blue-700 dark:text-sky-300">
                  {summary.gridImportKwh.toFixed(2)} kWh
                </span>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="absolute bottom-3 left-1/2 z-10 w-[min(940px,calc(100%-24px))] -translate-x-1/2">
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="flex items-center gap-1.5 rounded-t-xl border border-b-0 border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/94 px-3.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 shadow-xs cursor-pointer"
          >
            {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
            {dockOpen ? 'Hide 3D Controls' : 'Show 3D Controls'}
          </button>
        </div>

        {dockOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="rounded-2xl border border-slate-200/90 dark:border-slate-700/85 bg-white/96 dark:bg-slate-900/94 px-4 py-2.5 shadow-xl shadow-slate-400/20 dark:shadow-slate-950/60"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1">
                {roomButtons.map((btn) => (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => setFocusedRoom(btn.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      focusedRoom === btn.id
                        ? 'bg-teal-600 dark:bg-teal-500 text-white dark:text-slate-950 shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-teal-950 hover:text-teal-800 dark:hover:text-teal-200'
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setViewMode(viewMode === 'cutaway' ? 'exterior' : 'cutaway')}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-400 cursor-pointer whitespace-nowrap"
                >
                  <Layers className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                  {viewMode === 'cutaway' ? 'Cutaway' : 'Exterior'}
                </button>
                <button
                  type="button"
                  onClick={toggleRoomLabels}
                  className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    showRoomLabels
                      ? 'border-teal-300 dark:border-teal-500/45 bg-teal-50 dark:bg-teal-500/18 text-teal-800 dark:text-teal-200'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Rooms
                </button>
                <button
                  type="button"
                  onClick={toggleApplianceLabels}
                  className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    showApplianceLabels
                      ? 'border-violet-300 dark:border-violet-500/45 bg-violet-50 dark:bg-violet-500/18 text-violet-800 dark:text-violet-200'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Tag className="h-3.5 w-3.5" />
                  Appliances
                </button>
                <button
                  type="button"
                  onClick={triggerCameraReset}
                  title="Reset 3D Camera"
                  className="flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-400 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>
            </div>

            <div className="mt-2.5 flex items-center gap-3 border-t border-slate-100 dark:border-slate-800 pt-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
                <Sun className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
                <span>Simulated Hour</span>
              </div>
              <input
                type="range"
                min={0}
                max={23}
                step={1}
                value={simHour}
                onChange={(e) => setSimHour(Number(e.target.value))}
                className="flex-1"
              />
              <span className="w-14 text-right font-mono text-xs font-semibold tabular-nums text-teal-700 dark:text-teal-300">
                {formatHourLabel(simHour)}
              </span>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
