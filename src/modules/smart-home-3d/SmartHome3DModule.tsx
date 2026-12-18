import { SmartHomeViewport } from '../../scenes/SmartHomeViewport';
import { useHomeStore } from '../../state/homeStore';

export function SmartHome3DModule() {
  const { rooms, updateRoomEnv } = useHomeStore();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Drag to orbit · Scroll to zoom · Right-drag to pan · Click any 3D appliance, solar panel, battery, or grid pole to inspect and control.
        </p>
        <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200">
          {rooms.slice(0, 3).map((room) => (
            <div
              key={room.id}
              className="pastel-surface flex items-center gap-2 rounded-xl px-3 py-1.5"
            >
              <span className="font-semibold text-slate-800 dark:text-slate-100">{room.name}</span>
              <input
                type="range"
                min={16}
                max={38}
                value={room.temperatureC}
                aria-label={`${room.name} temperature`}
                onChange={(e) =>
                  updateRoomEnv(room.id, { temperatureC: Number(e.target.value) })
                }
                className="w-16"
              />
              <span className="font-mono font-semibold text-teal-700 dark:text-teal-300 tabular-nums">
                {room.temperatureC}°C
              </span>
            </div>
          ))}
        </div>
      </div>

      <SmartHomeViewport />
    </div>
  );
}
