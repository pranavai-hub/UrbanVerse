import React, { useEffect, useState } from 'react';
import {
  Award,
  Backpack,
  Bus,
  Camera,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  Heart,
  Lightbulb,
  MapPin,
  MessageSquare,
  Moon,
  Navigation,
  Pause,
  Radio,
  Settings,
  ShieldAlert,
  SlidersHorizontal,
  Smartphone,
  Snowflake,
  Star,
  Stethoscope,
  Sun,
  Sunrise,
  Sunset,
  Users,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';
import { WeatherState } from '../../types/game';
import { INITIAL_MISSIONS } from '../../game/missions/missionDefinitions';
import { getVehicleById } from '../../game/vehicles/vehicleCatalog';
import {
  REAL_ESTATE_ECONOMY_NPCS,
  VICE_BAY_CITIZENS,
  VICE_BAY_DISTRICT_CITIZENS,
  getNPCConversationOptions,
} from '../../game/npcs/NPCSystem';
import { VICE_BAY_BUS_STOPS, getBusScheduleInfo } from '../../game/world/viceBayInteractions';
import { Minimap } from './Minimap';
import { ColorGradeCompareOverlay } from './ColorGradeCompareOverlay';
import { toggleColorGradeCompareOverlay } from '../../game/weather/colorGradeBridge';
import { MedicalHudPanel } from './MedicalHudPanel';
import {
  CharacterWheelModal,
  InventoryHudModal,
  SmartphoneHudModal,
} from './DigitalAndPlayerSuite';
import {
  CharacterSkillsModal,
  GarageCustomisationModal,
  VehicleRadioModal,
} from './ExpansionSuiteModals';
import {
  DashboardVehicleCategory124,
  buildVehicleDashboardTelemetry124,
} from '../../game/systems121_130/vehicleDashboardPhase124';
import { getWorldExpansionPhase121To130 } from '../../game/systems121_130/worldExpansionPhase121To130';
import { inputHub } from '../../game/engine/inputHub';
import { MAIN_MENU_ART } from '../menus/startupAssets';
import {
  calculateMissionProgressPercent,
  getPlayableCampaignMission,
} from '../../game/missions/StoryCampaignEngine';
import {
  Stage8PlayOverlay,
  Stage8WalletBadge,
  useStage8Wallet,
} from './Stage8PlayHud';

export const GameHud: React.FC = () => {
  const screen = useGameStore((s) => s.screen);
  const activeModal = useGameStore((s) => s.activeModal);
  const selectedPlatform = useGameStore((s) => s.selectedPlatform);
  const showTouchControls = useGameStore((s) => s.showTouchControls);
  const hudScale = useGameStore((s) => s.hudScale);
  const reducedMotion = useGameStore((s) => s.reducedMotion);
  const highContrastHud = useGameStore((s) => s.highContrastHud);
  const showFpsCounter = useGameStore((s) => s.showFpsCounter);
  const worldDiagnostics = useGameStore((s) => s.worldDiagnostics);
  const showPhysicsDebug = useGameStore((s) => s.showPhysicsDebug);
  const physicsTelemetry = useGameStore((s) => s.physicsTelemetry);

  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const autoTimeCycle = useGameStore((s) => s.autoTimeCycle);
  const weather = useGameStore((s) => s.weather);
  const autoWeatherCycle = useGameStore((s) => s.autoWeatherCycle);
  const setTimeOfDay = useGameStore((s) => s.setTimeOfDay);
  const setAutoTimeCycle = useGameStore((s) => s.setAutoTimeCycle);
  const setWeather = useGameStore((s) => s.setWeather);
  const setAutoWeatherCycle = useGameStore((s) => s.setAutoWeatherCycle);
  const audioMuted = useGameStore((s) => s.audioMuted);
  const toggleAudioMute = useGameStore((s) => s.toggleAudioMute);
  const [stage8Wallet, setStage8Wallet] = useStage8Wallet();
  const [envMenuOpen, setEnvMenuOpen] = useState(false);
  const [medicalOpen, setMedicalOpen] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [wheelOpen, setWheelOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [radioOpen, setRadioOpen] = useState(false);
  const [garageOpen, setGarageOpen] = useState(false);
  const [dashTick, setDashTick] = useState(0);
  const [activeMedicalCount, setActiveMedicalCount] = useState(0);

  const credits = useGameStore((s) => s.credits);
  const bankBalance = useGameStore((s) => s.bankBalance);
  const playerHealth = useGameStore((s) => s.playerHealth);
  const currentDistrict = useGameStore((s) => s.currentDistrict);
  const insideBuildingName = useGameStore((s) => s.insideBuildingName);
  const wantedLevel = useGameStore((s) => s.wantedLevel);
  const wantedStatus = useGameStore((s) => s.wantedStatus);
  const wantedEvadeProgress = useGameStore((s) => s.wantedEvadeProgress);
  const wantedReason = useGameStore((s) => s.wantedReason);
  const activePursuitCruisers = useGameStore((s) => s.activePursuitCruisers);
  const wantedBustProgress = useGameStore((s) => s.wantedBustProgress);

  const activeMissionId = useGameStore((s) => s.activeMissionId);
  const activeStepIndex = useGameStore((s) => s.activeStepIndex);
  const activeMissionAccepted = useGameStore((s) => s.activeMissionAccepted);
  const campaign = useGameStore((s) => s.campaign);

  const playerPos = useGameStore((s) => s.playerPos);
  const inVehicle = useGameStore((s) => s.inVehicle);
  const speedKmh = useGameStore((s) => s.speedKmh);
  const activeCatalogVehicleId = useGameStore((s) => s.activeCatalogVehicleId);
  const vehicleAltitudeMeters = useGameStore((s) => s.vehicleAltitudeMeters);
  const vehicleSubmergeDepthMeters = useGameStore((s) => s.vehicleSubmergeDepthMeters);
  const vehicleAttachmentRatio = useGameStore((s) => s.vehicleAttachmentRatio);
  const vehicleFuelPercent = useGameStore((s) => s.vehicleFuelPercent);
  const cameraPerspective = useGameStore((s) => s.cameraPerspective);
  const headlightsOn = useGameStore((s) => s.headlightsOn);

  const interactionPrompt = useGameStore((s) => s.interactionPrompt);
  const nearbyMissionTriggerId = useGameStore((s) => s.nearbyMissionTriggerId);
  const nearbyShopName = useGameStore((s) => s.nearbyShopName);
  const buildingAccessMessage = useGameStore((s) => s.buildingAccessMessage);
  const activeDialogue = useGameStore((s) => s.activeDialogue);
  const activeConversationNpcId = useGameStore((s) => s.activeConversationNpcId);
  const characterTransitionBanner = useGameStore((s) => s.characterTransitionBanner);
  const missionBanner = useGameStore((s) => s.missionBanner);

  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const togglePause = useGameStore((s) => s.togglePause);
  const cycleCameraPerspective = useGameStore((s) => s.cycleCameraPerspective);
  const toggleHeadlights = useGameStore((s) => s.toggleHeadlights);
  const clearBanners = useGameStore((s) => s.clearBanners);
  const adjustVehicleControls = useGameStore((s) => s.adjustVehicleControls);
  const setActiveConversationNpcId = useGameStore((s) => s.setActiveConversationNpcId);
  const setActiveDialogue = useGameStore((s) => s.setActiveDialogue);
  const converseWithNpcOption = useGameStore((s) => s.converseWithNpcOption);
  const boardTransitBusToStop = useGameStore((s) => s.boardTransitBusToStop);
  const abandonActiveCampaignMission = useGameStore((s) => s.abandonActiveCampaignMission);
  const fastTravelTo = useGameStore((s) => s.fastTravelTo);
  const gpsDestination = useGameStore((s) => s.gpsDestination);
  const gpsRoute = useGameStore((s) => s.gpsRoute);
  const setGpsDestination = useGameStore((s) => s.setGpsDestination);

  const isMobileMode = selectedPlatform === 'mobile' || showTouchControls;

  // Desktop keyboard shortcut for World Map [M]
  useEffect(() => {
    if (screen !== 'playing' || isMobileMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (medicalOpen || phoneOpen || wheelOpen || inventoryOpen || skillsOpen || radioOpen || garageOpen) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return;
      if (e.code === 'KeyM') {
        e.preventDefault();
        setActiveModal(activeModal === 'map' ? 'none' : 'map');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, isMobileMode, activeModal, medicalOpen, phoneOpen, wheelOpen, inventoryOpen, skillsOpen, radioOpen, garageOpen, setActiveModal]);

  if (screen !== 'playing') return null;

  const panelSurface = highContrastHud
    ? 'bg-slate-950 border-white/55'
    : 'bg-[#0b101d]/92 border-white/15';
  const hudScaleClass =
    hudScale === 'compact'
      ? 'text-[11px]'
      : hudScale === 'large'
        ? 'text-[15px]'
        : 'text-xs';
  const animClass = reducedMotion ? '' : 'transition-colors';

  const mission =
    INITIAL_MISSIONS.find((m) => m.id === activeMissionId) || INITIAL_MISSIONS[0];
  const step = mission.steps[activeStepIndex] || mission.steps[0];

  const activeCampaignSession =
    campaign.activeSession && campaign.activeSession.status === 'in_progress'
      ? campaign.activeSession
      : null;
  const activeCampaignMission = activeCampaignSession
    ? getPlayableCampaignMission(activeCampaignSession.missionId)
    : null;
  const activeCampaignObjective =
    activeCampaignMission && activeCampaignSession
      ? activeCampaignMission.objectives[activeCampaignSession.currentObjectiveIndex] ||
        activeCampaignMission.objectives[0]
      : null;
  const campaignMissionProgressPct =
    activeCampaignMission && activeCampaignSession
      ? calculateMissionProgressPercent(
          activeCampaignSession.completedObjectiveIds.length,
          activeCampaignMission.objectives.length
        )
      : 0;

  const showObjectiveHud = Boolean(activeCampaignMission || activeMissionAccepted);
  const targetCoords = activeCampaignObjective
    ? activeCampaignObjective.coordinates
    : step.targetPos;
  const distToTargetMeters = Math.round(
    Math.hypot(targetCoords.x - playerPos.x, targetCoords.z - playerPos.z)
  );
  const formattedDistance =
    distToTargetMeters >= 1000
      ? `${(distToTargetMeters / 1000).toFixed(1)} km`
      : `${distToTargetMeters} m`;

  const activeCatalogVeh = getVehicleById(activeCatalogVehicleId);
  const totalWealth = credits + bankBalance;

  const exp121 = getWorldExpansionPhase121To130();
  exp121.loadFromLocalStorageOnce();
  void dashTick;
  const dashSettings = exp121.dashboard.getSettings();
  const dashCategory: DashboardVehicleCategory124 =
    activeCatalogVeh.physicsDomain === 'aircraft'
      ? 'aircraft'
      : activeCatalogVeh.physicsDomain === 'water_surface' || activeCatalogVeh.physicsDomain === 'submarine'
        ? 'boat'
        : activeCatalogVeh.category === 'G_MOTORCYCLES'
          ? 'motorcycle'
          : activeCatalogVeh.category === 'E_INDUSTRIAL'
            ? 'truck'
            : /bus/i.test(activeCatalogVeh.name)
              ? 'bus'
              : /police|ambulance|fire/i.test(activeCatalogVeh.name)
                ? 'emergency'
                : /van/i.test(activeCatalogVeh.name)
                  ? 'van'
                  : /suv|jeep|rover/i.test(activeCatalogVeh.name)
                    ? 'suv'
                    : /super|hyper|gt/i.test(activeCatalogVeh.name)
                      ? 'supercar'
                      : /sport|coupe/i.test(activeCatalogVeh.name)
                        ? 'sports'
                        : 'car';
  const isElectricVeh = /ev|electric|volt|cyber/i.test(activeCatalogVeh.name);
  const dashTelemetry = buildVehicleDashboardTelemetry124({
    category: dashCategory,
    speedKmh,
    isElectric: isElectricVeh,
    fuelPct: vehicleFuelPercent,
    batteryPct: isElectricVeh ? vehicleFuelPercent : undefined,
    altitudeM: vehicleAltitudeMeters,
    roadName: currentDistrict,
    navInstruction: gpsRoute?.nextTurnInstruction,
    etaMinutes: gpsRoute ? Math.ceil(gpsRoute.estimatedTravelSeconds / 60) : null,
    settings: dashSettings,
  });

  const clampedSpeed = Math.min(240, Math.max(0, speedKmh));
  const speedRatio = clampedSpeed / 240;
  const needleAngleDeg = -110 + speedRatio * 220;
  const currentGear = dashTelemetry.gearLabel;

  const activeCitizen = activeConversationNpcId
    ? VICE_BAY_CITIZENS.find((c) => c.id === activeConversationNpcId) ??
      VICE_BAY_DISTRICT_CITIZENS.find((c) => c.id === activeConversationNpcId) ??
      REAL_ESTATE_ECONOMY_NPCS.find((c) => c.id === activeConversationNpcId) ??
      null
    : null;
  const conversationOptions = activeCitizen ? getNPCConversationOptions(activeCitizen) : [];
  const isCelesteSpeaking = activeDialogue ? /celeste/i.test(activeDialogue.speaker) : false;

  const nearbyBusStop = !inVehicle
    ? VICE_BAY_BUS_STOPS.find(
        (stop) => Math.hypot(playerPos.x - stop.pos.x, playerPos.z - stop.pos.z) < 6.8
      ) ?? null
    : null;
  const busSchedule = nearbyBusStop ? getBusScheduleInfo(nearbyBusStop.id, timeOfDay) : null;

  const roundedHealth = Math.max(0, Math.min(100, Math.round(playerHealth)));

  return (
    <>
    <div
      className={`fixed inset-0 z-10 pointer-events-none select-none ${hudScaleClass}`}
      data-testid="game-hud-root"
      data-control-mode={isMobileMode ? 'mobile' : 'desktop'}
    >
      {/* ===================================================================== */}
      {/* TOP-LEFT: Pause, Settings, Cash, Health (+ optional FPS & active obj) */}
      {/* ===================================================================== */}
      <div className="absolute top-2.5 left-2.5 sm:top-4 sm:left-4 flex flex-col items-start gap-2 max-w-[calc(100vw-110px)] sm:max-w-none">
        <div
          className={`pointer-events-auto flex flex-wrap sm:flex-nowrap items-center gap-1 sm:gap-2 rounded-xl border px-1.5 sm:px-2.5 py-1 sm:py-1.5 shadow-xl ${panelSurface}`}
        >
          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-pause-btn"
            aria-label="Pause Game"
            title="Pause"
            onClick={(e) => {
              e.currentTarget.blur();
              togglePause();
            }}
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white/8 hover:bg-white/18 border border-white/15 flex items-center justify-center text-white cursor-pointer shrink-0 ${animClass}`}
          >
            <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-penthouse-btn"
            aria-label="Open Penthouse Path-Traced View"
            title="Penthouse View"
            onClick={(e) => {
              e.currentTarget.blur();
              setActiveModal('penthouse');
            }}
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-amber-500/15 hover:bg-amber-500/30 border border-amber-400/35 flex items-center justify-center text-amber-200 cursor-pointer shrink-0 ${animClass}`}
          >
            <Camera className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-color-grade-btn"
            aria-label="Compare Colour Grade Before and After"
            title="Colour Grade Compare (G)"
            onClick={(e) => {
              e.currentTarget.blur();
              toggleColorGradeCompareOverlay();
            }}
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white/8 hover:bg-amber-500/25 border border-white/15 hover:border-amber-400/40 flex items-center justify-center text-white cursor-pointer shrink-0 ${animClass}`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-settings-btn"
            aria-label="Open Settings"
            title="Settings"
            onClick={(e) => {
              e.currentTarget.blur();
              setActiveModal('settings');
            }}
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white/8 hover:bg-white/18 border border-white/15 flex items-center justify-center text-white cursor-pointer shrink-0 ${animClass}`}
          >
            <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-medical-btn"
            aria-label="Open Medical & Healthcare Panel"
            title="Medical Services"
            onClick={(e) => {
              e.currentTarget.blur();
              setEnvMenuOpen(false);
              setMedicalOpen((v) => !v);
            }}
            className={`relative w-7 h-7 sm:w-8 sm:h-8 rounded-lg border flex items-center justify-center cursor-pointer shrink-0 ${animClass} ${
              medicalOpen
                ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                : 'bg-white/8 hover:bg-emerald-500/20 border-white/15 hover:border-emerald-400/40 text-emerald-300'
            }`}
          >
            <Stethoscope className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            {activeMedicalCount > 0 && (
              <span
                data-testid="hud-medical-badge"
                className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-rose-500 text-white font-mono-tabular font-bold text-[9px] leading-none flex items-center justify-center border border-slate-950"
              >
                {activeMedicalCount > 9 ? '9+' : activeMedicalCount}
              </span>
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-phone-btn"
            aria-label="Open Smartphone"
            title="Smartphone"
            onClick={(e) => {
              e.currentTarget.blur();
              setEnvMenuOpen(false);
              setMedicalOpen(false);
              setWheelOpen(false);
              setInventoryOpen(false);
              setPhoneOpen((v) => !v);
            }}
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg border flex items-center justify-center cursor-pointer shrink-0 ${animClass} ${
              phoneOpen
                ? 'bg-sky-500/25 border-sky-400/60 text-sky-200'
                : 'bg-white/8 hover:bg-sky-500/20 border-white/15 hover:border-sky-400/40 text-sky-300'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-wheel-btn"
            aria-label="Open Character Wheel"
            title="Character Wheel"
            onClick={(e) => {
              e.currentTarget.blur();
              setEnvMenuOpen(false);
              setMedicalOpen(false);
              setPhoneOpen(false);
              setInventoryOpen(false);
              setWheelOpen((v) => !v);
            }}
            className={`hidden sm:flex w-7 h-7 sm:w-8 sm:h-8 rounded-lg border items-center justify-center cursor-pointer shrink-0 ${animClass} ${
              wheelOpen
                ? 'bg-cyan-500/25 border-cyan-400/60 text-cyan-200'
                : 'bg-white/8 hover:bg-cyan-500/20 border-white/15 hover:border-cyan-400/40 text-cyan-300'
            }`}
          >
            <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-inventory-btn"
            aria-label="Open Inventory"
            title="Inventory"
            onClick={(e) => {
              e.currentTarget.blur();
              setEnvMenuOpen(false);
              setMedicalOpen(false);
              setPhoneOpen(false);
              setWheelOpen(false);
              setSkillsOpen(false);
              setRadioOpen(false);
              setGarageOpen(false);
              setInventoryOpen((v) => !v);
            }}
            className={`hidden sm:flex w-7 h-7 sm:w-8 sm:h-8 rounded-lg border items-center justify-center cursor-pointer shrink-0 ${animClass} ${
              inventoryOpen
                ? 'bg-violet-500/25 border-violet-400/60 text-violet-200'
                : 'bg-white/8 hover:bg-violet-500/20 border-white/15 hover:border-violet-400/40 text-violet-300'
            }`}
          >
            <Backpack className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-skills-btn"
            aria-label="Open Skills and Progression"
            title="Skills"
            onClick={(e) => {
              e.currentTarget.blur();
              setEnvMenuOpen(false);
              setMedicalOpen(false);
              setPhoneOpen(false);
              setWheelOpen(false);
              setInventoryOpen(false);
              setRadioOpen(false);
              setGarageOpen(false);
              setSkillsOpen((v) => !v);
            }}
            className={`flex w-7 h-7 sm:w-8 sm:h-8 rounded-lg border items-center justify-center cursor-pointer shrink-0 ${animClass} ${
              skillsOpen
                ? 'bg-amber-500/25 border-amber-400/60 text-amber-200'
                : 'bg-white/8 hover:bg-amber-500/20 border-white/15 hover:border-amber-400/40 text-amber-300'
            }`}
          >
            <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-radio-btn"
            aria-label="Open Vehicle Radio"
            title="Radio"
            onClick={(e) => {
              e.currentTarget.blur();
              setEnvMenuOpen(false);
              setMedicalOpen(false);
              setPhoneOpen(false);
              setWheelOpen(false);
              setInventoryOpen(false);
              setSkillsOpen(false);
              setGarageOpen(false);
              setRadioOpen((v) => !v);
            }}
            className={`hidden sm:flex w-7 h-7 sm:w-8 sm:h-8 rounded-lg border items-center justify-center cursor-pointer shrink-0 ${animClass} ${
              radioOpen
                ? 'bg-sky-500/25 border-sky-400/60 text-sky-200'
                : 'bg-white/8 hover:bg-sky-500/20 border-white/15 hover:border-sky-400/40 text-sky-300'
            }`}
          >
            <Radio className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-garage-btn"
            aria-label="Open Garage Customisation"
            title="Garage"
            onClick={(e) => {
              e.currentTarget.blur();
              setEnvMenuOpen(false);
              setMedicalOpen(false);
              setPhoneOpen(false);
              setWheelOpen(false);
              setInventoryOpen(false);
              setSkillsOpen(false);
              setRadioOpen(false);
              setGarageOpen((v) => !v);
            }}
            className={`hidden sm:flex w-7 h-7 sm:w-8 sm:h-8 rounded-lg border items-center justify-center cursor-pointer shrink-0 ${animClass} ${
              garageOpen
                ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                : 'bg-white/8 hover:bg-emerald-500/20 border-white/15 hover:border-emerald-400/40 text-emerald-300'
            }`}
          >
            <Wrench className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          <span className="h-4 sm:h-5 w-px bg-white/20 shrink-0" aria-hidden="true" />

          <div
            className="flex items-center gap-1 sm:gap-1.5 pr-0.5 sm:pr-1 shrink-0"
            data-testid="hud-total-wealth"
          >
            <span className="w-4 h-4 sm:w-5 sm:h-5 rounded bg-emerald-500 text-slate-950 font-display font-black text-[10px] sm:text-xs flex items-center justify-center">
              $
            </span>
            <span className="font-mono-tabular font-semibold text-[11px] sm:text-sm text-white tracking-tight">
              {totalWealth.toLocaleString()}
            </span>
          </div>

          <Stage8WalletBadge wallet={stage8Wallet} />

          <span className="h-4 sm:h-5 w-px bg-white/20 shrink-0" aria-hidden="true" />

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0" title={`Health ${roundedHealth}%`}>
            <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400/30 shrink-0" />
            <div className="w-9 sm:w-16 h-1.5 sm:h-2 rounded-full bg-slate-800 border border-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-500 to-emerald-400"
                style={{ width: `${roundedHealth}%` }}
              />
            </div>
          </div>

          <span className="h-4 sm:h-5 w-px bg-white/20 shrink-0" aria-hidden="true" />

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-weather-time-btn"
            aria-label="Toggle Weather and Day-Night Controls"
            title="Weather & Time of Day"
            onClick={(e) => {
              e.currentTarget.blur();
              setEnvMenuOpen((v) => !v);
            }}
            className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[10px] sm:text-[11px] font-mono-tabular font-semibold cursor-pointer shrink-0 transition-colors ${
              envMenuOpen
                ? 'bg-sky-500/25 border-sky-400/60 text-sky-200'
                : 'bg-white/6 hover:bg-white/14 border-white/15 text-slate-100'
            }`}
          >
            {(() => {
              if (weather === 'storm') return <CloudLightning className="w-3.5 h-3.5 text-amber-300 shrink-0" />;
              if (weather === 'rain' || weather === 'heavy_rain') return <CloudRain className="w-3.5 h-3.5 text-sky-300 shrink-0" />;
              if (weather === 'fog') return <CloudFog className="w-3.5 h-3.5 text-slate-300 shrink-0" />;
              if (weather === 'cloudy' || weather === 'overcast') return <Cloud className="w-3.5 h-3.5 text-slate-300 shrink-0" />;
              if (weather === 'snow') return <Snowflake className="w-3.5 h-3.5 text-cyan-200 shrink-0" />;
              const h = ((timeOfDay % 24) + 24) % 24;
              if (h >= 5 && h < 7.5) return <Sunrise className="w-3.5 h-3.5 text-amber-300 shrink-0" />;
              if (h >= 17 && h < 19.5) return <Sunset className="w-3.5 h-3.5 text-orange-400 shrink-0" />;
              if (h >= 19.5 || h < 5) return <Moon className="w-3.5 h-3.5 text-indigo-300 shrink-0" />;
              return <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" />;
            })()}
            <span data-testid="hud-clock-text">
              {String(Math.floor(((timeOfDay % 24) + 24) % 24)).padStart(2, '0')}:
              {String(Math.floor((((timeOfDay % 24) + 24) % 1) * 60)).padStart(2, '0')}
            </span>
            <span className="hidden 2xl:inline uppercase text-[9px] text-slate-300" data-testid="hud-weather-text">
              {weather.replace('_', ' ')}
            </span>
            <span className="hidden sm:inline 2xl:hidden uppercase text-[9px] text-slate-300">
              {weather === 'clear'
                ? 'CLR'
                : weather === 'heavy_rain'
                  ? 'RAIN+'
                  : weather === 'overcast'
                    ? 'OVC'
                    : weather === 'cloudy'
                      ? 'CLD'
                      : weather === 'storm'
                        ? 'STRM'
                        : weather.slice(0, 4)}
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-rain-toggle-btn"
            aria-label={weather === 'rain' || weather === 'heavy_rain' || weather === 'storm' ? 'Turn off rain' : 'Turn on rain'}
            title="Toggle Rain (wet shiny roads)"
            onClick={(e) => {
              e.currentTarget.blur();
              const isRaining = weather === 'rain' || weather === 'heavy_rain' || weather === 'storm';
              setAutoWeatherCycle(false);
              setWeather(isRaining ? 'clear' : 'rain');
            }}
            className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] sm:text-[11px] font-semibold cursor-pointer shrink-0 transition-colors ${
              weather === 'rain' || weather === 'heavy_rain' || weather === 'storm'
                ? 'bg-sky-500/30 border-sky-400/70 text-sky-100'
                : 'bg-white/6 hover:bg-white/14 border-white/15 text-slate-200'
            }`}
          >
            <CloudRain className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Rain</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-mute-toggle-btn"
            aria-label={audioMuted ? 'Unmute audio' : 'Mute audio'}
            title="Mute / Unmute Sound (M)"
            onClick={(e) => {
              e.currentTarget.blur();
              toggleAudioMute();
            }}
            className={`flex items-center justify-center w-7 h-7 rounded-lg border cursor-pointer shrink-0 transition-colors ${
              audioMuted
                ? 'bg-rose-500/25 border-rose-400/60 text-rose-200'
                : 'bg-white/6 hover:bg-white/14 border-white/15 text-slate-200'
            }`}
          >
            {audioMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          {showFpsCounter && (
            <>
              <span className="h-4 sm:h-5 w-px bg-white/20 shrink-0" aria-hidden="true" />
              <span
                className="font-mono-tabular font-bold text-[10px] sm:text-[11px] text-emerald-300 shrink-0"
                data-testid="hud-fps-counter"
              >
                {worldDiagnostics.fps} FPS
              </span>
            </>
          )}
        </div>

        {/* Compact Quick Weather & Day-Night Cycle Popover */}
        {envMenuOpen && (
          <div
            data-testid="hud-weather-popover"
            className={`pointer-events-auto rounded-xl border p-2.5 shadow-2xl w-[264px] space-y-2 ${panelSurface}`}
          >
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-[10px] uppercase tracking-wider text-sky-300">
                Vice Bay Weather & Time
              </span>
              <button
                type="button"
                aria-label="Close Weather Controls"
                onClick={() => setEnvMenuOpen(false)}
                className="w-5 h-5 rounded bg-white/8 hover:bg-white/15 flex items-center justify-center text-slate-300 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1">
              {(['clear', 'overcast', 'fog', 'rain', 'heavy_rain', 'storm'] as WeatherState[]).map((w) => (
                <button
                  key={w}
                  type="button"
                  data-testid={`hud-quick-weather-${w}`}
                  onClick={() => setWeather(w)}
                  className={`py-1 px-1 rounded text-[9px] font-display font-bold uppercase cursor-pointer border transition-colors ${
                    weather === w
                      ? 'bg-sky-500 border-sky-300 text-slate-950'
                      : 'bg-slate-900/90 hover:bg-slate-800 border-slate-700/80 text-slate-200'
                  }`}
                >
                  {w.replace('_', ' ')}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-4 gap-1">
              {[
                { label: 'Dawn', hour: 6 },
                { label: 'Noon', hour: 12 },
                { label: 'Sunset', hour: 18 },
                { label: 'Night', hour: 22.5 },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  data-testid={`hud-quick-time-${p.label.toLowerCase()}`}
                  onClick={() => setTimeOfDay(p.hour)}
                  className="py-1 rounded bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-[9px] font-mono-tabular text-slate-200 cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-white/10">
              <button
                type="button"
                data-testid="hud-quick-auto-weather"
                onClick={() => setAutoWeatherCycle(!autoWeatherCycle)}
                className={`py-1 rounded text-[9px] font-mono-tabular font-bold border cursor-pointer ${
                  autoWeatherCycle
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                    : 'bg-slate-900 border-slate-700 text-slate-400'
                }`}
              >
                Auto Weather: {autoWeatherCycle ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                data-testid="hud-quick-auto-time"
                onClick={() => setAutoTimeCycle(!autoTimeCycle)}
                className={`py-1 rounded text-[9px] font-mono-tabular font-bold border cursor-pointer ${
                  autoTimeCycle
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                    : 'bg-slate-900 border-slate-700 text-slate-400'
                }`}
              >
                Day/Night: {autoTimeCycle ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
        )}

        {/* Phase 35 Minimal Contextual GPS Strip — ONLY visible when an active GPS destination is set */}
        {gpsDestination && gpsRoute && (
          <div
            className={`pointer-events-auto flex items-center gap-2 rounded-xl border border-fuchsia-400/55 px-2.5 py-1.5 shadow-xl max-w-[310px] ${panelSurface}`}
            data-testid="hud-gps-navigation-strip"
          >
            <Navigation className="w-3.5 h-3.5 text-fuchsia-300 shrink-0" />
            <div className="min-w-0 flex-1 leading-tight">
              <div className="text-[11px] font-display font-semibold text-white truncate">
                {gpsRoute.nextTurnInstruction}
              </div>
              <div className="text-[10px] font-mono-tabular text-fuchsia-200/90 flex items-center gap-2">
                <span>
                  {gpsRoute.totalDistanceMeters >= 1000
                    ? `${(gpsRoute.totalDistanceMeters / 1000).toFixed(1)} km`
                    : `${gpsRoute.totalDistanceMeters} m`}
                </span>
                <span>·</span>
                <span>
                  ETA {Math.max(1, Math.round(gpsRoute.estimatedTravelSeconds / 60))}m
                </span>
                <span>·</span>
                <span className="uppercase">{gpsRoute.mode}</span>
              </div>
            </div>
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-gps-cancel-btn"
              aria-label="Cancel GPS Navigation"
              title="Cancel GPS"
              onClick={(e) => {
                e.currentTarget.blur();
                setGpsDestination(null);
              }}
              className="w-6 h-6 rounded-md bg-white/8 hover:bg-rose-500/35 border border-white/15 flex items-center justify-center text-slate-200 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Active Objective Badge — Strictly gated until a mission is accepted */}
        {showObjectiveHud && (
          <div
            className={`pointer-events-auto min-w-[210px] max-w-[295px] rounded-xl border px-3 py-2 shadow-xl ${panelSurface}`}
            data-testid="hud-mission-card"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  aria-hidden="true"
                  className="inline-block w-2 h-2 rotate-45 bg-fuchsia-400 shrink-0"
                />
                <span className="font-display font-semibold text-[11px] tracking-wide text-fuchsia-300 truncate">
                  {activeCampaignMission ? activeCampaignMission.title : mission.title}
                </span>
              </div>
              {activeCampaignMission && (
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Abandon active mission"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    abandonActiveCampaignMission();
                  }}
                  className="text-slate-400 hover:text-rose-300 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="mt-1 font-display font-semibold text-xs sm:text-[13px] text-white leading-snug">
              {activeCampaignObjective ? activeCampaignObjective.title : step.title}
            </div>

            {activeCampaignMission && activeCampaignSession && (
              <div className="mt-1.5 space-y-1">
                <div className="flex items-center justify-between text-[10px] font-mono-tabular text-slate-300">
                  <span>
                    Step {activeCampaignSession.currentObjectiveIndex + 1}/
                    {activeCampaignMission.objectives.length} · {campaignMissionProgressPct}%
                  </span>
                  {activeCampaignSession.timeRemainingSec !== null && (
                    <span className="text-amber-300 font-bold">
                      {Math.floor(activeCampaignSession.timeRemainingSec / 60)}:
                      {String(Math.floor(activeCampaignSession.timeRemainingSec % 60)).padStart(2, '0')}
                    </span>
                  )}
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 to-fuchsia-400"
                    style={{ width: `${Math.max(8, campaignMissionProgressPct)}%` }}
                  />
                </div>
              </div>
            )}

            <div
              className="mt-1.5 flex items-center justify-between gap-2 text-[11px] font-mono-tabular"
              data-testid="hud-gps-guidance"
            >
              <div className="flex items-center gap-1 text-amber-300 font-semibold">
                <MapPin className="w-3 h-3 shrink-0" />
                <span>{formattedDistance}</span>
              </div>
              {activeCampaignObjective && (
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="hud-travel-to-objective-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    fastTravelTo(
                      activeCampaignObjective.coordinates.x,
                      activeCampaignObjective.coordinates.z,
                      false
                    );
                  }}
                  className="rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-sky-200 text-[10px] font-bold py-0.5 px-2 cursor-pointer"
                >
                  Travel
                </button>
              )}
            </div>
          </div>
        )}

        {/* Developer Physics Telemetry Panel (Only when toggled via F3) */}
        {showPhysicsDebug && physicsTelemetry && (
          <div
            className="pointer-events-auto bg-slate-950/94 border border-sky-500/55 rounded-xl px-3 py-2 shadow-2xl text-[10px] font-mono-tabular text-slate-200 space-y-1 w-[245px]"
            data-testid="physics-debug-panel"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-1">
              <span className="text-sky-400 font-bold uppercase">DIAGNOSTICS (F3)</span>
              <span className="text-emerald-400">{worldDiagnostics.fps} FPS</span>
            </div>
            <div>
              Coords: ({Math.round(playerPos.x)}, {playerPos.y.toFixed(1)}, {Math.round(playerPos.z)}) m
            </div>
            <div>
              Chunks: {worldDiagnostics.loadedChunksCount} · Draw Calls: {worldDiagnostics.drawCalls}
            </div>
            <div>
              Surface: {physicsTelemetry.surfaceType} · Grip {physicsTelemetry.surfaceGrip.toFixed(2)}
            </div>
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* TOP-RIGHT: Compact Circular Minimap & Current Location Label          */}
      {/* ===================================================================== */}
      <div className="absolute top-2.5 right-2.5 sm:top-4 sm:right-4 flex flex-col items-end sm:items-center gap-1 sm:gap-1.5">
        <div className="pointer-events-auto">
          <Minimap />
        </div>
        <div
          className={`px-2 sm:px-2.5 py-0.5 rounded-md border text-[9px] sm:text-[10px] font-display font-semibold text-slate-200 max-w-[110px] sm:max-w-[195px] truncate shadow ${panelSurface}`}
          data-testid="hud-location-label"
        >
          {insideBuildingName || currentDistrict}
        </div>
        {(wantedLevel > 0 || wantedStatus === 'busted') && (
          <div
            data-testid="hud-wanted-panel"
            className={`pointer-events-none flex flex-col gap-1 px-2.5 py-1.5 rounded-lg border shadow-xl min-w-[140px] sm:min-w-[178px] backdrop-blur-md transition-colors ${
              wantedStatus === 'busted'
                ? 'bg-red-950/90 border-red-400/80'
                : wantedStatus === 'pursuing'
                  ? 'bg-slate-950/85 border-amber-400/70'
                  : 'bg-slate-950/85 border-sky-400/60'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-0.5" aria-label={`Wanted level ${wantedLevel} of 5`}>
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= wantedLevel;
                  return (
                    <Star
                      key={star}
                      className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                        active
                          ? wantedStatus === 'busted'
                            ? 'fill-red-400 text-red-200'
                            : wantedStatus === 'pursuing'
                              ? 'fill-amber-400 text-amber-200 animate-pulse'
                              : 'fill-sky-300 text-sky-100 animate-pulse'
                          : 'text-slate-600'
                      }`}
                    />
                  );
                })}
              </div>
              <span
                className={`text-[9px] font-display font-black tracking-wider uppercase ${
                  wantedStatus === 'busted'
                    ? 'text-red-300'
                    : wantedStatus === 'pursuing'
                      ? 'text-amber-300'
                      : 'text-sky-300'
                }`}
              >
                {wantedStatus === 'busted'
                  ? 'BUSTED'
                  : wantedStatus === 'pursuing'
                    ? 'PURSUIT'
                    : wantedStatus === 'searching'
                      ? 'SEARCH'
                      : 'EVADING'}
              </span>
            </div>
            <div className="flex items-center justify-between text-[8px] sm:text-[9px] font-mono-tabular text-slate-300">
              <span className="flex items-center gap-1 truncate max-w-[105px]">
                <ShieldAlert className="w-2.5 h-2.5 shrink-0 text-red-400" />
                {wantedReason || 'WANTED'}
              </span>
              {activePursuitCruisers > 0 && (
                <span className="text-slate-400 shrink-0">
                  {activePursuitCruisers} {activePursuitCruisers === 1 ? 'UNIT' : 'UNITS'}
                </span>
              )}
            </div>
            {(wantedStatus === 'searching' || wantedStatus === 'evading') && (
              <div className="h-1 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-sky-400 transition-all duration-200"
                  style={{ width: `${Math.round(wantedEvadeProgress * 100)}%` }}
                />
              </div>
            )}
            {wantedStatus === 'pursuing' && wantedBustProgress > 0.05 && (
              <div className="h-1 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-red-500 transition-all duration-150"
                  style={{ width: `${Math.round(wantedBustProgress * 100)}%` }}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* CENTER NOTIFICATION BANNER                                            */}
      {/* ===================================================================== */}
      {(characterTransitionBanner || missionBanner) && (
        <div className="absolute top-[124px] sm:top-[74px] left-1/2 -translate-x-1/2 pointer-events-auto max-w-[calc(100vw-24px)] sm:max-w-[440px] z-20">
          <button
            type="button"
            onClick={clearBanners}
            className="bg-[#0d1120]/95 border border-violet-400/60 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-xl shadow-2xl text-center cursor-pointer"
          >
            <div className="font-display font-bold text-[11px] sm:text-[13px] tracking-wider text-violet-200 leading-snug">
              {characterTransitionBanner || missionBanner}
            </div>
          </button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* BOTTOM-LEFT: Contextual Prompt + Organic NPC Dialogue (Only Active)   */}
      {/* ===================================================================== */}
      <div
        className={`absolute bottom-3 left-3 sm:bottom-4 sm:left-4 flex flex-col gap-2 max-w-[calc(100vw-24px)] sm:max-w-[385px] ${
          isMobileMode ? (inVehicle ? 'mb-36 sm:mb-40' : 'mb-32 sm:mb-36') : ''
        }`}
      >
        {buildingAccessMessage && (
          <div
            className={`pointer-events-auto rounded-lg border px-3 py-1.5 shadow-lg text-xs font-mono-tabular text-slate-200 ${panelSurface}`}
            data-testid="building-access-notice"
          >
            {buildingAccessMessage}
          </div>
        )}

        {nearbyBusStop && busSchedule && (
          <div
            className="pointer-events-auto bg-[#0d1120]/94 border border-sky-400/60 rounded-lg p-2.5 shadow-xl space-y-1.5"
            data-testid="hud-bus-transit-card"
          >
            <div className="flex items-center justify-between text-[11px] font-display font-bold text-sky-300">
              <span className="flex items-center gap-1.5">
                <Bus className="w-3.5 h-3.5 text-sky-400" />
                {busSchedule.routeCode} · {nearbyBusStop.name}
              </span>
              <span className="font-mono-tabular text-[10px] text-emerald-300">
                ETA {busSchedule.nextArrivalMinutes}m
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1">
              {VICE_BAY_BUS_STOPS.filter((s) => s.id !== nearbyBusStop.id).map((stop) => (
                <button
                  key={stop.id}
                  type="button"
                  data-testid={`bus-board-btn-${stop.id}`}
                  onClick={() => boardTransitBusToStop(stop.id)}
                  className="px-2 py-1 rounded bg-sky-500/20 hover:bg-sky-500/40 border border-sky-400/40 text-left text-[10px] font-display text-sky-100 cursor-pointer truncate"
                >
                  {stop.name.replace('Transit ', '')} ($5)
                </button>
              ))}
            </div>
          </div>
        )}

        {interactionPrompt && (
          <div
            className="pointer-events-auto bg-[#0d1120]/94 border border-violet-400/65 rounded-xl px-3 py-2 shadow-xl flex items-center justify-between gap-2.5"
            data-testid="interaction-prompt-banner"
          >
            <span className="text-xs font-medium text-violet-100 truncate">
              {interactionPrompt}
            </span>
            <button
              type="button"
              data-testid="interaction-action-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                inputHub.triggerVirtualKey('KeyE');
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-violet-500 hover:bg-violet-400 text-white font-display font-bold text-xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>
                {nearbyShopName
                  ? 'Browse'
                  : nearbyMissionTriggerId
                    ? 'Accept'
                    : inVehicle
                      ? 'Exit'
                      : 'Interact'}
              </span>
              {!isMobileMode && (
                <kbd className="px-1 py-0.5 rounded bg-slate-950/70 text-[10px] font-mono-tabular">
                  E
                </kbd>
              )}
            </button>
          </div>
        )}

        {/* Active Conversation Card — Shown ONLY during active NPC dialogue */}
        {activeDialogue && (
          <div
            className={`pointer-events-auto flex flex-col gap-2 rounded-xl border p-3 shadow-2xl ${panelSurface}`}
            data-testid="hud-dialogue-card"
          >
            <div className="flex items-start gap-3">
              <div
                role="img"
                aria-label={activeDialogue.speaker}
                className="relative w-11 h-11 rounded-md overflow-hidden border border-violet-400/55 bg-slate-900 shrink-0"
                style={{
                  backgroundImage: `url(${MAIN_MENU_ART})`,
                  backgroundSize: '820%',
                  backgroundPosition: isCelesteSpeaking ? '72.5% 23%' : '61.5% 17.5%',
                  backgroundRepeat: 'no-repeat',
                }}
              />

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div
                    className="font-display font-semibold text-xs sm:text-sm text-[#c084fc] leading-tight truncate"
                    data-testid="hud-active-character"
                  >
                    {activeDialogue.speaker}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-testid="hud-open-npc-chat-btn"
                      onClick={() => setActiveModal('npc_chat')}
                      className="text-[10px] font-mono-tabular text-sky-300 hover:text-sky-200 cursor-pointer"
                    >
                      Chat
                    </button>
                    <button
                      type="button"
                      data-testid="hud-close-dialogue-btn"
                      onClick={() => {
                        setActiveConversationNpcId(null);
                        setActiveDialogue(null);
                      }}
                      className="text-[10px] font-mono-tabular text-slate-400 hover:text-white cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>
                <div className="mt-0.5 text-xs sm:text-[13px] text-white leading-snug">
                  {activeDialogue.line}
                </div>
              </div>
            </div>

            {activeCitizen && conversationOptions.length > 0 && (
              <div
                className="pt-2 border-t border-white/10 space-y-1.5"
                data-testid="hud-npc-conversation-options"
              >
                <div className="flex items-center justify-between text-[10px] font-mono-tabular text-violet-300/90">
                  <span className="flex items-center gap-1">
                    <MessageSquare className="w-3 h-3 text-violet-400" />
                    {activeCitizen.occupation}
                  </span>
                  <span>{activeCitizen.personality}</span>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {conversationOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`npc-chat-opt-${opt.topic}`}
                      onClick={() => converseWithNpcOption(activeCitizen.id, opt.id)}
                      className="px-2 py-1 rounded bg-violet-500/20 hover:bg-violet-500/40 border border-violet-400/40 text-left text-[10px] font-display font-medium text-violet-100 cursor-pointer truncate"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* BOTTOM-RIGHT: Clean Speedometer Gauge ONLY while driving              */}
      {/* ===================================================================== */}
      {inVehicle && (
        <div
          className={`pointer-events-auto flex items-center gap-3 rounded-2xl border px-3 py-2 shadow-2xl ${panelSurface} ${
            isMobileMode
              ? 'fixed bottom-[172px] sm:bottom-44 right-2.5 sm:right-3 scale-[0.82] sm:scale-90 origin-bottom-right'
              : 'fixed bottom-4 right-4'
          }`}
          data-testid="vehicle-speedometer-gauge"
        >
          <div className="w-24 flex flex-col items-center justify-center">
            <svg viewBox="0 0 120 62" className="w-full h-11 overflow-hidden">
              <path
                d="M 14 55 A 46 46 0 0 1 106 55"
                fill="none"
                stroke="#1e293b"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <path
                d="M 14 55 A 46 46 0 0 1 106 55"
                fill="none"
                stroke="#a855f7"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray="145"
                strokeDashoffset={145 - 145 * speedRatio}
              />
              <g transform={`translate(60, 55) rotate(${needleAngleDeg})`}>
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="-36"
                  stroke="#e879f9"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
                <circle cx="0" cy="0" r="4" fill="#f8fafc" />
              </g>
            </svg>
            <div className="flex items-baseline justify-center gap-1 mt-1.5">
              <span className="font-mono-tabular font-black text-lg text-white leading-none">
                {dashTelemetry.displaySpeed}
              </span>
              <button
                type="button"
                data-testid="dash-unit-toggle"
                onClick={(e) => {
                  e.currentTarget.blur();
                  exp121.dashboard.toggleSpeedUnit();
                  exp121.saveToLocalStorage();
                  setDashTick((t) => t + 1);
                }}
                title="Toggle KM/H or MPH"
                className="text-[9px] font-mono-tabular text-sky-300 hover:text-sky-200 uppercase cursor-pointer underline decoration-dotted"
              >
                {dashTelemetry.speedUnit === 'MPH' ? 'mph' : 'km/h'}
              </button>
              <span className="px-1 rounded bg-violet-500/25 border border-violet-400/50 text-[9px] font-mono-tabular font-bold text-violet-200">
                {currentGear}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-1 border-l border-white/15 pl-3">
            <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular text-sky-300 font-semibold">
              <span>
                {dashTelemetry.isElectric
                  ? `EV ${Math.round(dashTelemetry.batteryPct ?? 0)}%`
                  : `Fuel ${Math.round(dashTelemetry.fuelPct ?? vehicleFuelPercent)}%`}
              </span>
              {dashTelemetry.showRpm && (
                <span className="text-slate-400">{Math.round(dashTelemetry.rpm)} rpm</span>
              )}
            </div>
            <div className="text-[9px] font-mono-tabular text-slate-400 truncate max-w-[140px]">
              {dashTelemetry.roadName} · {dashTelemetry.estimatedRangeKm} km
            </div>
            {dashTelemetry.warnings.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {dashTelemetry.warnings.slice(0, 2).map((w) => (
                  <span
                    key={w.id}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-mono-tabular font-semibold ${
                      w.severity === 'red'
                        ? 'bg-rose-500/25 text-rose-200 border border-rose-400/40'
                        : 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                    }`}
                  >
                    {w.label}
                  </span>
                ))}
              </div>
            )}
            <div className="flex items-center gap-1">
              <button
                type="button"
                data-testid="dash-open-radio-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setRadioOpen(true);
                }}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900 border border-white/15 text-[9px] font-display font-semibold text-sky-300 hover:border-sky-400 cursor-pointer"
              >
                <Radio className="w-2.5 h-2.5" />
                Radio
              </button>
              <button
                type="button"
                data-testid="dash-open-garage-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setGarageOpen(true);
                }}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900 border border-white/15 text-[9px] font-display font-semibold text-emerald-300 hover:border-emerald-400 cursor-pointer"
              >
                <Wrench className="w-2.5 h-2.5" />
                Garage
              </button>
            </div>

            {activeCatalogVeh.physicsDomain === 'aircraft' && (
              <div className="flex items-center gap-1 text-[10px] font-mono-tabular text-amber-300">
                <span>Alt {Math.round(vehicleAltitudeMeters)}m</span>
                <button
                  type="button"
                  onClick={() => adjustVehicleControls(15, 0)}
                  className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={() => adjustVehicleControls(-15, 0)}
                  className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                >
                  -
                </button>
              </div>
            )}

            {activeCatalogVeh.physicsDomain === 'submarine' && (
              <div className="flex items-center gap-1 text-[10px] font-mono-tabular text-cyan-300">
                <span>Depth -{Math.round(vehicleSubmergeDepthMeters)}m</span>
                <button
                  type="button"
                  onClick={() => adjustVehicleControls(-20, 0)}
                  className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                >
                  Dive
                </button>
                <button
                  type="button"
                  onClick={() => adjustVehicleControls(20, 0)}
                  className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                >
                  Surf
                </button>
              </div>
            )}

            {activeCatalogVeh.attachmentType && activeCatalogVeh.attachmentType !== 'none' && (
              <div className="flex items-center gap-1 text-[10px] font-mono-tabular text-amber-300">
                <span>Rig {Math.round(vehicleAttachmentRatio * 100)}%</span>
                <button
                  type="button"
                  onClick={() => adjustVehicleControls(0, 0.25)}
                  className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                >
                  Lift
                </button>
                <button
                  type="button"
                  onClick={() => adjustVehicleControls(0, -0.25)}
                  className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                >
                  Lower
                </button>
              </div>
            )}

            {!isMobileMode && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  data-testid="hud-vehicle-camera-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    cycleCameraPerspective();
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-900 border border-white/15 text-[10px] font-display font-semibold text-slate-200 hover:border-violet-400 whitespace-nowrap cursor-pointer"
                >
                  <Camera className="w-3 h-3" />
                  <span>{cameraPerspective.toUpperCase()}</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    toggleHeadlights();
                  }}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-display font-semibold whitespace-nowrap cursor-pointer ${
                    headlightsOn
                      ? 'bg-amber-500/20 border-amber-400/60 text-amber-300'
                      : 'bg-slate-900 border-white/15 text-slate-400'
                  }`}
                >
                  <Lightbulb className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

    </div>

      <MedicalHudPanel
        open={medicalOpen}
        onClose={() => setMedicalOpen(false)}
        onActiveCountChange={setActiveMedicalCount}
      />

      <SmartphoneHudModal
        open={phoneOpen}
        onClose={() => setPhoneOpen(false)}
        onOpenInventory={() => setInventoryOpen(true)}
        onOpenMedical={() => setMedicalOpen(true)}
        onOpenWheel={() => setWheelOpen(true)}
      />

      <CharacterWheelModal
        open={wheelOpen}
        onClose={() => setWheelOpen(false)}
        onOpenPhone={() => setPhoneOpen(true)}
        onOpenInventory={() => setInventoryOpen(true)}
        onOpenMedical={() => setMedicalOpen(true)}
      />

      <InventoryHudModal
        open={inventoryOpen}
        onClose={() => setInventoryOpen(false)}
      />

      <CharacterSkillsModal
        open={skillsOpen}
        onClose={() => setSkillsOpen(false)}
      />

      <VehicleRadioModal
        open={radioOpen}
        inVehicle={inVehicle}
        onClose={() => setRadioOpen(false)}
      />

      <GarageCustomisationModal
        open={garageOpen}
        onClose={() => setGarageOpen(false)}
      />
      <Stage8PlayOverlay wallet={stage8Wallet} onWalletChange={setStage8Wallet} />
      <ColorGradeCompareOverlay />
    </>
  );
};
