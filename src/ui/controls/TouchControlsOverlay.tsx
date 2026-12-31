import React, { useRef, useState } from 'react';
import {
  ArrowDownToLine,
  Camera,
  Car,
  ChevronLeft,
  ChevronRight,
  Footprints,
  Lightbulb,
  LogOut,
  Map,
} from 'lucide-react';
import { inputHub } from '../../game/engine/inputHub';
import { useGameStore } from '../../stores/useGameStore';

export const TouchControlsOverlay: React.FC = () => {
  const screen = useGameStore((s) => s.screen);
  const selectedPlatform = useGameStore((s) => s.selectedPlatform);
  const showTouchControls = useGameStore((s) => s.showTouchControls);
  const inVehicle = useGameStore((s) => s.inVehicle);
  const vehicleTransitionActive = useGameStore((s) => s.vehicleTransitionActive);
  const activeModal = useGameStore((s) => s.activeModal);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const toggleHeadlights = useGameStore((s) => s.toggleHeadlights);
  const headlightsOn = useGameStore((s) => s.headlightsOn);
  const cycleCameraPerspective = useGameStore((s) => s.cycleCameraPerspective);

  const padRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [activePointerId, setActivePointerId] = useState<number | null>(null);
  const [sprintHeldVisual, setSprintHeldVisual] = useState(false);

  const isMobileControlsEnabled = selectedPlatform === 'mobile' || showTouchControls;
  if (
    screen !== 'playing' ||
    !isMobileControlsEnabled ||
    activeModal !== 'none' ||
    vehicleTransitionActive
  ) {
    return null;
  }

  const maxRadius = 42;

  const updateJoystick = (clientX: number, clientY: number) => {
    if (!padRef.current) return;
    const rect = padRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const dx = clientX - centerX;
    const dy = clientY - centerY;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);

    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;

    setKnobOffset({ x: kx, y: ky });
    inputHub.joyX = kx / maxRadius;
    inputHub.joyY = -ky / maxRadius; // Forward is positive Y
  };

  const resetJoystick = () => {
    setActivePointerId(null);
    setKnobOffset({ x: 0, y: 0 });
    inputHub.joyX = 0;
    inputHub.joyY = 0;
  };

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-20 pointer-events-none p-3 sm:p-5 flex items-end justify-between select-none"
      data-testid="touch-controls-overlay"
    >
      {/* LEFT CONTROLS: Virtual Movement Joystick (On Foot) OR Left/Right Steering + Headlights (In Vehicle) */}
      {!inVehicle ? (
        <div
          ref={padRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setActivePointerId(e.pointerId);
            updateJoystick(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (activePointerId === e.pointerId) {
              updateJoystick(e.clientX, e.clientY);
            }
          }}
          onPointerUp={resetJoystick}
          onPointerCancel={resetJoystick}
          className="pointer-events-auto ml-1 sm:ml-4 w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-slate-950/85 border-2 border-slate-500/75 shadow-[0_0_25px_rgba(2,6,23,0.9)] flex items-center justify-center touch-none"
          aria-label="Virtual Movement Joystick"
          data-testid="virtual-joystick"
        >
          <div className="w-20 h-20 rounded-full border border-slate-700/70 flex items-center justify-center">
            <div
              style={{
                transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
              }}
              className="w-11 h-11 rounded-full bg-gradient-to-b from-slate-200 to-slate-400 border-2 border-white shadow-lg"
            />
          </div>
        </div>
      ) : (
        <div
          className="pointer-events-auto ml-1 sm:ml-4 flex flex-col items-start gap-2"
          data-testid="vehicle-steering-cluster"
        >
          <button
            type="button"
            onClick={toggleHeadlights}
            aria-label="Toggle Headlights"
            className={`w-10 h-10 rounded-full border flex items-center justify-center shadow-lg transition-all cursor-pointer ${
              headlightsOn
                ? 'bg-amber-400/25 border-amber-300 text-amber-300 shadow-[0_0_15px_rgba(251,191,36,0.4)]'
                : 'bg-slate-950/85 border-slate-700 text-slate-300'
            }`}
          >
            <Lightbulb className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onPointerDown={() => {
                inputHub.touchSteer = -1;
              }}
              onPointerUp={() => {
                inputHub.touchSteer = 0;
              }}
              onPointerLeave={() => {
                inputHub.touchSteer = 0;
              }}
              aria-label="Steer Left"
              data-testid="steer-left-btn"
              className="w-13 h-13 sm:w-16 sm:h-16 rounded-full bg-slate-950/85 active:bg-sky-500/30 border-2 border-slate-500/80 active:border-sky-400 text-white shadow-xl flex items-center justify-center touch-none cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              type="button"
              onPointerDown={() => {
                inputHub.touchSteer = 1;
              }}
              onPointerUp={() => {
                inputHub.touchSteer = 0;
              }}
              onPointerLeave={() => {
                inputHub.touchSteer = 0;
              }}
              aria-label="Steer Right"
              data-testid="steer-right-btn"
              className="w-13 h-13 sm:w-16 sm:h-16 rounded-full bg-slate-950/85 active:bg-sky-500/30 border-2 border-slate-500/80 active:border-sky-400 text-white shadow-xl flex items-center justify-center touch-none cursor-pointer"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}

      {/* RIGHT CONTROLS: Circular Action Cluster (On Foot) OR Brake & Gas Pedals (In Vehicle) */}
      {!inVehicle ? (
        <div
          className="pointer-events-auto flex flex-col items-end gap-2.5"
          data-testid="onfoot-action-cluster"
        >
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setActiveModal('map')}
              aria-label="Open World Map"
              className="w-11 h-11 rounded-full bg-slate-950/85 hover:bg-slate-900 border border-slate-600 text-sky-300 shadow-lg flex items-center justify-center cursor-pointer"
            >
              <Map className="w-5 h-5" />
            </button>

            <button
              type="button"
              onPointerDown={() => inputHub.triggerVirtualKey('KeyE')}
              aria-label="Enter Vehicle or Interact"
              data-testid="touch-enter-car-btn"
              className="w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-amber-500/90 active:bg-amber-400 border-2 border-amber-200 text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.5)] flex items-center justify-center touch-none cursor-pointer"
            >
              <Car className="w-6 h-6" />
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onPointerDown={() => {
                inputHub.triggerVirtualKey('KeyZ');
              }}
              aria-label="Toggle Crouch"
              data-testid="touch-crouch-btn"
              className="w-11 h-11 rounded-full bg-slate-950/88 active:bg-violet-500/30 border border-slate-500/80 active:border-violet-400 text-slate-200 shadow-lg flex items-center justify-center touch-none cursor-pointer"
            >
              <ArrowDownToLine className="w-4 h-4" />
            </button>

            <button
              type="button"
              onPointerDown={() => {
                inputHub.touchSprint = true;
                setSprintHeldVisual(true);
              }}
              onPointerUp={() => {
                inputHub.touchSprint = false;
                setSprintHeldVisual(false);
              }}
              onPointerCancel={() => {
                inputHub.touchSprint = false;
                setSprintHeldVisual(false);
              }}
              onPointerLeave={() => {
                inputHub.touchSprint = false;
                setSprintHeldVisual(false);
              }}
              aria-label="Sprint"
              data-testid="touch-sprint-btn"
              className={`w-12 h-12 sm:w-13 sm:h-13 rounded-full border-2 shadow-lg flex items-center justify-center touch-none cursor-pointer transition-colors ${
                sprintHeldVisual
                  ? 'bg-sky-500/40 border-sky-300 text-white'
                  : 'bg-slate-950/88 border-slate-500/80 text-slate-100'
              }`}
            >
              <Footprints className="w-5 h-5" />
            </button>

            <button
              type="button"
              onPointerDown={() => {
                inputHub.triggerVirtualKey('Space');
              }}
              aria-label="Jump"
              data-testid="touch-jump-btn"
              className="w-15 h-15 sm:w-16 sm:h-16 rounded-full bg-gradient-to-b from-sky-400 to-sky-600 active:from-sky-300 active:to-sky-500 border-2 border-white text-slate-950 font-display font-black text-xs sm:text-sm tracking-wide shadow-[0_0_24px_rgba(56,189,248,0.6)] flex items-center justify-center touch-none cursor-pointer"
            >
              JUMP
            </button>
          </div>
        </div>
      ) : (
        <div
          className="pointer-events-auto flex flex-col items-end gap-2"
          data-testid="vehicle-pedals-cluster"
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={cycleCameraPerspective}
              aria-label="Cycle Camera"
              className="w-10 h-10 rounded-full bg-slate-950/85 border border-slate-600 text-slate-200 flex items-center justify-center shadow-lg cursor-pointer"
            >
              <Camera className="w-4 h-4" />
            </button>
            <button
              type="button"
              onPointerDown={() => inputHub.triggerVirtualKey('KeyE')}
              aria-label="Exit Vehicle"
              data-testid="touch-exit-car-btn"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-amber-500/90 active:bg-amber-400 border border-amber-200 text-slate-950 font-display font-black text-xs shadow-lg touch-none cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              EXIT
            </button>
          </div>

          <div className="flex items-end gap-2.5 sm:gap-3">
            {/* BRAKE Pedal (Shorter wide metallic pedal with grip treads) */}
            <button
              type="button"
              onPointerDown={() => {
                inputHub.touchBrake = true;
              }}
              onPointerUp={() => {
                inputHub.touchBrake = false;
              }}
              onPointerLeave={() => {
                inputHub.touchBrake = false;
              }}
              aria-label="Brake and Reverse"
              data-testid="brake-pedal-btn"
              className="w-13 h-17 sm:w-16 sm:h-22 rounded-xl bg-gradient-to-b from-slate-300 via-slate-400 to-slate-600 active:from-rose-400 active:to-rose-600 border-2 border-slate-200 shadow-2xl flex flex-col items-center justify-between p-2 touch-none cursor-pointer"
            >
              <div className="grid grid-cols-3 gap-1 w-full px-1 pt-1">
                <span className="h-1.5 rounded-full bg-slate-800/80" />
                <span className="h-1.5 rounded-full bg-slate-800/80" />
                <span className="h-1.5 rounded-full bg-slate-800/80" />
                <span className="h-1.5 rounded-full bg-slate-800/80" />
                <span className="h-1.5 rounded-full bg-slate-800/80" />
                <span className="h-1.5 rounded-full bg-slate-800/80" />
              </div>
              <span className="font-display font-black text-[10px] sm:text-xs text-slate-950 tracking-wider uppercase">
                BRAKE
              </span>
            </button>

            {/* GAS Pedal (Tall vertical metallic accelerator pedal with grip holes) */}
            <button
              type="button"
              onPointerDown={() => {
                inputHub.touchThrottle = true;
              }}
              onPointerUp={() => {
                inputHub.touchThrottle = false;
              }}
              onPointerLeave={() => {
                inputHub.touchThrottle = false;
              }}
              aria-label="Accelerate"
              data-testid="gas-pedal-btn"
              className="w-13 h-24 sm:w-16 sm:h-32 rounded-xl bg-gradient-to-b from-slate-200 via-slate-400 to-slate-600 active:from-emerald-300 active:to-emerald-500 border-2 border-white shadow-2xl flex flex-col items-center justify-between p-2 sm:p-2.5 touch-none cursor-pointer"
            >
              <div className="grid grid-cols-2 gap-1.5 w-full px-1.5 pt-1">
                <span className="h-2 rounded-full bg-slate-800/80" />
                <span className="h-2 rounded-full bg-slate-800/80" />
                <span className="h-2 rounded-full bg-slate-800/80" />
                <span className="h-2 rounded-full bg-slate-800/80" />
                <span className="h-2 rounded-full bg-slate-800/80" />
                <span className="h-2 rounded-full bg-slate-800/80" />
              </div>
              <span className="font-display font-black text-xs sm:text-sm text-slate-950 tracking-wider uppercase">
                GAS
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
