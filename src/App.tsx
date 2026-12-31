/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { UrbanverseCanvas } from './game/engine/UrbanverseCanvas';
import { StartupExperience } from './ui/menus/StartupExperience';
import { TitleScreen } from './ui/menus/TitleScreen';
import { GameHud } from './ui/hud/GameHud';
import { TouchControlsOverlay } from './ui/controls/TouchControlsOverlay';
import { ModalOverlays } from './ui/menus/ModalOverlays';
import { MissionCinematicOverlay } from './ui/missions/MissionCinematicOverlay';
import { useGameStore } from './stores/useGameStore';
import { firebaseManager } from './services/FirebaseManager';
import { soundEngine } from './game/audio/soundEngine';
import { themeMusicPlayer } from './game/audio/themeMusicPlayer';

export default function App() {
  const startGame = useGameStore((s) => s.startGame);
  const screen = useGameStore((s) => s.screen);
  const activeModal = useGameStore((s) => s.activeModal);
  const audioMuted = useGameStore((s) => s.audioMuted);
  const syncAutoDevicePlatform = useGameStore((s) => s.syncAutoDevicePlatform);
  const setAuthUser = useGameStore((s) => s.setAuthUser);
  const loadGameFromStorage = useGameStore((s) => s.loadGameFromStorage);

  useEffect(() => {
    soundEngine.setMuted(audioMuted);
    const isInMenu =
      screen === 'startup' || screen === 'platform_select' || screen === 'title';
    themeMusicPlayer.syncContext({
      audioMuted,
      isInMenu,
      isPaused: screen === 'paused',
      isConversationOpen: activeModal === 'npcs',
    });
  }, [audioMuted, screen, activeModal]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onFirstGesture = () => {
      themeMusicPlayer.unlockAndPlay();
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
      window.removeEventListener('touchstart', onFirstGesture);
    };
    window.addEventListener('pointerdown', onFirstGesture, { passive: true, once: true });
    window.addEventListener('keydown', onFirstGesture, { passive: true, once: true });
    window.addEventListener('touchstart', onFirstGesture, { passive: true, once: true });
    return () => {
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
      window.removeEventListener('touchstart', onFirstGesture);
      themeMusicPlayer.dispose();
    };
  }, []);

  useEffect(() => {
    const unsub = firebaseManager.subscribeAuth((user) => {
      if (user) {
        setAuthUser({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
        });
        loadGameFromStorage();
      } else {
        setAuthUser(null);
      }
    });
    return () => unsub();
  }, [setAuthUser, loadGameFromStorage]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        startGame();
      }

      syncAutoDevicePlatform();
      const handleResize = () => {
        syncAutoDevicePlatform();
      };
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }
  }, [startGame, syncAutoDevicePlatform]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.dataset.state =
        screen === 'startup' || screen === 'platform_select' ? 'title' : screen;
    }
  }, [screen]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-slate-950 select-none">
      {/* Persistent 3D WebGL Viewport (Mounted Once) */}
      <UrbanverseCanvas />

      {/* PRANAV PC GAME STUDIO Startup & Platform Selection */}
      <StartupExperience />

      {/* Game Shell Overlays */}
      <TitleScreen />
      <GameHud />
      <TouchControlsOverlay />
      <ModalOverlays />
      <MissionCinematicOverlay />
    </main>
  );
}
