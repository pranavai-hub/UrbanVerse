import React, { useEffect, useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';
import { soundEngine } from '../../game/audio/soundEngine';
import {
  LOADING_SCREEN_ART,
  STUDIO_BANNER_ASSET,
  STUDIO_EMBLEM_ASSET,
  URBANVERSE_LOGO_ASSET,
  getIntroScenePhase,
  type IntroScenePhase,
} from './startupAssets';

export {
  LOADING_SCREEN_ART,
  STUDIO_BANNER_ASSET,
  STUDIO_EMBLEM_ASSET,
  URBANVERSE_LOGO_ASSET,
  getIntroScenePhase,
  type IntroScenePhase,
};

const LOADING_TIPS = [
  'Explore the 2,050+ km² island freely across coastal highways, mountain passes, wildlife sanctuaries, and bustling city streets.',
  'Use your map anytime to inspect settlements, vehicle showrooms, and set GPS routes across the island.',
  'Walk up to vehicles inside showrooms to inspect them, take a test drive, or arrange delivery outside.',
  'Converse with Vice Bay residents and discover opportunities organically as you explore.',
];

export const StartupExperience: React.FC = () => {
  const screen = useGameStore((s) => s.screen);
  const setScreen = useGameStore((s) => s.setScreen);
  const selectPlatform = useGameStore((s) => s.selectPlatform);
  const selectedPlatform = useGameStore((s) => s.selectedPlatform);

  const [progress, setProgress] = useState(0);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    if (screen !== 'startup') return;
    setProgress(0);
    soundEngine.playCinematicSwell('studio');

    const interval = window.setInterval(() => {
      setProgress((prev) => {
        const next = Math.min(100, prev + 2);
        if (prev < 72 && next >= 72) {
          soundEngine.playCinematicSwell('title');
        }
        if (next >= 100) {
          window.clearInterval(interval);
          window.setTimeout(() => {
            if (useGameStore.getState().screen === 'startup') {
              setScreen('title');
            }
          }, 450);
        }
        return next;
      });
    }, 110);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        soundEngine.playMissionChime();
        setScreen('title');
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [screen, setScreen]);

  if (screen !== 'startup' && screen !== 'platform_select') return null;

  const tipIndex = Math.min(LOADING_TIPS.length - 1, Math.floor(progress / 28));
  const activeTip = LOADING_TIPS[tipIndex];

  const handleSkipIntro = () => {
    soundEngine.playMissionChime();
    setScreen('title');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#04060d] select-none overflow-y-auto sm:overflow-hidden flex items-center justify-center"
      data-testid="startup-experience"
    >
      {/* 1. EXACT 16:9 LOADING SCREEN STAGE on sm:+; full-height portrait-safe layout on < sm */}
      {screen === 'startup' && (
        <>
          {/* Ambient Scrim Backdrop for non-16:9 viewports */}
          {!imageError && (
            <img
              src={LOADING_SCREEN_ART}
              alt=""
              aria-hidden="true"
              className="pointer-events-none fixed inset-0 w-full h-full object-cover scale-110 opacity-20 brightness-50"
            />
          )}

          {/* Responsive Interactive Canvas */}
          <div className="relative w-full h-full sm:max-w-[calc(100vh*16/9)] sm:max-h-[calc(100vw*9/16)] sm:aspect-video overflow-hidden shadow-[0_0_80px_rgba(0,0,0,0.95)]">
            {!imageError ? (
              <img
                src={LOADING_SCREEN_ART}
                alt="URBANVERSE Loading Screen — Sunset Vice Bay Overlook"
                referrerPolicy="no-referrer"
                data-testid="loading-screen-art"
                onError={() => setImageError(true)}
                className="w-full h-full object-cover sm:object-fill"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900" />
            )}

            {/* Discreet Top-Center Skip Control (keeps Top-Left Studio & Top-Right URBANVERSE artwork 100% unobstructed) */}
            <div className="absolute top-4 sm:top-[2.5%] left-1/2 -translate-x-1/2 z-20">
              <button
                type="button"
                onClick={handleSkipIntro}
                data-testid="skip-intro-btn"
                className="px-4 py-2 sm:py-1.5 rounded-lg bg-[#070b16]/88 hover:bg-[#111931] border border-white/15 text-xs font-display font-semibold text-slate-200 hover:text-white transition-colors cursor-pointer shadow-lg whitespace-nowrap"
              >
                Skip Loading →
              </button>
            </div>

            {/* Solid-bottom feathered cover over baked 72% strip so ONLY our live dynamic bar & tip render with zero ghosting */}
            <div
              className="absolute inset-x-0 bottom-0 h-[32%] sm:h-[16%] z-10 pointer-events-none"
              style={{
                background:
                  'linear-gradient(to top, #04060d 0%, #04060d 72%, rgba(4,6,13,0.92) 86%, rgba(4,6,13,0) 100%)',
              }}
              aria-hidden="true"
            />

            {/* Exact Bottom Loading Bar & Tip Strip */}
            <div className="absolute inset-x-0 bottom-0 z-20 px-4 pb-5 sm:px-[2.4%] sm:pb-[2.2%] pt-3 flex flex-col sm:flex-row sm:items-end justify-end sm:justify-between gap-3 sm:gap-6">
              {/* Bottom-Left: Glowing Lightbulb + TIP : + Live Tip Text */}
              <div className="flex items-start gap-2.5 max-w-full sm:max-w-[54%]">
                <div className="mt-0.5 w-8 h-8 rounded-full bg-amber-400/15 border border-amber-400/45 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(251,191,36,0.35)]">
                  <Lightbulb className="w-4 h-4 text-amber-300" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="font-display font-extrabold text-sm sm:text-base tracking-wide text-amber-300 leading-tight">
                    TIP :
                  </div>
                  <p className="text-xs sm:text-[13px] text-slate-100 leading-snug mt-0.5 line-clamp-2 sm:line-clamp-none">
                    {activeTip}
                  </p>
                </div>
              </div>

              {/* Bottom-Right: Live "Loading Game..." + Percentage + Cyan Progress Bar */}
              <div className="w-full sm:w-[34%] sm:min-w-[240px] sm:max-w-[440px] shrink-0">
                <div className="flex items-baseline justify-between mb-1.5">
                  <span className="font-display font-semibold text-sm sm:text-base text-slate-100">
                    Loading Game...
                  </span>
                  <span
                    className="font-mono-tabular font-bold text-base sm:text-lg text-white"
                    data-testid="loading-progress-percent"
                  >
                    {progress}%
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#0c1222] border border-white/18 overflow-hidden p-[1px]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#0284c7] via-[#22d3ee] to-[#7dd3fc] shadow-[0_0_16px_rgba(56,189,248,0.9)] transition-all duration-150"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* 2. PLATFORM SELECTION SCREEN (PC vs MOBILE) */}
      {screen === 'platform_select' && (
        <div className="m-auto mx-3 my-4 w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-[#090e1c] border border-slate-700/80 rounded-2xl p-5 sm:p-8 shadow-2xl">
          <div className="flex flex-col items-center text-center">
            <img
              src={STUDIO_EMBLEM_ASSET}
              alt="PRANAV PC GAME STUDIO Emblem"
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-xl object-contain border border-sky-400/40 mb-3 bg-black"
            />
            <div className="text-xs font-mono-tabular uppercase tracking-widest text-sky-400">
              PRANAV PC GAME STUDIO
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-4xl text-white mt-1">
              SELECT YOUR PLATFORM
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1.5">
              Choose your preferred control layout and graphics profile. You can change this anytime in Settings.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
            <button
              type="button"
              data-testid="select-mobile-btn"
              onClick={() => {
                soundEngine.playMissionChime();
                selectPlatform('mobile', true);
              }}
              className={`p-5 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between ${
                selectedPlatform === 'mobile'
                  ? 'bg-slate-950 border-violet-500 shadow-lg'
                  : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
              }`}
            >
              <div>
                <div className="font-display font-bold text-lg text-white">MOBILE GAME</div>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  Touch-optimized virtual joystick, sprint/jump buttons, and mobile driving pedals.
                </p>
              </div>
              <div className="mt-4 py-2 px-3 rounded-lg bg-violet-600 text-white font-display font-bold text-xs text-center">
                SELECT MOBILE MODE
              </div>
            </button>

            <button
              type="button"
              data-testid="select-pc-btn"
              onClick={() => {
                soundEngine.playMissionChime();
                selectPlatform('pc', true);
              }}
              className={`p-5 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between ${
                selectedPlatform === 'pc'
                  ? 'bg-slate-950 border-sky-500 shadow-lg'
                  : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
              }`}
            >
              <div>
                <div className="font-display font-bold text-lg text-white">PC GAME</div>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  Full keyboard &amp; mouse third-person exploration, high-definition shadows, and desktop HUD.
                </p>
              </div>
              <div className="mt-4 py-2 px-3 rounded-lg bg-sky-500 text-slate-950 font-display font-bold text-xs text-center">
                SELECT PC MODE
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
