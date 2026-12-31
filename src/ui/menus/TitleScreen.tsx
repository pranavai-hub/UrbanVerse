import React, { useEffect, useState } from 'react';
import {
  Play,
  Pause,
  Settings,
  Power,
  ChevronRight,
  Cloud,
  Volume2,
  VolumeX,
  Music2,
} from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';
import { soundEngine } from '../../game/audio/soundEngine';
import { themeMusicPlayer } from '../../game/audio/themeMusicPlayer';
import { LOADING_SCREEN_ART, MAIN_MENU_ART } from './startupAssets';

const SLANT_CLIP: React.CSSProperties = {
  clipPath: 'polygon(10px 0, 100% 0, calc(100% - 14px) 100%, 0 100%)',
};

export const TitleScreen: React.FC = () => {
  const screen = useGameStore((s) => s.screen);
  const startGame = useGameStore((s) => s.startGame);
  const setScreen = useGameStore((s) => s.setScreen);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const loadGameFromStorage = useGameStore((s) => s.loadGameFromStorage);
  const authDisplayName = useGameStore((s) => s.authDisplayName);

  const audioMuted = useGameStore((s) => s.audioMuted);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [imageError, setImageError] = useState(false);
  const [musicState, setMusicState] = useState(() => themeMusicPlayer.getSnapshot());

  useEffect(() => {
    return themeMusicPlayer.subscribe((snap) => {
      setMusicState(snap);
    });
  }, []);

  if (screen !== 'title') return null;

  const handleStartGame = () => {
    soundEngine.playMissionChime();
    startGame();
  };

  const handleContinueGame = async () => {
    soundEngine.playMissionChime();
    const loaded = await loadGameFromStorage();
    if (loaded) {
      setStatusToast('Loaded saved Urbanverse world state');
      window.setTimeout(() => setStatusToast(null), 2000);
    }
    startGame();
  };

  const secondaryItems: Array<{
    id: string;
    testId: string;
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
    widthClass: string;
  }> = [
    {
      id: 'settings',
      testId: 'main-menu-settings-btn',
      label: 'SETTINGS',
      icon: <Settings className="w-4 h-4 sm:w-5 sm:h-5 text-slate-100" aria-hidden="true" />,
      onClick: () => setActiveModal('settings'),
      widthClass: 'w-full sm:w-[92%]',
    },
    {
      id: 'quit',
      testId: 'main-menu-exit-btn',
      label: 'QUIT GAME',
      icon: <Power className="w-4 h-4 sm:w-5 sm:h-5 text-slate-100" aria-hidden="true" />,
      onClick: () => setScreen('platform_select'),
      widthClass: 'w-full sm:w-[82%]',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-30 bg-[#04060f] select-none overflow-y-auto sm:overflow-hidden flex items-stretch sm:items-center justify-center"
      data-testid="main-menu-screen"
    >
      {/* Ambient Scrim Backdrop for non-16:9 viewports */}
      {!imageError && (
        <img
          src={MAIN_MENU_ART}
          alt=""
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 w-full h-full object-cover scale-110 opacity-20 brightness-50"
        />
      )}

      {/* Exact 16:9 Framed Interactive Main Menu Stage on sm:+; full-height scrollable portrait stack on < sm */}
      <div className="relative w-full min-h-full sm:min-h-0 sm:h-full sm:max-w-[calc(100vh*16/9)] sm:max-h-[calc(100vw*9/16)] sm:aspect-video flex flex-col justify-between sm:block overflow-hidden shadow-[0_0_80px_rgba(0,0,0,0.95)]">
        {/* Official Main Menu Artwork */}
        {!imageError ? (
          <img
            src={MAIN_MENU_ART}
            alt="URBANVERSE Official Main Menu — Phoenix Carter & Celeste Morgan"
            referrerPolicy="no-referrer"
            data-testid="main-menu-hero-art"
            onError={() => setImageError(true)}
            className="absolute inset-0 w-full h-full object-cover sm:object-fill"
          />
        ) : (
          <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-slate-950 via-purple-950/60 to-slate-900" />
        )}

        {/* Mobile portrait dark readability gradient */}
        <div
          className="pointer-events-none absolute inset-0 sm:hidden bg-gradient-to-b from-[#04060f]/75 via-[#04060f]/60 to-[#04060f]/95 z-10"
          aria-hidden="true"
        />

        {/* Solid-feathered left backdrop strictly over baked menu buttons & welcome banner on sm:+ */}
        <div
          className="hidden sm:block pointer-events-none absolute left-0 top-[31%] bottom-[5%] w-[39%] z-10"
          style={{
            background:
              'linear-gradient(to right, #050814 0%, #050814 78%, rgba(5,8,20,0.88) 88%, rgba(5,8,20,0) 100%)',
          }}
          aria-hidden="true"
        />

        {/* Mobile Brand Header (< sm only, since hero art fills background cleanly on portrait) */}
        <div className="relative z-20 px-4 pt-5 sm:hidden">
          <div className="text-[10px] font-mono-tabular uppercase tracking-widest text-sky-400">
            PRANAV PC GAME STUDIO
          </div>
          <h1 className="font-display font-black text-3xl tracking-wider text-white drop-shadow-lg">
            URBANVERSE
          </h1>
        </div>

        {/* LEFT INTERACTIVE SLANTED MENU STACK */}
        <div className="relative sm:absolute px-4 my-4 sm:px-0 sm:my-0 sm:left-[2.5%] sm:top-[32.5%] w-full max-w-[360px] sm:max-w-none sm:w-[26.5%] z-20 flex flex-col gap-2 sm:gap-[6px]">
          {statusToast && (
            <div className="mb-1 px-3 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-mono-tabular">
              {statusToast}
            </div>
          )}

          {/* Primary Slanted Purple CTA: START GAME */}
          <button
            type="button"
            onClick={handleStartGame}
            data-testid="enter-game-btn"
            style={SLANT_CLIP}
            className="group w-full h-11 sm:h-12 px-4 sm:px-5 bg-gradient-to-r from-[#2e31ff] via-[#7c1dff] to-[#b21eff] hover:from-[#4346ff] hover:via-[#8f38ff] hover:to-[#c84bff] border border-fuchsia-300/65 shadow-[0_0_26px_rgba(147,51,234,0.8)] flex items-center justify-between text-white transition-transform hover:translate-x-1 cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-white text-white" aria-hidden="true" />
              <span className="font-display font-extrabold text-sm sm:text-base tracking-wider uppercase">
                START GAME
              </span>
            </span>
            <ChevronRight
              className="w-4 h-4 sm:w-5 sm:h-5 text-white/90 group-hover:translate-x-0.5 transition-transform"
              aria-hidden="true"
            />
          </button>

          {/* Secondary Slanted Dark Glass Buttons */}
          {secondaryItems.map((item) => (
            <button
              key={item.id}
              type="button"
              data-testid={item.testId}
              onClick={item.onClick}
              style={SLANT_CLIP}
              className={`group ${item.widthClass} h-10 px-4 sm:px-5 bg-[#0b1122] hover:bg-[#16203a] border border-slate-600/60 hover:border-violet-400/75 flex items-center justify-between text-slate-100 transition-all hover:translate-x-1 cursor-pointer`}
            >
              <span className="flex items-center gap-3">
                {item.icon}
                <span className="font-display font-bold text-xs sm:text-sm tracking-wider uppercase">
                  {item.label}
                </span>
              </span>
              <ChevronRight
                className="w-4 h-4 text-slate-400 group-hover:text-violet-300 transition-colors"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>

        {/* BOTTOM-LEFT PROMO CARD: WELCOME TO URBANVERSE */}
        <button
          type="button"
          onClick={handleContinueGame}
          data-testid="continue-game-btn"
          style={{
            clipPath: 'polygon(0 0, 100% 0, calc(100% - 18px) 100%, 0 100%)',
          }}
          className="relative sm:absolute mx-4 mb-4 sm:mx-0 sm:mb-0 sm:left-[1.6%] sm:bottom-[7.8%] w-[calc(100%-2rem)] max-w-[360px] sm:max-w-none sm:w-[36.5%] z-20 bg-[#070b17] hover:bg-[#0e152b] border border-slate-700/85 border-r-4 border-r-violet-500 p-2 flex items-center gap-3 text-left shadow-2xl transition-colors cursor-pointer"
        >
          <img
            src={LOADING_SCREEN_ART}
            alt="Vice Bay Skyline Preview"
            referrerPolicy="no-referrer"
            className="w-16 h-12 sm:w-20 sm:h-14 rounded-md object-cover shrink-0 border border-white/15"
          />
          <div className="min-w-0 pr-3">
            <div className="font-display font-extrabold text-xs sm:text-base tracking-wide uppercase text-white leading-tight truncate">
              WELCOME TO <span className="text-fuchsia-400">URBANVERSE</span>
            </div>
            <div className="text-[11px] sm:text-xs italic text-slate-300 mt-0.5 truncate">
              A New Era of Open World Gaming
            </div>
          </div>
        </button>

        {/* BOTTOM-RIGHT COMPACT THEME MUSIC PLAYER: RUN INTO THE UNKNOWN */}
        <div
          data-testid="title-theme-music-player"
          className="relative sm:absolute mx-4 mb-3 sm:mx-0 sm:mb-0 sm:right-[1.8%] sm:bottom-[7.8%] w-[calc(100%-2rem)] max-w-[360px] sm:w-[270px] z-20 bg-[#070b17]/92 backdrop-blur-md border border-slate-700/80 rounded-lg px-3 py-2 shadow-2xl"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Music2
              className={`w-3.5 h-3.5 shrink-0 ${
                musicState.isPlaying && !musicState.isMuted && !audioMuted
                  ? 'text-fuchsia-400'
                  : 'text-slate-400'
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-slate-400 leading-none">
                {musicState.loadError ? 'Theme Audio Unavailable' : 'Official Theme Song'}
              </div>
              <div
                data-testid="title-theme-song-title"
                className="font-display font-bold text-xs tracking-wide text-white truncate mt-0.5"
              >
                {musicState.trackTitle}
              </div>
            </div>
          </div>

          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              data-testid="title-theme-music-play-pause"
              aria-label={musicState.isPlaying ? 'Pause RUN INTO THE UNKNOWN' : 'Play RUN INTO THE UNKNOWN'}
              title={musicState.isPlaying ? 'Pause Theme Song' : 'Play Theme Song'}
              onClick={() => themeMusicPlayer.togglePlayPause()}
              disabled={musicState.loadError}
              className="w-7 h-7 rounded-md bg-fuchsia-500/20 hover:bg-fuchsia-500/35 border border-fuchsia-400/50 text-fuchsia-200 flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {musicState.isPlaying ? (
                <Pause className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current ml-0.5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              data-testid="title-theme-music-toggle"
              aria-label={
                !musicState.isMuted && !audioMuted
                  ? 'Mute RUN INTO THE UNKNOWN'
                  : 'Unmute RUN INTO THE UNKNOWN'
              }
              title={!musicState.isMuted && !audioMuted ? 'Mute Music' : 'Unmute Music'}
              onClick={() => themeMusicPlayer.toggleMuted()}
              disabled={musicState.loadError}
              className="w-7 h-7 rounded-md bg-slate-800/90 hover:bg-slate-700 border border-slate-600/70 text-slate-200 flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {!musicState.isMuted && !audioMuted ? (
                <Volume2 className="w-3.5 h-3.5 text-fuchsia-300" aria-hidden="true" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
              )}
            </button>

            <input
              type="range"
              min={0}
              max={100}
              step={1}
              aria-label="Theme music volume"
              data-testid="title-theme-music-volume"
              value={Math.round(musicState.musicVolume * 100)}
              onChange={(e) => themeMusicPlayer.setMusicVolume(Number(e.target.value) / 100)}
              disabled={musicState.loadError}
              className="flex-1 min-w-0 accent-fuchsia-500 cursor-pointer disabled:opacity-40"
            />
            <span className="text-[10px] font-mono-tabular text-slate-300 w-7 text-right shrink-0">
              {Math.round(musicState.musicVolume * 100)}%
            </span>
          </div>
        </div>

        {/* BOTTOM FULL-WIDTH CREDITS & VERSION STRIP */}
        <footer className="relative sm:absolute sm:inset-x-0 sm:bottom-0 z-20 bg-[#090d19] border-t border-white/12 px-4 sm:px-[1.8%] py-2 sm:py-1.5 flex items-center justify-between gap-4 text-xs">
          <div className="text-slate-200 font-medium truncate">
            made by love and passion by{' '}
            <span className="text-fuchsia-400 font-bold">Pranav Kumar</span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              data-testid="main-menu-cloud-save-btn"
              onClick={() => setActiveModal('profile')}
              className="hidden sm:inline-flex items-center gap-1.5 text-slate-300 hover:text-sky-300 transition-colors cursor-pointer"
            >
              <Cloud className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
              <span>{authDisplayName}</span>
            </button>
            <span className="font-mono-tabular font-semibold text-slate-200">v1.0.0</span>
          </div>
        </footer>
      </div>
    </div>
  );
};
