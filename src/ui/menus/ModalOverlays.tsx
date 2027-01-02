import React, { useEffect, useState } from 'react';
import { MissionModalSubTab, useGameStore } from '../../stores/useGameStore';
import { MissionHistory } from '../missions/MissionHistory';
import { ViceBayChecklistPanel } from '../missions/ViceBayChecklistPanel';
import { UrbanverseWorldMap } from '../map/UrbanverseWorldMap';
import { LawEnforcementModal } from './LawEnforcementModal';
import { CharacterCustomisationModal } from './CharacterCustomisationModal';
import { NpcConversationModal } from './NpcConversationModal';
import { PenthouseViewModal } from './PenthouseViewModal';
import { WorldEconomyHubPanel } from './WorldEconomyHubPanel';
import {
  GARAGE_VEHICLES,
  VICE_BAY_BUILDINGS,
  TOTAL_ISLAND_POPULATION,
} from '../../game/world/cities/worldData';
import { INITIAL_MISSIONS } from '../../game/missions/missionDefinitions';
import {
  VICE_BAY_CITIZENS,
  REAL_ESTATE_ECONOMY_NPCS,
  getActiveScheduleSlot,
  getNPCConversationOptions,
  getNPCSimulationLevel,
} from '../../game/npcs/NPCSystem';
import {
  NAMED_STORY_CAST,
  getCitizenById,
  getSpatialSimulationTelemetry,
  speakCitizenVoiceLine,
} from '../../game/npcs/PopulationSimulator';
import {
  VEHICLE_CATALOG,
  TOTAL_VEHICLE_COUNT,
  VehicleCategoryCode,
  getVehicleById,
} from '../../game/vehicles/vehicleCatalog';
import {
  PERFORMANCE_UPGRADE_STAGES,
  SHOWROOM_DISPLAY_BAYS,
  VEHICLE_PAINT_SWATCHES,
  VEHICLE_WHEEL_OPTIONS,
  calculateVehicleRepairCost,
  createDefaultCustomization,
  getCustomizedVehicleEffectiveStats,
  getIslandTransportOptions,
} from '../../game/vehicles/vehicleEcosystem';
import {
  MAINTENANCE_SERVICE_CATALOG,
  PAINT_FINISH_OPTIONS,
  REPAIR_WORKSHOPS,
  calculateServiceQuote,
} from '../../game/vehicles/vehicleConditionAndCustomisation';
import { soundEngine } from '../../game/audio/soundEngine';
import { themeMusicPlayer } from '../../game/audio/themeMusicPlayer';
import {
  ALL_1200_MISSIONS,
  TOTAL_MISSION_DATABASE_COUNT,
  TEN_STORY_CHAPTERS,
  CATEGORY_QUOTAS,
  MissionCategoryCode,
} from '../../game/missions/MissionDatabase';
import {
  CELESTE_CAREER_MILESTONES,
  CampaignMissionCategory,
  PLAYABLE_STORY_MISSIONS,
  STORY_CHARACTER_PROFILES,
  calculateChapterProgressSummary,
  evaluateAll16CampaignEndings,
  evaluateMissionPrerequisites,
  getMissionStateForPlayer,
} from '../../game/missions/StoryCampaignEngine';
import {
  HONEST_JOBS_CATALOG,
  LEGITIMATE_BUSINESS_CATALOG,
  calculateDailyNetBusinessIncome,
} from '../../game/economy/EconomyManager';
import {
  BusinessOpeningHoursMode,
  INTERIOR_FURNITURE_CATALOG,
  PHASE6_PROPERTY_DATABASE,
  PropertyCategory,
  REAL_ESTATE_TENANT_NPCS,
  REQUIRED_11_PROPERTY_CATEGORIES,
  RESIDENCE_STORAGE_ITEMS,
  RESIDENCE_WARDROBE_OUTFITS,
  calculateCommercialProfitAndLoss,
  calculatePropertyResaleValue,
  createDefaultCommercialOperation,
  createDefaultInteriorCustomization,
  filterWorldProperties,
} from '../../game/economy/PropertySystem';
import { IslandZoneId } from '../../game/world/cities/worldData';
import {
  SHOP_CATALOG,
  VICE_BAY_SHOP_ZONES,
  isShopOpenAtHour,
} from '../../game/shops/shopCatalog';
import { firebaseManager } from '../../services/FirebaseManager';
import {
  DeviceDetectionMode,
  GraphicsPreset,
  HudScale,
  PlatformMode,
  SeasonState,
  WeatherState,
} from '../../types/game';

export const ModalOverlays: React.FC = () => {
  const screen = useGameStore((s) => s.screen);
  const selectedPlatform = useGameStore((s) => s.selectedPlatform);
  const selectPlatform = useGameStore((s) => s.selectPlatform);
  const activeModal = useGameStore((s) => s.activeModal);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const openMissionsModalAtTab = useGameStore((s) => s.openMissionsModalAtTab);
  const togglePause = useGameStore((s) => s.togglePause);
  const setScreen = useGameStore((s) => s.setScreen);
  const saveGameToStorage = useGameStore((s) => s.saveGameToStorage);
  const loadGameFromStorage = useGameStore((s) => s.loadGameFromStorage);

  const authUserUid = useGameStore((s) => s.authUserUid);
  const authUserEmail = useGameStore((s) => s.authUserEmail);
  const authDisplayName = useGameStore((s) => s.authDisplayName);
  const saveStatus = useGameStore((s) => s.saveStatus);
  const saveRevision = useGameStore((s) => s.saveRevision);
  const unlockedBuildingIds = useGameStore((s) => s.unlockedBuildingIds);
  const playerPos = useGameStore((s) => s.playerPos);
  const converseWithNpcOption = useGameStore((s) => s.converseWithNpcOption);

  const credits = useGameStore((s) => s.credits);
  const bankBalance = useGameStore((s) => s.bankBalance);
  const financialLedger = useGameStore((s) => s.financialLedger);
  const appliedJobIds = useGameStore((s) => s.appliedJobIds);
  const activeJobId = useGameStore((s) => s.activeJobId);
  const ownedBusinessIds = useGameStore((s) => s.ownedBusinessIds);
  const ownedPropertyIds = useGameStore((s) => s.ownedPropertyIds);
  const viewedPropertyIds = useGameStore((s) => s.viewedPropertyIds);
  const preferredResidenceId = useGameStore((s) => s.preferredResidenceId);
  const propertyPurchaseHistory = useGameStore((s) => s.propertyPurchaseHistory);
  const propertyInteriorCustomizations = useGameStore((s) => s.propertyInteriorCustomizations);
  const rentalAgreements = useGameStore((s) => s.rentalAgreements);
  const commercialOperations = useGameStore((s) => s.commercialOperations);
  const activeOutfitId = useGameStore((s) => s.activeOutfitId);
  const storedPersonalItemIds = useGameStore((s) => s.storedPersonalItemIds);
  const economicDayNumber = useGameStore((s) => s.economicDayNumber);
  const lastEconomicSettlementDay = useGameStore((s) => s.lastEconomicSettlementDay);
  const depositToBank = useGameStore((s) => s.depositToBank);
  const withdrawFromBank = useGameStore((s) => s.withdrawFromBank);
  const applyForJob = useGameStore((s) => s.applyForJob);
  const completeHonestJobShift = useGameStore((s) => s.completeHonestJobShift);
  const buyBusiness = useGameStore((s) => s.buyBusiness);
  const collectBusinessDividends = useGameStore((s) => s.collectBusinessDividends);
  const visitPropertyForViewing = useGameStore((s) => s.visitPropertyForViewing);
  const purchasePropertyPhase6 = useGameStore((s) => s.purchasePropertyPhase6);
  const sellPropertyPhase6 = useGameStore((s) => s.sellPropertyPhase6);
  const setPreferredResidence = useGameStore((s) => s.setPreferredResidence);
  const enterOwnedResidence = useGameStore((s) => s.enterOwnedResidence);
  const sleepAtResidence = useGameStore((s) => s.sleepAtResidence);
  const equipResidenceOutfit = useGameStore((s) => s.equipResidenceOutfit);
  const toggleStorePersonalItem = useGameStore((s) => s.toggleStorePersonalItem);
  const customizePropertyInterior = useGameStore((s) => s.customizePropertyInterior);
  const assignTenantToProperty = useGameStore((s) => s.assignTenantToProperty);
  const terminateRentalAgreement = useGameStore((s) => s.terminateRentalAgreement);
  const signPlayerRentalAgreement = useGameStore((s) => s.signPlayerRentalAgreement);
  const updateCommercialOperation = useGameStore((s) => s.updateCommercialOperation);
  const restockCommercialBusiness = useGameStore((s) => s.restockCommercialBusiness);
  const triggerDailyEconomicSettlement = useGameStore((s) => s.triggerDailyEconomicSettlement);

  const purchasedItemIds = useGameStore((s) => s.purchasedItemIds);
  const purchaseShopItem = useGameStore((s) => s.purchaseShopItem);

  const activeMissionId = useGameStore((s) => s.activeMissionId);
  const completedMissionIds = useGameStore((s) => s.completedMissionIds);
  const completedWorldMissionIds = useGameStore((s) => s.completedWorldMissionIds);
  const missionHistory = useGameStore((s) => s.missionHistory);
  const preferredMissionTab = useGameStore((s) => s.preferredMissionTab);
  const selectMission = useGameStore((s) => s.selectMission);
  const completeWorldMissionWithChoice = useGameStore((s) => s.completeWorldMissionWithChoice);
  const celesteRelationshipScore = useGameStore((s) => s.celesteRelationshipScore);
  const underworldLoyaltyScore = useGameStore((s) => s.underworldLoyaltyScore);
  const communityStandingScore = useGameStore((s) => s.communityStandingScore);
  const cooperatedWithInspectorAdrian = useGameStore((s) => s.cooperatedWithInspectorAdrian);
  const spendQualityTimeWithCeleste = useGameStore((s) => s.spendQualityTimeWithCeleste);
  const campaign = useGameStore((s) => s.campaign);
  const law = useGameStore((s) => s.law);
  const startCampaignMission = useGameStore((s) => s.startCampaignMission);
  const discoveredDistricts = useGameStore((s) => s.discoveredDistricts);

  const selectedVehicleId = useGameStore((s) => s.selectedVehicleId);
  const selectVehicle = useGameStore((s) => s.selectVehicle);
  const activeCatalogVehicleId = useGameStore((s) => s.activeCatalogVehicleId);
  const ownedCatalogVehicleIds = useGameStore((s) => s.ownedCatalogVehicleIds);
  const buyOrSpawnCatalogVehicle = useGameStore((s) => s.buyOrSpawnCatalogVehicle);
  const repairAndRefuelVehicle = useGameStore((s) => s.repairAndRefuelVehicle);
  const vehicleFuelPercent = useGameStore((s) => s.vehicleFuelPercent);
  const vehicleConditionPercent = useGameStore((s) => s.vehicleConditionPercent);
  const activeVehicleDamage = useGameStore((s) => s.activeVehicleDamage);
  const activeVehicleExtendedCondition = useGameStore((s) => s.activeVehicleExtendedCondition);
  const vehiclePaintFinishes = useGameStore((s) => s.vehiclePaintFinishes);
  const vehicleCustomizations = useGameStore((s) => s.vehicleCustomizations);
  const persistentVehicleFleet = useGameStore((s) => s.persistentVehicleFleet);
  const customizeActiveVehicle = useGameStore((s) => s.customizeActiveVehicle);
  const applyActiveVehicleCollisionDamage = useGameStore((s) => s.applyActiveVehicleCollisionDamage);
  const performVehicleMaintenanceService = useGameStore((s) => s.performVehicleMaintenanceService);
  const setVehiclePaintFinish = useGameStore((s) => s.setVehiclePaintFinish);
  const useIslandTransportService = useGameStore((s) => s.useIslandTransportService);
  const fastTravelTo = useGameStore((s) => s.fastTravelTo);

  const graphicsPreset = useGameStore((s) => s.graphicsPreset);
  const setGraphicsPreset = useGameStore((s) => s.setGraphicsPreset);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const setTimeOfDay = useGameStore((s) => s.setTimeOfDay);
  const autoTimeCycle = useGameStore((s) => s.autoTimeCycle);
  const setAutoTimeCycle = useGameStore((s) => s.setAutoTimeCycle);
  const timeProgressionPaused = useGameStore((s) => s.timeProgressionPaused);
  const setTimeProgressionPaused = useGameStore((s) => s.setTimeProgressionPaused);
  const season = useGameStore((s) => s.season);
  const setSeason = useGameStore((s) => s.setSeason);
  const weather = useGameStore((s) => s.weather);
  const setWeather = useGameStore((s) => s.setWeather);
  const autoWeatherCycle = useGameStore((s) => s.autoWeatherCycle);
  const setAutoWeatherCycle = useGameStore((s) => s.setAutoWeatherCycle);
  const cameraSensitivity = useGameStore((s) => s.cameraSensitivity);
  const setCameraSensitivity = useGameStore((s) => s.setCameraSensitivity);
  const vehicleSteeringSensitivity = useGameStore((s) => s.vehicleSteeringSensitivity);
  const setVehicleSteeringSensitivity = useGameStore((s) => s.setVehicleSteeringSensitivity);
  const invertCameraY = useGameStore((s) => s.invertCameraY);
  const setInvertCameraY = useGameStore((s) => s.setInvertCameraY);
  const showTouchControls = useGameStore((s) => s.showTouchControls);
  const deviceDetectionMode = useGameStore((s) => s.deviceDetectionMode);
  const setDeviceDetectionMode = useGameStore((s) => s.setDeviceDetectionMode);
  const hudScale = useGameStore((s) => s.hudScale);
  const setHudScale = useGameStore((s) => s.setHudScale);
  const reducedMotion = useGameStore((s) => s.reducedMotion);
  const setReducedMotion = useGameStore((s) => s.setReducedMotion);
  const highContrastHud = useGameStore((s) => s.highContrastHud);
  const setHighContrastHud = useGameStore((s) => s.setHighContrastHud);
  const showFpsCounter = useGameStore((s) => s.showFpsCounter);
  const setShowFpsCounter = useGameStore((s) => s.setShowFpsCounter);
  const audioMuted = useGameStore((s) => s.audioMuted);
  const toggleAudioMute = useGameStore((s) => s.toggleAudioMute);
  const ownedVehicleIds = useGameStore((s) => s.ownedVehicleIds);
  const inspectingShowroomBayId = useGameStore((s) => s.inspectingShowroomBayId);
  const inspectShowroomBay = useGameStore((s) => s.inspectShowroomBay);
  const purchaseShowroomVehicle = useGameStore((s) => s.purchaseShowroomVehicle);
  const testDriveShowroomVehicle = useGameStore((s) => s.testDriveShowroomVehicle);

  const setGpsDestination = useGameStore((s) => s.setGpsDestination);

  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [shopFeedback, setShopFeedback] = useState<string | null>(null);
  const [showroomFeedback, setShowroomFeedback] = useState<string | null>(null);
  const [musicState, setMusicState] = useState(() => themeMusicPlayer.getSnapshot());

  useEffect(() => {
    return themeMusicPlayer.subscribe((snap) => setMusicState(snap));
  }, []);

  // Sub-tabs for expanded systems
  const [economyTab, setEconomyTab] = useState<
    'shops' | 'bank' | 'jobs' | 'businesses' | 'properties' | 'residence' | 'rentals' | 'ecosystem'
  >('properties');
  const [propertyCategoryFilter, setPropertyCategoryFilter] = useState<PropertyCategory | 'all'>('all');
  const [propertyZoneFilter, setPropertyZoneFilter] = useState<IslandZoneId | 'all'>('all');
  const [propertyOwnershipFilter, setPropertyOwnershipFilter] = useState<
    'all' | 'available' | 'owned' | 'rented'
  >('all');
  const [propertyMaxPrice, setPropertyMaxPrice] = useState<number>(0);
  const [propertySearch, setPropertySearch] = useState<string>('');
  const [selectedTenantByProp, setSelectedTenantByProp] = useState<Record<string, string>>({});
  const [citizenTab, setCitizenTab] = useState<'vice_bay_living' | 'overview' | 'cast' | 'registry'>('vice_bay_living');
  const [citizenLookupId, setCitizenLookupId] = useState<number>(1);
  const [missionTab, setMissionTab] = useState<MissionModalSubTab>('chapters');
  const [selectedMissionCategory, setSelectedMissionCategory] = useState<MissionCategoryCode>('MAIN_STORY');
  const [selectedChapterFilter, setSelectedChapterFilter] = useState<number>(1);
  const [selectedPhase7Category, setSelectedPhase7Category] = useState<'all' | CampaignMissionCategory>('all');
  const [garageSubTab, setGarageSubTab] = useState<
    'showroom_16' | 'customization' | 'island_transport' | 'catalog_212'
  >('showroom_16');
  const [transportFilter, setTransportFilter] = useState<
    'all' | 'bus' | 'taxi' | 'airport' | 'harbor_boat'
  >('all');
  const [garageCategory, setGarageCategory] = useState<VehicleCategoryCode>('F_ROAD_CARS');
  const [garageSearch, setGarageSearch] = useState<string>('');

  useEffect(() => {
    if (activeModal === 'missions') {
      setMissionTab(preferredMissionTab);
    }
  }, [activeModal, preferredMissionTab]);

  const isPausedMenuOpen = screen === 'paused' && activeModal === 'none';
  if (!isPausedMenuOpen && activeModal === 'none') return null;

  if (activeModal === 'map') {
    return <UrbanverseWorldMap />;
  }

  if (activeModal === 'penthouse') {
    return <PenthouseViewModal />;
  }

  const handleGoogleSignIn = async () => {
    setAuthMessage('Connecting to Firebase Authentication...');
    try {
      const user = await firebaseManager.signInWithGoogle();
      if (user) {
        await saveGameToStorage();
        setAuthMessage(`Signed in as ${user.displayName || user.email}. Cloud Save linked.`);
      }
    } catch {
      setAuthMessage(
        'Google popup sign-in could not complete in this browser frame. Guest Mode with local + cloud fallback remains active.'
      );
    }
  };

  const handleSignOut = async () => {
    await firebaseManager.signOutUser();
    setAuthMessage('Signed out to Guest Mode. Local progress remains preserved.');
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-slate-950/88 flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      {/* 1. CLEAN PAUSE MENU MODAL */}
      {isPausedMenuOpen && (
        <div
          className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl"
          data-testid="pause-menu-modal"
        >
          <div className="text-[11px] font-mono-tabular text-sky-400 uppercase tracking-widest">
            URBANVERSE · PAUSED
          </div>
          <h2 className="font-display font-bold text-2xl text-slate-100 mt-1">
            GAME PAUSED
          </h2>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              data-testid="pause-resume-btn"
              onClick={() => togglePause()}
              className="w-full py-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-sm tracking-wide transition-colors cursor-pointer"
            >
              RESUME GAMEPLAY
            </button>
            <button
              type="button"
              data-testid="pause-world-map-btn"
              onClick={() => setActiveModal('map')}
              className="w-full py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-display font-semibold text-sm transition-colors cursor-pointer"
            >
              WORLD MAP
            </button>
            <button
              type="button"
              data-testid="pause-wardrobe-btn"
              onClick={() => setActiveModal('wardrobe')}
              className="w-full py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-display font-semibold text-sm transition-colors cursor-pointer"
            >
              CHARACTER CUSTOMISATION
            </button>
            <button
              type="button"
              data-testid="pause-npcs-btn"
              onClick={() => setActiveModal('npcs')}
              className="w-full py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-display font-semibold text-sm transition-colors cursor-pointer"
            >
              CITIZENS &amp; CHAT
            </button>
            <button
              type="button"
              data-testid="pause-economy-btn"
              onClick={() => setActiveModal('shop')}
              className="w-full py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-200 border border-amber-500/30 font-display font-semibold text-sm transition-colors cursor-pointer"
            >
              ECONOMY &amp; BANKING
            </button>
            <button
              type="button"
              data-testid="pause-penthouse-btn"
              onClick={() => setActiveModal('penthouse')}
              className="w-full py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-200 border border-amber-400/25 font-display font-semibold text-sm transition-colors cursor-pointer"
            >
              PENTHOUSE VIEW
            </button>
            <button
              type="button"
              data-testid="pause-settings-btn"
              onClick={() => setActiveModal('settings')}
              className="w-full py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-display font-semibold text-sm transition-colors cursor-pointer"
            >
              SETTINGS
            </button>
            <button
              type="button"
              data-testid="pause-save-btn"
              onClick={async () => {
                await saveGameToStorage();
                togglePause();
              }}
              className="w-full py-2.5 rounded-lg bg-emerald-600/25 border border-emerald-500/50 hover:bg-emerald-600/40 text-emerald-300 font-display font-semibold text-sm transition-colors cursor-pointer"
            >
              SAVE PROGRESS
            </button>
            <button
              type="button"
              data-testid="pause-exit-title-btn"
              onClick={() => {
                setActiveModal('none');
                setScreen('title');
              }}
              className="w-full py-2.5 rounded-lg bg-slate-950 hover:bg-rose-950/60 border border-slate-800 text-slate-300 font-display font-semibold text-sm transition-colors cursor-pointer"
            >
              EXIT TO MAIN MENU
            </button>
          </div>
        </div>
      )}

      {/* 2. INTERACTIVE SHOPS, URBANVERSE NATIONAL BANK, HONEST JOBS, BUSINESS EMPIRE & REAL ESTATE MODAL */}
      {activeModal === 'shop' && (
        <div
          className="w-full max-w-5xl max-h-[92vh] overflow-y-auto bg-slate-900 border border-slate-700 rounded-xl px-4 sm:px-6 pb-6 shadow-2xl"
          data-testid="shop-modal"
        >
          <div className="sticky top-0 z-20 bg-slate-900 pt-4 sm:pt-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <div className="text-xs font-mono-tabular text-amber-400 uppercase">
                PLAYER ECONOMY · URBANVERSE NATIONAL BANK · HONEST JOBS · BUSINESS EMPIRE
              </div>
              <h2 className="font-display font-bold text-2xl text-white">
                ISLAND ECONOMY, BANKING, JOBS & SHOPS
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-amber-500/40 text-xs font-mono-tabular font-bold text-amber-400">
                Wallet Cash: ${credits.toLocaleString()}
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-emerald-500/40 text-xs font-mono-tabular font-bold text-emerald-300">
                Bank Account: ${bankBalance.toLocaleString()}
              </div>
              <button
                type="button"
                onClick={() => setActiveModal('none')}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-display font-bold text-slate-200 cursor-pointer"
              >
                CLOSE
              </button>
            </div>
          </div>

          {/* Economy Sub-Navigation Tabs */}
          <div className="mt-4 flex flex-wrap gap-2 border-b border-slate-800 pb-3">
            {(
              [
                {
                  id: 'properties',
                  label: `1. Real Estate (${ownedPropertyIds.length}/${PHASE6_PROPERTY_DATABASE.length})`,
                },
                { id: 'residence', label: '2. Personal Residence' },
                { id: 'rentals', label: '3. Rental Economy' },
                {
                  id: 'businesses',
                  label: `4. Commercial & P&L (${ownedBusinessIds.length} Biz)`,
                },
                { id: 'bank', label: '5. National Bank' },
                { id: 'jobs', label: '6. Honest Jobs' },
                { id: 'shops', label: '7. Shops & Gear' },
                { id: 'ecosystem', label: '8. Markets, Loans & Industry' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                data-testid={`economy-tab-${t.id}`}
                onClick={() => setEconomyTab(t.id)}
                className={`px-3 py-1.5 rounded-lg font-display font-bold text-xs transition-colors cursor-pointer ${
                  economyTab === t.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-950 border border-slate-800 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {shopFeedback && (
            <div className="mt-3 px-4 py-2 rounded-lg bg-slate-950 border border-sky-500/50 text-xs font-mono-tabular text-sky-300">
              {shopFeedback}
            </div>
          )}

          {/* TAB 1: SHOPS & INTERACTIVE PURCHASING */}
          {economyTab === 'shops' && (
            <div className="mt-4 space-y-4 max-h-[60vh] overflow-y-auto pr-1">
              {/* 6 Vice Bay Functional Businesses & Operating Hours */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {VICE_BAY_SHOP_ZONES.map((zone) => {
                  const status = isShopOpenAtHour(zone.id, timeOfDay);
                  return (
                    <div
                      key={zone.id}
                      data-testid={`shop-zone-${zone.id}`}
                      className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs font-mono-tabular"
                    >
                      <div className="min-w-0">
                        <div className="font-display font-bold text-white truncate">
                          {zone.shopName}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Hours: {status.hoursLabel}
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                          status.isOpen
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {status.isOpen ? 'OPEN' : 'CLOSED'}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {SHOP_CATALOG.map((item) => {
                  const isOwned = purchasedItemIds.includes(item.id);
                  const isRepeatable =
                    item.category === 'Supermarket & Groceries' ||
                    item.category === 'Café & Boosts' ||
                    item.category === 'Hotel & Hospitality' ||
                    item.category === 'Entertainment & Venues';
                  const canAfford = credits >= item.price;
                  const disabled = (!isRepeatable && isOwned) || !canAfford;
                  return (
                    <div
                      key={item.id}
                      className={`p-4 rounded-lg border flex flex-col justify-between ${
                        isOwned
                          ? 'bg-slate-950 border-emerald-500/70'
                          : 'bg-slate-950/80 border-slate-800'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular">
                          <span className="text-sky-400 uppercase font-bold">{item.category}</span>
                          <span className="text-slate-400 truncate">{item.shopName}</span>
                        </div>
                        <h3 className="font-display font-bold text-base text-white mt-1">
                          {item.name}
                        </h3>
                        <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                          {item.description}
                        </p>
                        <div className="mt-2.5 text-[11px] font-mono-tabular font-semibold text-emerald-300">
                          Effect: {item.effectSummary}
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                        <span className="font-mono-tabular font-bold text-sm text-amber-400">
                          ${item.price.toLocaleString()}
                        </span>
                        <button
                          type="button"
                          disabled={disabled}
                          data-testid={`buy-${item.id}`}
                          onClick={() => {
                            const res = purchaseShopItem(item.id);
                            setShopFeedback(res.message);
                          }}
                          className={`px-3.5 py-2 rounded-lg font-display font-bold text-xs transition-colors ${
                            !isRepeatable && isOwned
                              ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                              : canAfford
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {!isRepeatable && isOwned
                            ? 'OWNED & ACTIVE'
                            : isOwned && isRepeatable
                            ? 'ORDER AGAIN'
                            : 'PURCHASE'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 5: URBANVERSE NATIONAL BANK & FINANCIAL SUMMARY */}
          {economyTab === 'bank' && (
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[62vh] overflow-y-auto pr-1">
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="text-xs font-mono-tabular text-sky-400 uppercase">
                  URBANVERSE NATIONAL BANK · METROVALE CENTRAL RESERVE
                </div>
                <div className="text-lg font-display font-bold text-white">
                  Personal & Commercial Checking Account
                </div>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="text-[11px] text-slate-400">Wallet Cash on Hand</div>
                    <div className="text-lg font-mono-tabular font-bold text-amber-400">
                      ${credits.toLocaleString()}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="text-[11px] text-slate-400">Protected Bank Balance</div>
                    <div className="text-lg font-mono-tabular font-bold text-emerald-400">
                      ${bankBalance.toLocaleString()}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    data-testid="bank-deposit-btn"
                    onClick={() => {
                      depositToBank(5000);
                      setShopFeedback('Deposited up to $5,000 from Wallet Cash to Urbanverse National Bank.');
                    }}
                    className="px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
                  >
                    Deposit $5,000
                  </button>
                  <button
                    type="button"
                    data-testid="bank-withdraw-btn"
                    onClick={() => {
                      withdrawFromBank(5000);
                      setShopFeedback('Withdrew up to $5,000 from Bank Account to Wallet Cash.');
                    }}
                    className="px-3 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
                  >
                    Withdraw $5,000
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      depositToBank(1000);
                      setShopFeedback('Deposited $1,000 to Bank Account.');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 font-display font-semibold text-xs cursor-pointer"
                  >
                    Deposit $1,000
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      withdrawFromBank(1000);
                      setShopFeedback('Withdrew $1,000 to Wallet Cash.');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 font-display font-semibold text-xs cursor-pointer"
                  >
                    Withdraw $1,000
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono-tabular text-emerald-400 uppercase">
                    DAILY RECURRING BILLS & ECONOMIC SUMMARY
                  </span>
                  <span className="text-[11px] font-mono-tabular text-amber-300">
                    Day #{economicDayNumber}
                  </span>
                </div>
                {(() => {
                  const bizSummary = calculateDailyNetBusinessIncome(ownedBusinessIds);
                  const ownedProps = PHASE6_PROPERTY_DATABASE.filter((p) =>
                    ownedPropertyIds.includes(p.id)
                  );
                  const dailyMaintBills = ownedProps.reduce(
                    (sum, p) => sum + p.dailyMaintenanceCost,
                    0
                  );
                  const dailyTenantRentIncome = Object.values(rentalAgreements)
                    .filter((a) => a.active && a.role === 'player_is_landlord')
                    .reduce((sum, a) => sum + a.dailyRentAmount, 0);
                  const dailyPlayerLeaseBill = Object.values(rentalAgreements)
                    .filter(
                      (a) =>
                        a.active &&
                        a.role === 'player_is_tenant' &&
                        !ownedPropertyIds.includes(a.propertyId)
                    )
                    .reduce((sum, a) => sum + a.dailyRentAmount, 0);

                  return (
                    <div className="space-y-1.5 text-xs font-mono-tabular text-slate-300">
                      <div className="flex justify-between">
                        <span>Total Liquid Net Worth:</span>
                        <span className="text-white font-bold">
                          ${(credits + bankBalance).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Owned Properties ({ownedProps.length}/12):</span>
                        <span className="text-rose-300">
                          -${dailyMaintBills.toLocaleString()} / day upkeep
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Active Tenant Rent Income:</span>
                        <span className="text-emerald-300">
                          +${dailyTenantRentIncome.toLocaleString()} / day
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Player Lease Obligations:</span>
                        <span className="text-amber-300">
                          -${dailyPlayerLeaseBill.toLocaleString()} / day
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Commercial Enterprises ({ownedBusinessIds.length}):</span>
                        <span className="text-emerald-300">
                          +${bizSummary.dailyNet.toLocaleString()} / day base net
                        </span>
                      </div>
                      <div className="pt-2 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          data-testid="bank-run-settlement-btn"
                          onClick={() => {
                            triggerDailyEconomicSettlement();
                            setShopFeedback(
                              `Scheduled Day #${economicDayNumber + 1} settlement completed (rent, bills & commercial P&L).`
                            );
                          }}
                          className="py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
                        >
                          Run Daily Settlement
                        </button>
                        <button
                          type="button"
                          onClick={() => collectBusinessDividends()}
                          className="py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
                        >
                          Collect Dividends
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div
                className="md:col-span-2 p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2"
                data-testid="bank-transaction-ledger"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono-tabular text-sky-400 uppercase font-bold">
                    PAYMENT RECORDS & TRANSACTION LEDGER ({financialLedger.length} ENTRIES)
                  </span>
                  <span className="text-[11px] font-mono-tabular text-slate-400">
                    Property Deeds Recorded: {propertyPurchaseHistory.length}
                  </span>
                </div>
                <div className="max-h-44 overflow-y-auto divide-y divide-slate-800/80 pr-1">
                  {financialLedger.map((tx) => (
                    <div
                      key={tx.id}
                      className="py-1.5 flex items-center justify-between gap-2 text-xs font-mono-tabular"
                    >
                      <div className="min-w-0">
                        <span className="text-slate-500 mr-2">{tx.timeLabel}</span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-sky-300 mr-2">
                          {tx.category}
                        </span>
                        <span className="text-slate-200 truncate">{tx.description}</span>
                      </div>
                      <span
                        className={`font-bold shrink-0 ${
                          tx.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {tx.amount >= 0 ? '+' : '-'}${Math.abs(tx.amount).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: HONEST JOBS & EMPLOYMENT CONTRACTS */}
          {economyTab === 'jobs' && (
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3.5 max-h-[60vh] overflow-y-auto pr-1">
              {HONEST_JOBS_CATALOG.map((job) => {
                const isHired = appliedJobIds.includes(job.id);
                const isActiveContract = activeJobId === job.id;
                return (
                  <div
                    key={job.id}
                    className={`p-4 rounded-xl bg-slate-950 border flex flex-col justify-between ${
                      isActiveContract ? 'border-emerald-500/70' : 'border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-mono-tabular">
                        <span className="text-sky-400 font-bold uppercase">
                          {job.category} {isActiveContract ? '· ACTIVE CONTRACT' : isHired ? '· HIRED' : ''}
                        </span>
                        <span className="text-emerald-400 font-bold">
                          Pay: +${job.payPerShift.toLocaleString()} / shift
                        </span>
                      </div>
                      <h3 className="font-display font-bold text-base text-white mt-1">
                        {job.title}
                      </h3>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Employer: {job.employerName} · Vehicle: {job.requiredVehicleHint}
                      </div>
                      <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                        {job.description}
                      </p>
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono-tabular text-amber-300">
                        +{job.respectGain} Respect · Salary Recorded
                      </span>
                      {isHired ? (
                        <button
                          type="button"
                          data-testid={`work-job-${job.id}`}
                          onClick={() => completeHonestJobShift(job.id)}
                          className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
                        >
                          Complete Shift (+${job.payPerShift})
                        </button>
                      ) : (
                        <button
                          type="button"
                          data-testid={`apply-job-${job.id}`}
                          onClick={() => applyForJob(job.id)}
                          className="px-3.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
                        >
                          Apply for Contract
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 4: COMMERCIAL PROPERTY MANAGEMENT & PROFIT/LOSS (P&L) */}
          {economyTab === 'businesses' && (
            <div className="mt-4 space-y-4 max-h-[62vh] overflow-y-auto pr-1">
              {(() => {
                const activeManagedIds = Array.from(
                  new Set([
                    ...ownedPropertyIds.filter((id) =>
                      PHASE6_PROPERTY_DATABASE.some((p) => p.id === id && p.isCommercial)
                    ),
                    ...ownedBusinessIds,
                  ])
                );

                return (
                  <>
                    <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-mono-tabular text-emerald-400 uppercase font-bold">
                            ACTIVE COMMERCIAL OPERATIONS & P&amp;L REPORTS ({activeManagedIds.length})
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Assign employees, adjust opening hours, replenish wholesale stock, and monitor daily Profit &amp; Loss.
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            triggerDailyEconomicSettlement();
                            setShopFeedback('Settled daily commercial P&L, stock consumption, and rent into Bank Account.');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
                        >
                          Settle Daily P&amp;L
                        </button>
                      </div>

                      {activeManagedIds.length === 0 ? (
                        <div className="text-xs text-slate-400 py-2">
                          Acquire a commercial property (Shop, Office, Restaurant, Warehouse, Garage, Industrial, Hotel) or Enterprise below to manage operations and P&amp;L.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {activeManagedIds.map((id) => {
                            const op =
                              commercialOperations[id] ?? createDefaultCommercialOperation(id);
                            if (!op) return null;
                            const propRecord = PHASE6_PROPERTY_DATABASE.find((p) => p.id === id);
                            const pnl = calculateCommercialProfitAndLoss(
                              op,
                              propRecord?.dailyMaintenanceCost ?? 0
                            );
                            const lease = rentalAgreements[id];
                            const isLeasedToTenant = Boolean(
                              lease && lease.active && lease.role === 'player_is_landlord'
                            );

                            return (
                              <div
                                key={id}
                                data-testid={`commercial-pnl-${id}`}
                                className="p-3.5 rounded-lg bg-slate-900 border border-slate-700/80 space-y-2.5"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <div className="font-display font-bold text-sm text-white">
                                      {op.name}
                                    </div>
                                    <div className="text-[10px] font-mono-tabular text-sky-300">
                                      {isLeasedToTenant
                                        ? `PASSIVE LEASE TO ${lease.tenantName}`
                                        : pnl.openingHoursLabel}
                                    </div>
                                  </div>
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-mono-tabular font-bold ${
                                      pnl.dailyNetProfit >= 0
                                        ? 'bg-emerald-500/20 text-emerald-300'
                                        : 'bg-rose-500/20 text-rose-300'
                                    }`}
                                  >
                                    Net {pnl.dailyNetProfit >= 0 ? '+' : '-'}$
                                    {Math.abs(pnl.dailyNetProfit).toLocaleString()}/d
                                  </span>
                                </div>

                                <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono-tabular bg-slate-950 p-2 rounded border border-slate-800">
                                  <div>
                                    <span className="text-slate-400 block">Sales</span>
                                    <span className="text-emerald-300 font-bold">
                                      +${pnl.dailyGrossSales.toLocaleString()}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-slate-400 block">OpEx &amp; Payroll</span>
                                    <span className="text-amber-300 font-bold">
                                      -${pnl.dailyPayrollAndOperatingCost.toLocaleString()}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-slate-400 block">Stock / Rep</span>
                                    <span className="text-sky-300 font-bold">
                                      {op.stockLevelPercent}% / {op.businessReputation}%
                                    </span>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-slate-400">Staff:</span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateCommercialOperation(id, {
                                          assignedEmployees: Math.max(1, op.assignedEmployees - 2),
                                        })
                                      }
                                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                                    >
                                      -2
                                    </button>
                                    <span className="text-white font-bold">
                                      {op.assignedEmployees}/{op.recommendedEmployees}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateCommercialOperation(id, {
                                          assignedEmployees: op.assignedEmployees + 2,
                                        })
                                      }
                                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
                                    >
                                      +2
                                    </button>
                                  </div>

                                  <button
                                    type="button"
                                    data-testid={`restock-biz-${id}`}
                                    onClick={() => {
                                      const res = restockCommercialBusiness(id);
                                      setShopFeedback(res.message);
                                    }}
                                    className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-[11px] cursor-pointer"
                                  >
                                    Restock 100%
                                  </button>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  {(
                                    [
                                      { mode: 'standard_day', label: '12h Day' },
                                      { mode: 'extended_18h', label: '18h Extended' },
                                      { mode: '24_7_operations', label: '24/7 Ops' },
                                    ] as { mode: BusinessOpeningHoursMode; label: string }[]
                                  ).map((h) => (
                                    <button
                                      key={h.mode}
                                      type="button"
                                      onClick={() =>
                                        updateCommercialOperation(id, { openingHoursMode: h.mode })
                                      }
                                      className={`flex-1 py-1 rounded text-[10px] font-display font-bold cursor-pointer ${
                                        op.openingHoursMode === h.mode
                                          ? 'bg-sky-500 text-slate-950'
                                          : 'bg-slate-950 border border-slate-800 text-slate-300 hover:bg-slate-800'
                                      }`}
                                    >
                                      {h.label}
                                    </button>
                                  ))}
                                </div>
                                <div className="text-[10px] text-slate-400">{pnl.statusNote}</div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {LEGITIMATE_BUSINESS_CATALOG.map((biz) => {
                        const isOwned = ownedBusinessIds.includes(biz.id);
                        const netDaily = biz.dailyGrossRevenue - biz.dailyOperatingCost;
                        return (
                          <div
                            key={biz.id}
                            className={`p-4 rounded-xl border flex flex-col justify-between ${
                              isOwned
                                ? 'bg-slate-950 border-emerald-500/70'
                                : 'bg-slate-950/80 border-slate-800'
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between text-[11px] font-mono-tabular">
                                <span className="text-amber-400 font-bold uppercase">{biz.sector}</span>
                                <span className="text-emerald-300">
                                  Net: +${netDaily.toLocaleString()}/day ({biz.employeeCount} staff)
                                </span>
                              </div>
                              <h3 className="font-display font-bold text-base text-white mt-1">
                                {biz.name}
                              </h3>
                              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                                {biz.description}
                              </p>
                            </div>
                            <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between">
                              <span className="font-mono-tabular font-bold text-sm text-amber-400">
                                ${biz.purchasePrice.toLocaleString()}
                              </span>
                              <button
                                type="button"
                                disabled={isOwned}
                                onClick={() => buyBusiness(biz.id)}
                                className={`px-3.5 py-1.5 rounded-lg font-display font-bold text-xs ${
                                  isOwned
                                    ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                                    : 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                                }`}
                              >
                                {isOwned ? 'OWNED ENTERPRISE' : 'ACQUIRE ENTERPRISE'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                );
              })()}
            </div>
          )}

          {/* TAB 1: PHASE 6 REAL ESTATE MARKETPLACE (ALL 11 CATEGORIES + FILTERS + VIEW/BUY/SELL) */}
          {economyTab === 'properties' && (
            <div className="mt-4 space-y-3.5 max-h-[62vh] overflow-y-auto pr-1">
              {/* Filter Bar */}
              <div
                className="p-3 rounded-xl bg-slate-950 border border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2"
                data-testid="property-search-filters"
              >
                <input
                  type="text"
                  value={propertySearch}
                  onChange={(e) => setPropertySearch(e.target.value)}
                  placeholder="Search properties..."
                  data-testid="property-search-input"
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"
                />
                <select
                  value={propertyCategoryFilter}
                  onChange={(e) =>
                    setPropertyCategoryFilter(e.target.value as PropertyCategory | 'all')
                  }
                  data-testid="property-category-select"
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-sky-400"
                >
                  <option value="all">All 11 Categories</option>
                  {REQUIRED_11_PROPERTY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <select
                  value={propertyZoneFilter}
                  onChange={(e) => setPropertyZoneFilter(e.target.value as IslandZoneId | 'all')}
                  data-testid="property-zone-select"
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-sky-400"
                >
                  <option value="all">All Island Regions</option>
                  <option value="vice_bay_central">Vice Bay Central</option>
                  <option value="vice_bay_coast">Vice Bay Coast</option>
                  <option value="sunridge_residential">Sunridge Hills</option>
                  <option value="lakewood_region">Lakewood &amp; Port Royale</option>
                  <option value="northpoint_mountains">Frostpeak &amp; Zenith Lake</option>
                  <option value="metrovale_business">Metrovale Financial</option>
                  <option value="metrovale_industrial">Ironridge Industrial</option>
                </select>
                <select
                  value={propertyOwnershipFilter}
                  onChange={(e) =>
                    setPropertyOwnershipFilter(
                      e.target.value as 'all' | 'available' | 'owned' | 'rented'
                    )
                  }
                  data-testid="property-ownership-select"
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-sky-400"
                >
                  <option value="all">All Statuses</option>
                  <option value="available">Available for Sale</option>
                  <option value="owned">Owned by Player</option>
                  <option value="rented">Rented / Leased</option>
                </select>
                <select
                  value={propertyMaxPrice}
                  onChange={(e) => setPropertyMaxPrice(Number(e.target.value))}
                  data-testid="property-max-price-select"
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-sky-400"
                >
                  <option value={0}>Any Budget</option>
                  <option value={30000}>Up to $30,000</option>
                  <option value={75000}>Up to $75,000</option>
                  <option value={150000}>Up to $150,000</option>
                  <option value={350000}>Up to $350,000</option>
                </select>
              </div>

              {(() => {
                const filteredProps = filterWorldProperties(
                  PHASE6_PROPERTY_DATABASE,
                  ownedPropertyIds,
                  rentalAgreements,
                  {
                    category: propertyCategoryFilter,
                    zoneId: propertyZoneFilter,
                    ownershipFilter: propertyOwnershipFilter,
                    maxPrice: propertyMaxPrice,
                    searchQuery: propertySearch,
                  }
                );

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {filteredProps.map((prop) => {
                      const isOwned = ownedPropertyIds.includes(prop.id);
                      const isPreferred = preferredResidenceId === prop.id;
                      const isViewed = viewedPropertyIds.includes(prop.id);
                      const agreement = rentalAgreements[prop.id];
                      const isRented = Boolean(agreement && agreement.active);
                      const resaleValue = calculatePropertyResaleValue(
                        prop,
                        propertyInteriorCustomizations[prop.id]
                      );

                      return (
                        <div
                          key={prop.id}
                          data-testid={`property-card-${prop.id}`}
                          className={`p-4 rounded-xl border flex flex-col justify-between gap-2.5 ${
                            isOwned
                              ? 'bg-slate-950 border-emerald-500/70'
                              : isRented
                                ? 'bg-slate-950 border-violet-500/70'
                                : 'bg-slate-950/85 border-slate-800'
                          }`}
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular">
                              <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 font-bold uppercase">
                                {prop.category}
                              </span>
                              <div className="flex items-center gap-1.5">
                                {isPreferred && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                                    PRIMARY HOME
                                  </span>
                                )}
                                {isOwned ? (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                                    OWNED
                                  </span>
                                ) : isRented ? (
                                  <span className="px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-300 font-bold">
                                    LEASED
                                  </span>
                                ) : (
                                  <span className="text-slate-400">
                                    {isViewed ? 'VIEWED · FOR SALE' : 'FOR SALE'}
                                  </span>
                                )}
                              </div>
                            </div>

                            <h3 className="font-display font-bold text-base text-white">
                              {prop.name}
                            </h3>
                            <div className="text-[11px] font-mono-tabular text-slate-400">
                              {prop.locationLabel} · {prop.garageSlots}-Bay Garage · Upkeep $
                              {prop.dailyMaintenanceCost}/d · Rent ${prop.dailyBaseRent}/d
                            </div>
                            <p className="text-xs text-slate-300 leading-relaxed">
                              {prop.description}
                            </p>
                            <div className="flex flex-wrap gap-1 pt-0.5">
                              {prop.facilities.slice(0, 5).map((f) => (
                                <span
                                  key={f}
                                  className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] font-mono-tabular text-slate-300"
                                >
                                  {f}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="pt-2.5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono-tabular font-bold text-sm text-amber-400">
                              ${prop.purchasePrice.toLocaleString()}
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                data-testid={`visit-prop-${prop.id}`}
                                onClick={() => {
                                  visitPropertyForViewing(prop.id);
                                  setActiveModal('none');
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 font-display font-bold text-[11px] cursor-pointer"
                              >
                                Visit &amp; View
                              </button>

                              {(isOwned || (isRented && agreement.role === 'player_is_tenant')) && (
                                <button
                                  type="button"
                                  data-testid={`enter-prop-${prop.id}`}
                                  onClick={() => {
                                    const res = enterOwnedResidence(prop.id);
                                    setShopFeedback(res.message);
                                    if (res.success) setActiveModal('none');
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/50 hover:bg-emerald-500/30 text-emerald-300 font-display font-bold text-[11px] cursor-pointer"
                                >
                                  Enter
                                </button>
                              )}

                              {isOwned && prop.isResidential && !isPreferred && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPreferredResidence(prop.id);
                                    setShopFeedback(`Saved ${prop.name} as preferred primary residence.`);
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 hover:bg-amber-500/30 text-amber-300 font-display font-bold text-[11px] cursor-pointer"
                                >
                                  Set Home
                                </button>
                              )}

                              {isOwned ? (
                                <button
                                  type="button"
                                  data-testid={`sell-prop-${prop.id}`}
                                  onClick={() => {
                                    const res = sellPropertyPhase6(prop.id);
                                    setShopFeedback(res.message);
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-rose-500/20 border border-rose-500/40 hover:bg-rose-500/30 text-rose-300 font-display font-bold text-[11px] cursor-pointer"
                                >
                                  Sell (${resaleValue.toLocaleString()})
                                </button>
                              ) : (
                                <>
                                  {!isRented && (
                                    <button
                                      type="button"
                                      data-testid={`rent-prop-${prop.id}`}
                                      onClick={() => {
                                        const res = signPlayerRentalAgreement(prop.id);
                                        setShopFeedback(res.message);
                                      }}
                                      className="px-2.5 py-1.5 rounded-lg bg-violet-500/20 border border-violet-500/50 hover:bg-violet-500/30 text-violet-300 font-display font-bold text-[11px] cursor-pointer"
                                    >
                                      Rent
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    data-testid={`buy-prop-${prop.id}`}
                                    onClick={() => {
                                      const res = purchasePropertyPhase6(prop.id);
                                      setShopFeedback(res.message);
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-[11px] cursor-pointer"
                                  >
                                    Purchase
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              {/* Purchase & Deed History */}
              {propertyPurchaseHistory.length > 0 && (
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="text-xs font-mono-tabular text-amber-400 uppercase font-bold">
                    PROPERTY DEED &amp; TRANSACTION HISTORY ({propertyPurchaseHistory.length})
                  </div>
                  <div className="max-h-32 overflow-y-auto divide-y divide-slate-800/80 pr-1">
                    {propertyPurchaseHistory.map((rec) => (
                      <div
                        key={rec.id}
                        className="py-1 flex items-center justify-between text-xs font-mono-tabular"
                      >
                        <span className="text-slate-300 truncate">
                          <span className="text-slate-500 mr-2">{rec.timeLabel}</span>
                          <span className="text-sky-300 uppercase mr-2">[{rec.action}]</span>
                          {rec.propertyName}
                        </span>
                        <span className="text-amber-300 font-bold shrink-0">
                          ${rec.amount.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: PERSONAL RESIDENCE LIVING (SLEEP, WARDROBE, SAFE STORAGE, FURNITURE CUSTOMISER) */}
          {economyTab === 'residence' && (
            <div
              className="mt-4 space-y-4 max-h-[62vh] overflow-y-auto pr-1"
              data-testid="personal-residence-panel"
            >
              {(() => {
                const activeResProp =
                  PHASE6_PROPERTY_DATABASE.find((p) => p.id === preferredResidenceId) ??
                  PHASE6_PROPERTY_DATABASE[0];
                const interiorState =
                  propertyInteriorCustomizations[activeResProp.id] ??
                  createDefaultInteriorCustomization(activeResProp.id);

                return (
                  <>
                    {/* Preferred Residence Header & Sleep Action */}
                    <div className="p-4 rounded-xl bg-slate-950 border border-emerald-500/40 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-mono-tabular text-emerald-400 uppercase font-bold">
                          PREFERRED RESIDENCE · ECONOMIC DAY #{economicDayNumber}
                        </div>
                        <h3 className="font-display font-bold text-lg text-white">
                          {activeResProp.name}
                        </h3>
                        <div className="text-xs text-slate-400">
                          {activeResProp.locationLabel} · Interior Customisation Value: $
                          {interiorState.totalInvested.toLocaleString()}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          data-testid="residence-enter-btn"
                          onClick={() => {
                            const res = enterOwnedResidence(activeResProp.id);
                            setShopFeedback(res.message);
                            if (res.success) setActiveModal('none');
                          }}
                          className="px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
                        >
                          Enter Residence Interior
                        </button>
                        <button
                          type="button"
                          data-testid="residence-sleep-btn"
                          onClick={() => {
                            sleepAtResidence(8);
                            setShopFeedback(
                              'Rested 8 hours — time advanced, health restored to 100%, and daily economy settled.'
                            );
                          }}
                          className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
                        >
                          Sleep +8h &amp; Settle Day
                        </button>
                      </div>
                    </div>

                    {/* Wardrobe & Safe Storage */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs font-mono-tabular text-sky-400 uppercase font-bold">
                            WARDROBE &amp; OUTFITS (LIVE 3D CHARACTER SYNC)
                          </div>
                          <button
                            type="button"
                            data-testid="residence-open-customiser-btn"
                            onClick={() => setActiveModal('wardrobe')}
                            className="px-2.5 py-1 rounded bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-[10px] font-display font-bold text-sky-300 cursor-pointer shrink-0"
                          >
                            FULL CUSTOMISER
                          </button>
                        </div>
                        <div className="space-y-2">
                          {RESIDENCE_WARDROBE_OUTFITS.map((outfit) => {
                            const isEquipped = activeOutfitId === outfit.id;
                            return (
                              <div
                                key={outfit.id}
                                className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 ${
                                  isEquipped
                                    ? 'bg-slate-900 border-emerald-500/70'
                                    : 'bg-slate-900/60 border-slate-800'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="font-display font-bold text-xs text-white truncate">
                                    {outfit.name}
                                  </div>
                                  <div className="text-[10px] text-slate-400">
                                    {outfit.styleTag} · +{outfit.reputationBonus} Presence
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  data-testid={`equip-${outfit.id}`}
                                  onClick={() => {
                                    equipResidenceOutfit(outfit.id);
                                    setShopFeedback(`Equipped ${outfit.name}.`);
                                  }}
                                  className={`px-2.5 py-1 rounded text-[11px] font-display font-bold shrink-0 cursor-pointer ${
                                    isEquipped
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                                  }`}
                                >
                                  {isEquipped ? 'EQUIPPED' : 'WEAR'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                        <div className="text-xs font-mono-tabular text-amber-400 uppercase font-bold">
                          PERSONAL SAFE &amp; ITEM STORAGE ({storedPersonalItemIds.length}/
                          {RESIDENCE_STORAGE_ITEMS.length} STORED)
                        </div>
                        <div className="space-y-2">
                          {RESIDENCE_STORAGE_ITEMS.map((item) => {
                            const isStored = storedPersonalItemIds.includes(item.id);
                            return (
                              <div
                                key={item.id}
                                className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <div className="font-display font-bold text-xs text-white truncate">
                                    {item.name}
                                  </div>
                                  <div className="text-[10px] text-slate-400">
                                    {item.category} · Insured Value ${item.estimatedValue.toLocaleString()}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  data-testid={`toggle-safe-${item.id}`}
                                  onClick={() => {
                                    toggleStorePersonalItem(item.id);
                                    setShopFeedback(
                                      isStored
                                        ? `Retrieved ${item.name} into inventory.`
                                        : `Stored ${item.name} in residence safe.`
                                    );
                                  }}
                                  className={`px-2.5 py-1 rounded text-[11px] font-display font-bold shrink-0 cursor-pointer ${
                                    isStored
                                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                      : 'bg-slate-800 hover:bg-slate-700 text-amber-300'
                                  }`}
                                >
                                  {isStored ? 'IN SAFE' : 'STORE'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Interior Furniture Customiser */}
                    <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                      <div className="text-xs font-mono-tabular text-violet-400 uppercase font-bold">
                        INTERIOR FURNITURE &amp; DECOR CUSTOMISATION ({activeResProp.name})
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {INTERIOR_FURNITURE_CATALOG.map((furn) => {
                          const isInstalled =
                            (furn.slot === 'sofa' && interiorState.sofaId === furn.id) ||
                            (furn.slot === 'lighting' && interiorState.lightingId === furn.id) ||
                            (furn.slot === 'art' && interiorState.artId === furn.id) ||
                            (furn.slot === 'workstation' &&
                              interiorState.workstationId === furn.id);

                          return (
                            <div
                              key={furn.id}
                              className={`p-3 rounded-lg border flex flex-col justify-between gap-2 ${
                                isInstalled
                                  ? 'bg-slate-900 border-violet-500/70'
                                  : 'bg-slate-900/60 border-slate-800'
                              }`}
                            >
                              <div>
                                <div className="text-[10px] font-mono-tabular text-violet-300 uppercase font-bold">
                                  {furn.slot} · +{furn.comfortBonus} Comfort
                                </div>
                                <div className="font-display font-bold text-xs text-white mt-0.5">
                                  {furn.name}
                                </div>
                                <div className="text-[11px] text-slate-400 mt-0.5">
                                  {furn.description}
                                </div>
                              </div>
                              <div className="flex items-center justify-between pt-1.5 border-t border-slate-800">
                                <span className="text-xs font-mono-tabular font-bold text-amber-400">
                                  {furn.price === 0 ? 'Included' : `$${furn.price.toLocaleString()}`}
                                </span>
                                <button
                                  type="button"
                                  disabled={isInstalled}
                                  data-testid={`install-furn-${furn.id}`}
                                  onClick={() => {
                                    const res = customizePropertyInterior(
                                      activeResProp.id,
                                      furn.id
                                    );
                                    setShopFeedback(res.message);
                                  }}
                                  className={`px-2.5 py-1 rounded text-[11px] font-display font-bold ${
                                    isInstalled
                                      ? 'bg-violet-500/20 text-violet-300 cursor-default'
                                      : 'bg-violet-500 hover:bg-violet-400 text-slate-950 cursor-pointer'
                                  }`}
                                >
                                  {isInstalled ? 'INSTALLED' : 'INSTALL'}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
          )}

          {/* TAB 3: RENTAL ECONOMY, TENANT NPCs & SCHEDULED ECONOMIC UPDATES */}
          {economyTab === 'rentals' && (
            <div
              className="mt-4 space-y-4 max-h-[62vh] overflow-y-auto pr-1"
              data-testid="rental-economy-panel"
            >
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-mono-tabular text-sky-400 uppercase font-bold">
                    SCHEDULED DAILY ECONOMIC ENGINE · DAY #{economicDayNumber} (LAST SETTLED: DAY #
                    {lastEconomicSettlementDay})
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Rent collection, maintenance bills, and commercial P&amp;L settle cleanly on scheduled economic cycles (never per-frame).
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="rentals-run-settlement-btn"
                  onClick={() => {
                    triggerDailyEconomicSettlement();
                    setShopFeedback(`Ran scheduled Day #${economicDayNumber + 1} rent & economic settlement.`);
                  }}
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
                >
                  Collect Scheduled Daily Rent &amp; Settle
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {PHASE6_PROPERTY_DATABASE.filter((p) => ownedPropertyIds.includes(p.id)).map(
                  (prop) => {
                    const lease = rentalAgreements[prop.id];
                    const isLeasedOut = Boolean(
                      lease && lease.active && lease.role === 'player_is_landlord'
                    );
                    const chosenTenantId =
                      selectedTenantByProp[prop.id] ?? REAL_ESTATE_TENANT_NPCS[0].id;

                    return (
                      <div
                        key={prop.id}
                        data-testid={`landlord-card-${prop.id}`}
                        className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="text-[10px] font-mono-tabular text-sky-400 uppercase font-bold">
                              {prop.category} · OWNED PROPERTY
                            </div>
                            <h4 className="font-display font-bold text-sm text-white">
                              {prop.name}
                            </h4>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono-tabular font-bold ${
                              isLeasedOut
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {isLeasedOut ? 'OCCUPIED' : 'VACANT / PERSONAL'}
                          </span>
                        </div>

                        {isLeasedOut ? (
                          <div className="p-2.5 rounded-lg bg-slate-900 border border-emerald-500/40 text-xs font-mono-tabular space-y-1">
                            <div className="text-emerald-300 font-bold">
                              Tenant: {lease.tenantName}
                            </div>
                            <div className="text-slate-300">
                              Daily Rent: +${lease.dailyRentAmount.toLocaleString()} · Upkeep: -$
                              {prop.dailyMaintenanceCost}
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                terminateRentalAgreement(prop.id);
                                setShopFeedback(`Ended tenant lease for ${prop.name}.`);
                              }}
                              className="mt-1 px-2.5 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-display font-bold text-[11px] cursor-pointer"
                            >
                              End Lease Agreement
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <select
                              value={chosenTenantId}
                              onChange={(e) =>
                                setSelectedTenantByProp((prev) => ({
                                  ...prev,
                                  [prop.id]: e.target.value,
                                }))
                              }
                              className="flex-1 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200"
                            >
                              {REAL_ESTATE_TENANT_NPCS.map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.name} ({t.occupation} · {Math.round(t.rentPremiumMultiplier * 100)}%)
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              data-testid={`assign-tenant-${prop.id}`}
                              onClick={() => {
                                const res = assignTenantToProperty(prop.id, chosenTenantId);
                                setShopFeedback(res.message);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-xs cursor-pointer shrink-0"
                            >
                              Sign Lease
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  }
                )}
              </div>
            </div>
          )}

          {economyTab === 'ecosystem' && (
            <WorldEconomyHubPanel onFeedback={setShopFeedback} />
          )}
        </div>
      )}

      {/* 3. FIREBASE CLOUD SAVE & PLAYER PROFILE MODAL */}
      {activeModal === 'profile' && (
        <div className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-xl p-6 shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <div className="text-xs font-mono-tabular text-emerald-400 uppercase">
                FIREBASE AUTHENTICATION & CLOUD FIRESTORE PERSISTENCE
              </div>
              <h2 className="font-display font-bold text-2xl text-white">
                PLAYER ACCOUNT & CLOUD SAVE
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveModal('none')}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-display font-bold text-slate-200 cursor-pointer"
            >
              CLOSE
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
              <div className="text-xs font-mono-tabular text-slate-400 uppercase">
                ACTIVE ACCOUNT SESSION
              </div>
              <div className="font-display font-bold text-lg text-white mt-1">
                {authDisplayName}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                {authUserEmail || 'Guest Mode (Local Storage + Cloud Link Ready)'}
              </div>

              <div className="mt-3 text-xs font-mono-tabular space-y-1 text-slate-300">
                <div>
                  Sync State:{' '}
                  <span className="text-emerald-400 font-semibold uppercase">
                    {saveStatus.replace('_', ' ')}
                  </span>
                </div>
                <div>
                  Save Revision: <span className="text-sky-400">#{saveRevision}</span>
                </div>
                <div>
                  Selected Platform:{' '}
                  <span className="text-amber-400 uppercase">{selectedPlatform}</span>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-2">
                {!authUserUid ? (
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    className="w-full py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
                  >
                    SIGN IN WITH GOOGLE (LINK CLOUD SAVE)
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-display font-bold text-xs cursor-pointer"
                  >
                    SIGN OUT TO GUEST MODE
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => saveGameToStorage()}
                    className="py-2 rounded-lg bg-emerald-500/20 border border-emerald-500/50 hover:bg-emerald-500/30 text-emerald-300 font-display font-bold text-xs cursor-pointer"
                  >
                    SAVE NOW
                  </button>
                  <button
                    type="button"
                    onClick={() => loadGameFromStorage()}
                    className="py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-display font-bold text-xs cursor-pointer"
                  >
                    LOAD SAVE
                  </button>
                </div>
              </div>

              {authMessage && (
                <p className="mt-3 text-xs text-sky-300 leading-relaxed">{authMessage}</p>
              )}
            </div>

            {/* Building Access & World Progression Summary */}
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-4">
              <div className="text-xs font-mono-tabular text-amber-400 uppercase">
                VICE BAY BUILDING INTERIORS & ACCESS
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Walk directly inside accessible interiors (Apex Showroom, Coral Galleria Boutique,
                and Veridian Lofts Residence). Restricted towers unlock via missions.
              </p>

              <div className="mt-3 space-y-2 max-h-56 overflow-y-auto pr-1">
                {VICE_BAY_BUILDINGS.map((b) => {
                  const isUnlocked =
                    b.initiallyUnlocked || unlockedBuildingIds.includes(b.id);
                  return (
                    <div
                      key={b.id}
                      className="p-2.5 rounded bg-slate-900/90 border border-slate-800 flex items-start justify-between gap-2"
                    >
                      <div>
                        <div className="font-display font-bold text-xs text-slate-100">
                          {b.name}
                        </div>
                        <div className="text-[11px] text-slate-400">{b.purpose}</div>
                      </div>
                      <span
                        className={`text-[10px] font-mono-tabular font-bold px-2 py-0.5 rounded shrink-0 ${
                          isUnlocked
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {b.enterable ? '3D INTERIOR' : isUnlocked ? 'UNLOCKED' : 'LOCKED'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. 600,000 LIVING CITIZENS POPULATION SIMULATOR, NAMED CAST & VOICE REGISTRY MODAL */}
      {activeModal === 'npcs' && (
        <div
          className="w-full max-w-5xl bg-slate-900 border border-slate-700 rounded-xl p-6 shadow-2xl"
          data-testid="npcs-modal"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <div className="text-xs font-mono-tabular text-sky-400 uppercase">
                4-TIER SPATIAL LOD POPULATION SIMULATOR · {TOTAL_ISLAND_POPULATION.toLocaleString()} UNIQUE CITIZENS ACROSS 10 ZONES
              </div>
              <h2 className="font-display font-bold text-2xl text-white">
                LIVING POPULATION OF URBANVERSE (600,000 CITIZENS)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveModal('none')}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-display font-bold text-slate-200 cursor-pointer"
            >
              CLOSE
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2 border-b border-slate-800 pb-3">
            {(
              [
                { id: 'vice_bay_living', label: `1. Vice Bay Living Citizens (${VICE_BAY_CITIZENS.length} Active 3D NPCs)` },
                { id: 'overview', label: '2. 4-Tier Spatial LOD & 10-Zone Census (600,000)' },
                { id: 'cast', label: '3. Named Story Cast & Voice Synthesis (9 Characters)' },
                { id: 'registry', label: '4. Citizen Inspector (#000001 – #600000)' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                data-testid={`citizen-tab-${t.id}`}
                onClick={() => setCitizenTab(t.id)}
                className={`px-3.5 py-1.5 rounded-lg font-display font-bold text-xs transition-colors cursor-pointer ${
                  citizenTab === t.id
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-slate-950 border border-slate-800 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {citizenTab === 'vice_bay_living' && (
            <div className="mt-4 space-y-4 max-h-[62vh] overflow-y-auto pr-1">
              {/* Phase 6 Real Estate & Economy NPCs */}
              <div className="space-y-2" data-testid="real-estate-npcs-section">
                <div className="text-xs font-mono-tabular text-amber-400 uppercase font-bold">
                  REAL ESTATE &amp; WORLD ECONOMY SPECIALISTS ({REAL_ESTATE_ECONOMY_NPCS.length} ACTIVE 3D NPCs)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {REAL_ESTATE_ECONOMY_NPCS.map((npc) => {
                    const slot = getActiveScheduleSlot(npc, timeOfDay);
                    const convOptions = getNPCConversationOptions(npc);
                    return (
                      <div
                        key={npc.id}
                        data-testid={`real-estate-npc-${npc.id}`}
                        className="p-3.5 rounded-xl bg-slate-950 border border-amber-500/35 flex flex-col justify-between gap-2"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular">
                            <span className="text-amber-300 font-bold uppercase">
                              {npc.occupation}
                            </span>
                            <span className="text-emerald-300">
                              Active: {slot.activity}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <h3 className="font-display font-bold text-sm text-white">
                              {npc.name}
                            </h3>
                            <span className="text-[10px] font-mono-tabular text-slate-400">
                              {npc.workplace}
                            </span>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-slate-800">
                          {convOptions.slice(0, 2).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => converseWithNpcOption(npc.id, opt.id)}
                              className="px-2 py-1 rounded bg-slate-900 hover:bg-amber-500/20 border border-slate-700 text-left text-[11px] font-display text-amber-200 cursor-pointer truncate"
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 16 Core Vice Bay Living Citizens */}
              <div className="text-xs font-mono-tabular text-sky-400 uppercase font-bold">
                VICE BAY LIVING CITIZENS ({VICE_BAY_CITIZENS.length} ACTIVE 3D NPCs)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {VICE_BAY_CITIZENS.map((citizen) => {
                  const slot = getActiveScheduleSlot(citizen, timeOfDay);
                  const distToPlayer = Math.hypot(
                    slot.targetPos.x - playerPos.x,
                    slot.targetPos.z - playerPos.z
                  );
                  const simLevel = getNPCSimulationLevel(distToPlayer);
                  const convOptions = getNPCConversationOptions(citizen);
                  return (
                    <div
                      key={citizen.id}
                      data-testid={`citizen-card-${citizen.id}`}
                      className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-2.5"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular">
                          <span className="text-sky-400 font-bold uppercase">
                            {citizen.occupation} · Age {citizen.age ?? 30} ({citizen.ageGroup ?? 'adult'})
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded font-bold uppercase ${
                              simLevel === 'nearby_full'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : simLevel === 'medium_nav'
                                ? 'bg-sky-500/20 text-sky-300'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {simLevel.replace('_', ' ')} ({Math.round(distToPlayer)}m)
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display font-bold text-base text-white">
                            {citizen.name}
                          </h3>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[11px] font-mono-tabular text-violet-300">
                              {citizen.personality}
                            </span>
                            <button
                              type="button"
                              data-testid={`citizen-open-chat-${citizen.id}`}
                              onClick={() => {
                                useGameStore.getState().setActiveConversationNpcId(citizen.id);
                                setActiveModal('npc_chat');
                              }}
                              className="px-2 py-0.5 rounded bg-sky-600/30 hover:bg-sky-500/40 border border-sky-400/50 text-[10px] font-mono-tabular font-bold text-sky-200 cursor-pointer"
                            >
                              CHAT
                            </button>
                          </div>
                        </div>

                        <div className="text-[11px] font-mono-tabular text-slate-300 space-y-0.5">
                          <div>
                            Workplace: <span className="text-white">{citizen.workplace}</span>
                          </div>
                          <div>
                            Home: <span className="text-slate-200">{citizen.homeLocation}</span>
                          </div>
                          <div>
                            Family &amp; Friends:{' '}
                            <span className="text-amber-300">
                              {citizen.familyTies ? `${citizen.familyTies} · ` : ''}
                              {citizen.friends.join(', ')}
                            </span>
                          </div>
                          <div>
                            Current Routine ({Math.floor(timeOfDay)}:00):{' '}
                            <span className="text-emerald-300">{slot.activity}</span>
                            {slot.usesTransitBus ? ' (Route 101 Bus)' : ''}
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-800 space-y-1.5">
                        <div className="text-[10px] font-mono-tabular text-slate-400 uppercase">
                          Select Conversation Topic:
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {convOptions.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              data-testid={`modal-chat-${citizen.id}-${opt.topic}`}
                              onClick={() => converseWithNpcOption(citizen.id, opt.id)}
                              className="px-2.5 py-1.5 rounded bg-slate-900 hover:bg-sky-500/25 border border-slate-700 hover:border-sky-400/60 text-left text-[11px] font-display text-sky-200 transition-colors cursor-pointer truncate"
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {citizenTab === 'overview' && (() => {
            const telemetry = getSpatialSimulationTelemetry(timeOfDay, VICE_BAY_CITIZENS.length);
            return (
              <div className="mt-4 space-y-4 max-h-[62vh] overflow-y-auto pr-1">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-lg bg-slate-950 border border-emerald-500/40">
                    <div className="text-[10px] font-mono-tabular text-emerald-400 uppercase">
                      TIER 1: NEARBY (&lt;45m)
                    </div>
                    <div className="text-lg font-mono-tabular font-bold text-white mt-0.5">
                      {telemetry.nearbyFull3DCount} Active 3D + Voice
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Full rig, gait, conversation memory & speech
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-950 border border-sky-500/40">
                    <div className="text-[10px] font-mono-tabular text-sky-400 uppercase">
                      TIER 2: MEDIUM (45–160m)
                    </div>
                    <div className="text-lg font-mono-tabular font-bold text-white mt-0.5">
                      {telemetry.mediumScheduledCount} Scheduled
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Simplified movement & daily routines
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-950 border border-amber-500/40">
                    <div className="text-[10px] font-mono-tabular text-amber-400 uppercase">
                      TIER 3: DISTANT (160–400m)
                    </div>
                    <div className="text-lg font-mono-tabular font-bold text-white mt-0.5">
                      {telemetry.distantBackgroundCount} Background
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Lightweight crowd & traffic flow
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-950 border border-purple-500/40">
                    <div className="text-[10px] font-mono-tabular text-purple-400 uppercase">
                      TIER 4: MACRO ISLAND
                    </div>
                    <div className="text-lg font-mono-tabular font-bold text-white mt-0.5">
                      {telemetry.unloadedStatisticalCount.toLocaleString()} Citizens
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Statistical employment & 24h schedules
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {telemetry.activeZoneBreakdown.map((z) => (
                    <div
                      key={z.zoneId}
                      className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-display font-bold text-sm text-white">
                          {z.zoneName} (100 km²)
                        </div>
                        <div className="text-xs text-slate-400">{z.activeStatusSummary}</div>
                      </div>
                      <span className="font-mono-tabular font-bold text-xs text-sky-400 shrink-0">
                        {z.population.toLocaleString()} NPCs
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {citizenTab === 'cast' && (
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3.5 max-h-[62vh] overflow-y-auto pr-1">
              {NAMED_STORY_CAST.map((c) => (
                <div
                  key={c.id}
                  className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-mono-tabular">
                      <span className="text-sky-400 font-bold uppercase">{c.roleTitle}</span>
                      <span className="text-amber-300">{c.voiceProfile.timbre}</span>
                    </div>
                    <h3 className="font-display font-bold text-lg text-white mt-0.5">{c.name}</h3>
                    <div className="text-xs text-slate-400">
                      {c.occupation} · Personality: {c.personality}
                    </div>
                    <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{c.bio}</p>
                    <div className="mt-2 p-2 rounded bg-slate-900 border border-slate-800 text-xs italic text-sky-200">
                      “{c.signatureQuote}”
                    </div>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between">
                    <span className="text-[11px] font-mono-tabular text-slate-400">
                      Pitch {c.voiceProfile.pitch}x · Rate {c.voiceProfile.rate}x
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        speakCitizenVoiceLine(c.name, c.signatureQuote, c.voiceProfile, !audioMuted)
                      }
                      className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
                    >
                      🔊 Speak Voice Line
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {citizenTab === 'registry' && (() => {
            const cit = getCitizenById(citizenLookupId - 1);
            const currentAct = cit.currentActivityAtHour(timeOfDay);
            return (
              <div className="mt-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="flex items-center gap-2">
                    <label htmlFor="citizen-id-input" className="text-xs font-mono-tabular text-slate-300">
                      Inspect Citizen ID (1 – 600,000):
                    </label>
                    <input
                      id="citizen-id-input"
                      type="number"
                      min={1}
                      max={600000}
                      value={citizenLookupId}
                      onChange={(e) =>
                        setCitizenLookupId(
                          Math.max(1, Math.min(600000, parseInt(e.target.value, 10) || 1))
                        )
                      }
                      className="w-32 px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-xs font-mono-tabular text-white"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[1, 45210, 142005, 289400, 412800, 600000].map((sampleId) => (
                      <button
                        key={sampleId}
                        type="button"
                        onClick={() => setCitizenLookupId(sampleId)}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-mono-tabular text-sky-300 cursor-pointer"
                      >
                        #{String(sampleId).padStart(6, '0')}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-slate-950 border border-sky-500/40 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded bg-sky-500/20 text-sky-300 font-mono-tabular font-bold text-xs">
                        {cit.citizenId}
                      </span>
                      <span className="text-xs font-mono-tabular text-amber-400">
                        {cit.ageGroup} ({cit.age} yrs) · {cit.personality}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-xl text-white">{cit.fullName}</h3>
                    <div className="text-xs text-slate-300 space-y-1 font-mono-tabular">
                      <div>
                        Occupation: <span className="text-emerald-300">{cit.occupation}</span> ($
                        {cit.monthlyIncome.toLocaleString()}/mo)
                      </div>
                      <div>
                        Home Zone: <span className="text-sky-300">{cit.homeZoneName}</span> (
                        {cit.homeAddress})
                      </div>
                      <div>
                        Workplace: <span className="text-white">{cit.workplaceName}</span>
                      </div>
                      <div>
                        Appearance: {cit.appearance.outfitStyle} · {cit.appearance.accessory}
                      </div>
                      <div>
                        Voice Profile: {cit.voiceProfile.timbre} (Pitch {cit.voiceProfile.pitch}x,
                        Rate {cit.voiceProfile.rate}x)
                      </div>
                    </div>
                    <p className="text-xs text-slate-400 pt-1">{cit.personalStoryHook}</p>
                  </div>

                  <div className="space-y-2.5 flex flex-col justify-between">
                    <div>
                      <div className="text-xs font-mono-tabular text-amber-400 uppercase">
                        CURRENT SCHEDULE ({Math.floor(timeOfDay)}:00)
                      </div>
                      <div className="text-sm font-display font-bold text-white mt-0.5">
                        {currentAct.activity} @ {currentAct.location}
                      </div>
                      <div className="mt-2 p-2.5 rounded bg-slate-900 border border-slate-800 text-xs italic text-sky-200">
                        “{currentAct.dialogueLine}”
                      </div>
                      <div className="mt-3 space-y-1 text-[11px] font-mono-tabular text-slate-300">
                        {cit.schedule.map((slot) => (
                          <div key={slot.period}>
                            <span className="text-slate-400">{slot.period}:</span> {slot.activity}
                          </div>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        speakCitizenVoiceLine(
                          cit.fullName,
                          currentAct.dialogueLine,
                          cit.voiceProfile,
                          !audioMuted
                        )
                      }
                      className="w-full py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
                    >
                      🔊 Speak {cit.fullName}’s Voice Line
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* 6. 1,200+ MISSIONS, 10 STORY CHAPTERS, PHOENIX CARTER & CELESTE MORGAN ROMANCE & 16 ENDINGS MODAL */}
      {activeModal === 'missions' && (
        <div
          className="w-full max-w-5xl bg-slate-900 border border-slate-700 rounded-xl p-6 shadow-2xl"
          data-testid="missions-modal"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <div className="text-xs font-mono-tabular text-sky-400 uppercase">
                10 STORY CHAPTERS · {TOTAL_MISSION_DATABASE_COUNT.toLocaleString()} MISSIONS ACROSS 13 CATEGORIES · 16 CALCULATED ENDINGS
              </div>
              <h2 className="font-display font-bold text-2xl text-white">
                CAMPAIGN STORY, 1,200 MISSIONS & RELATIONSHIP
              </h2>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-emerald-500/40 text-xs font-mono-tabular text-emerald-300">
                Completed:{' '}
                {
                  new Set([
                    ...completedMissionIds,
                    ...completedWorldMissionIds,
                    ...campaign.completedCampaignMissionIds,
                  ]).size
                }{' '}
                / {TOTAL_MISSION_DATABASE_COUNT}
              </div>
              <button
                type="button"
                onClick={() => setActiveModal('none')}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-display font-bold text-slate-200 cursor-pointer"
              >
                CLOSE
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-nowrap sm:flex-wrap overflow-x-auto gap-1.5 sm:gap-2 border-b border-slate-800 pb-3">
            {(
              [
                { id: 'chapters', label: '1. 10 Story Chapters' },
                { id: 'database', label: `2. 1,200 Missions (9 Cats)` },
                { id: 'romance', label: `3. Cast & Celeste (${celesteRelationshipScore}%)` },
                { id: 'endings', label: '4. 16 Endings' },
                { id: 'history', label: `5. History (${missionHistory.length})` },
                { id: 'vice_bay_phase1', label: '6. Vice Bay (12/12)' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                data-testid={`mission-tab-${t.id}`}
                onClick={() => setMissionTab(t.id)}
                className={`px-3 py-1.5 rounded-lg font-display font-bold text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  missionTab === t.id
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-slate-950 border border-slate-800 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* SUB-TAB 1: 10-CHAPTER PLAYABLE STORY CAMPAIGN + 3D WORLD TRIGGERS */}
          {missionTab === 'chapters' && (() => {
            const chapterSummaries = calculateChapterProgressSummary(campaign);
            const selectedChapterDef =
              TEN_STORY_CHAPTERS.find((c) => c.chapterNumber === selectedChapterFilter) ??
              TEN_STORY_CHAPTERS[0];
            const selectedChapterMissions = PLAYABLE_STORY_MISSIONS.filter(
              (m) => m.category === 'main_story' && m.chapterNumber === selectedChapterFilter
            );
            const isSelectedChapterUnlocked = campaign.unlockedChapter >= selectedChapterFilter;

            return (
              <div className="mt-4 space-y-4 max-h-[62vh] overflow-y-auto pr-1">
                {/* 10-Chapter Interactive Strip */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-mono-tabular text-sky-400 uppercase font-bold">
                      10-CHAPTER MAIN STORY CAMPAIGN — PHOENIX CARTER & CELESTE MORGAN
                    </div>
                    <div className="text-[11px] font-mono-tabular text-amber-300">
                      Unlocked: Chapter {campaign.unlockedChapter} / 10 · Handcrafted Completed:{' '}
                      {campaign.completedCampaignMissionIds.length} / {PLAYABLE_STORY_MISSIONS.length}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {chapterSummaries.map((ch) => {
                      const isSelected = ch.chapterNumber === selectedChapterFilter;
                      return (
                        <button
                          key={ch.chapterNumber}
                          type="button"
                          data-testid={`campaign-chapter-btn-${ch.chapterNumber}`}
                          onClick={() => setSelectedChapterFilter(ch.chapterNumber)}
                          className={`p-2.5 rounded-lg border text-left transition cursor-pointer ${
                            isSelected
                              ? 'bg-sky-500/20 border-sky-400 text-white'
                              : ch.unlocked
                                ? 'bg-slate-950 border-slate-700 hover:border-slate-500 text-slate-200'
                                : 'bg-slate-950/50 border-slate-800/80 text-slate-400 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] font-mono-tabular">
                            <span className="font-bold text-sky-300">CH {ch.chapterNumber}</span>
                            <span
                              className={
                                ch.progressPercent === 100
                                  ? 'text-emerald-400 font-bold'
                                  : ch.unlocked
                                    ? 'text-amber-300'
                                    : 'text-slate-500'
                              }
                            >
                              {ch.unlocked ? `${ch.progressPercent}%` : 'LOCKED'}
                            </span>
                          </div>
                          <div className="text-[11px] font-display font-bold truncate mt-0.5">
                            {ch.title.replace(/^Chapter \d+\s*[—–-]\s*/, '')}
                          </div>
                          <div className="mt-1.5 w-full h-1 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-sky-400 to-emerald-400"
                              style={{ width: `${ch.progressPercent}%` }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Selected Chapter Briefing + Playable Multi-Step Missions */}
                <div className="p-4 rounded-xl bg-slate-950 border border-sky-500/35 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-mono-tabular text-amber-300 uppercase font-bold">
                        {selectedChapterDef.focusZoneId.replace(/_/g, ' ')} · Cast:{' '}
                        {selectedChapterDef.keyCharacters.join(', ')}
                      </div>
                      <h3 className="font-display font-bold text-lg text-white mt-0.5">
                        {selectedChapterDef.title}
                      </h3>
                      <p className="text-xs text-slate-300 mt-1">{selectedChapterDef.summary}</p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded text-[11px] font-mono-tabular font-bold ${
                        isSelectedChapterUnlocked
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}
                    >
                      {isSelectedChapterUnlocked
                        ? 'CHAPTER UNLOCKED'
                        : `COMPLETE CH ${selectedChapterFilter - 1} TO UNLOCK`}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {selectedChapterMissions.map((m) => {
                      const mState = getMissionStateForPlayer(m, campaign);
                      const prereq = evaluateMissionPrerequisites(m, campaign);
                      const isLocked = mState === 'locked';
                      const isDone = mState === 'completed';
                      const isFailed = mState === 'failed';
                      const isActive = mState === 'active';
                      return (
                        <div
                          key={m.id}
                          data-testid={`campaign-mission-card-${m.id}`}
                          className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            isActive
                              ? 'bg-sky-950/40 border-sky-400'
                              : isDone
                                ? 'bg-slate-900/90 border-emerald-500/50'
                                : isFailed
                                  ? 'bg-slate-900/90 border-rose-500/50'
                                  : 'bg-slate-900/80 border-slate-800'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tabular">
                              <span className="text-sky-300 font-bold">{m.regionLabel}</span>
                              <span className="text-slate-500">·</span>
                              <span className="text-slate-300">
                                {m.objectives.length} Objectives
                              </span>
                              <span className="text-slate-500">·</span>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  isActive
                                    ? 'bg-sky-500 text-slate-950'
                                    : isDone
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : isFailed
                                        ? 'bg-rose-500/20 text-rose-300'
                                        : isLocked
                                          ? 'bg-slate-800 text-slate-400'
                                          : 'bg-amber-500/20 text-amber-300'
                                }`}
                              >
                                {mState}
                              </span>
                            </div>
                            <h4 className="font-display font-bold text-sm sm:text-base text-white mt-1">
                              {m.title}
                            </h4>
                            <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                              {m.description}
                            </p>
                            <div className="mt-1 text-[11px] text-slate-400">
                              Cast: {m.requiredCharacters.join(', ')}
                            </div>
                            {isLocked && prereq.reason && (
                              <div className="mt-1 text-[11px] font-semibold text-amber-300/90">
                                Prerequisite: {prereq.reason}
                              </div>
                            )}
                          </div>

                          <div className="flex flex-col sm:items-end gap-1.5 shrink-0">
                            <div className="text-xs font-mono-tabular text-emerald-300 font-bold">
                              +${m.rewards.cash.toLocaleString()} · +{m.rewards.reputation} Rep
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                disabled={isLocked}
                                data-testid={`play-campaign-mission-${m.id}`}
                                onClick={() => startCampaignMission(m.id, false)}
                                className={`px-3 py-1.5 rounded-lg font-display font-bold text-xs whitespace-nowrap transition ${
                                  isLocked
                                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                    : isFailed
                                      ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                                      : isDone
                                        ? 'bg-slate-700 hover:bg-slate-600 text-slate-100 cursor-pointer'
                                        : 'bg-sky-400 hover:bg-sky-300 text-slate-950 cursor-pointer'
                                }`}
                              >
                                {isLocked
                                  ? 'Locked'
                                  : isFailed
                                    ? 'Retry Mission'
                                    : isDone
                                      ? 'Replay (No Dup Reward)'
                                      : 'Play Mission'}
                              </button>
                              {!isLocked && (
                                <button
                                  type="button"
                                  onClick={() => startCampaignMission(m.id, true)}
                                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-200 font-display font-bold text-xs cursor-pointer whitespace-nowrap"
                                >
                                  Play & Travel
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Legacy Vice Bay 3D Triggers preserved cleanly */}
                <div className="pt-2 border-t border-slate-800 space-y-2">
                  <div className="text-xs font-mono-tabular text-amber-400 uppercase font-bold">
                    VICE BAY 3D BUILDING-UNLOCK MISSION TRIGGERS
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    {INITIAL_MISSIONS.map((m) => {
                      const isCurrent = m.id === activeMissionId;
                      const isCompleted = completedMissionIds.includes(m.id);
                      const unlockedBldg = VICE_BAY_BUILDINGS.find(
                        (b) => b.id === m.unlocksBuildingId
                      );
                      return (
                        <div
                          key={m.id}
                          className={`p-3 rounded-lg border flex flex-col justify-between gap-2 ${
                            isCurrent
                              ? 'bg-slate-950 border-sky-500/80'
                              : 'bg-slate-950/60 border-slate-800'
                          }`}
                        >
                          <div>
                            <div className="text-[10px] font-mono-tabular text-sky-400 font-bold">
                              3D TRIGGER {m.number} {isCompleted ? '· COMPLETED' : ''}
                            </div>
                            <h4 className="font-display font-bold text-xs text-white mt-0.5">
                              {m.title}
                            </h4>
                            {unlockedBldg && (
                              <div className="text-[10px] text-amber-300 mt-0.5">
                                Unlocks: {unlockedBldg.name}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => selectMission(m.id)}
                            className="w-full px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 font-display font-bold text-[11px] cursor-pointer"
                          >
                            {isCurrent ? 'Active Trigger' : 'Launch 3D Trigger'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* SUB-TAB 2: 9-CATEGORY HANDCRAFTED MISSIONS + 1,200-MISSION SCALABLE CATALOGUE */}
          {missionTab === 'database' && (() => {
            const phase7Categories: Array<{ id: 'all' | CampaignMissionCategory; label: string }> = [
              { id: 'all', label: `All Handcrafted (${PLAYABLE_STORY_MISSIONS.length})` },
              { id: 'main_story', label: 'Main Story' },
              { id: 'side', label: 'Side Missions' },
              { id: 'character', label: 'Character' },
              { id: 'business', label: 'Business' },
              { id: 'property', label: 'Property' },
              { id: 'exploration', label: 'Exploration' },
              { id: 'transportation', label: 'Transportation' },
              { id: 'random_event', label: 'Random Events' },
              { id: 'special', label: 'Special' },
            ];
            const filteredHandcrafted = PLAYABLE_STORY_MISSIONS.filter(
              (m) => selectedPhase7Category === 'all' || m.category === selectedPhase7Category
            );
            const categoryMissions = ALL_1200_MISSIONS.filter(
              (m) =>
                m.category === selectedMissionCategory &&
                (selectedMissionCategory !== 'MAIN_STORY' || m.chapterNumber === selectedChapterFilter)
            );
            return (
              <div className="mt-4 space-y-4 max-h-[60vh] overflow-y-auto pr-1">
                {/* 9-Category Handcrafted Playable Missions */}
                <div className="p-3.5 rounded-xl bg-slate-950 border border-cyan-500/35 space-y-2.5">
                  <div className="text-xs font-mono-tabular text-cyan-300 uppercase font-bold">
                    HANDCRAFTED MULTI-STEP MISSIONS ACROSS ALL 9 CAMPAIGN CATEGORIES
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {phase7Categories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedPhase7Category(cat.id)}
                        className={`px-2.5 py-1 rounded text-[11px] font-mono-tabular cursor-pointer ${
                          selectedPhase7Category === cat.id
                            ? 'bg-cyan-400 text-slate-950 font-bold'
                            : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {filteredHandcrafted.slice(0, 12).map((m) => {
                      const mState = getMissionStateForPlayer(m, campaign);
                      const isLocked = mState === 'locked';
                      return (
                        <div
                          key={m.id}
                          className="p-3 rounded-lg bg-slate-900 border border-slate-800 flex flex-col justify-between gap-2"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular">
                              <span className="text-cyan-300 font-bold uppercase">{m.categoryLabel}</span>
                              <span className="text-amber-300">{m.regionLabel}</span>
                            </div>
                            <h4 className="font-display font-bold text-xs sm:text-sm text-white mt-0.5">
                              {m.title}
                            </h4>
                            <p className="text-[11px] text-slate-300 mt-0.5 line-clamp-2">
                              {m.description}
                            </p>
                          </div>
                          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-800">
                            <span className="text-[11px] font-mono-tabular text-emerald-300 font-bold">
                              +${m.rewards.cash.toLocaleString()}
                              {m.timedSeconds ? ` · Timed ${m.timedSeconds}s` : ''}
                            </span>
                            <button
                              type="button"
                              disabled={isLocked}
                              onClick={() => startCampaignMission(m.id, false)}
                              className={`px-2.5 py-1 rounded text-[11px] font-display font-bold ${
                                isLocked
                                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                  : 'bg-cyan-400 hover:bg-cyan-300 text-slate-950 cursor-pointer'
                              }`}
                            >
                              {isLocked ? 'Locked' : mState === 'completed' ? 'Replay' : 'Play'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Scalable 1,200-Mission Catalogue (Hydratable to Live 3-Step Missions) */}
                <div className="space-y-2.5">
                  <div className="text-xs font-mono-tabular text-amber-400 uppercase font-bold">
                    SCALABLE 1,200-MISSION ISLAND DATABASE (DYNAMIC 3-STEP HYDRATION)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {CATEGORY_QUOTAS.map((q) => (
                      <button
                        key={q.category}
                        type="button"
                        onClick={() => setSelectedMissionCategory(q.category)}
                        className={`px-2.5 py-1 rounded text-[11px] font-mono-tabular cursor-pointer ${
                          selectedMissionCategory === q.category
                            ? 'bg-amber-500 text-slate-950 font-bold'
                            : 'bg-slate-950 border border-slate-800 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {q.label} ({q.count})
                      </button>
                    ))}
                  </div>

                  {selectedMissionCategory === 'MAIN_STORY' && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {TEN_STORY_CHAPTERS.map((ch) => (
                        <button
                          key={ch.chapterNumber}
                          type="button"
                          onClick={() => setSelectedChapterFilter(ch.chapterNumber)}
                          className={`px-2.5 py-1 rounded text-[11px] font-display font-bold cursor-pointer ${
                            selectedChapterFilter === ch.chapterNumber
                              ? 'bg-sky-500 text-slate-950'
                              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          Chapter {ch.chapterNumber}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {categoryMissions.slice(0, 20).map((m) => {
                      const isDone =
                        completedWorldMissionIds.includes(m.id) ||
                        campaign.completedCampaignMissionIds.includes(m.id);
                      return (
                        <div
                          key={m.id}
                          className={`p-3.5 rounded-xl border ${
                            isDone
                              ? 'bg-slate-950 border-emerald-500/60'
                              : 'bg-slate-950/90 border-slate-800'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-xs font-mono-tabular">
                              <span className="text-sky-400 font-bold">#{m.globalNumber}</span>
                              <span className="text-amber-300">{m.zoneName}</span>
                              <span className="text-slate-400">· {m.playableCharacter}</span>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  isDone
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : 'bg-slate-800 text-slate-300'
                                }`}
                              >
                                {isDone ? 'COMPLETED' : 'AVAILABLE'}
                              </span>
                            </div>
                            <span className="text-xs font-mono-tabular font-bold text-amber-400">
                              +${m.rewardCash.toLocaleString()}
                            </span>
                          </div>
                          <h4 className="font-display font-bold text-sm text-white mt-1">
                            {m.title}
                          </h4>
                          <p className="text-xs text-slate-300 mt-1">{m.summary}</p>

                          <div className="mt-2.5 pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                onClick={() => startCampaignMission(m.id, false)}
                                className="px-3 py-1 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-display font-bold cursor-pointer"
                              >
                                Play 3-Step Mission
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setGpsDestination({
                                    x: m.triggerCoordinates.x,
                                    y: 0,
                                    z: m.triggerCoordinates.z,
                                  });
                                  setActiveModal('none');
                                }}
                                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-display font-bold text-sky-300 cursor-pointer"
                              >
                                Set GPS Route
                              </button>
                            </div>

                            {m.choices ? (
                              <div className="flex flex-wrap gap-1.5">
                                {m.choices.map((ch) => (
                                  <button
                                    key={ch.id}
                                    type="button"
                                    onClick={() => completeWorldMissionWithChoice(m.id, ch)}
                                    className="px-2.5 py-1 rounded bg-indigo-600/80 hover:bg-indigo-500 text-[11px] font-display font-semibold text-white cursor-pointer"
                                    title={ch.consequenceSummary}
                                  >
                                    Choice: {ch.label}
                                  </button>
                                ))}
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => completeWorldMissionWithChoice(m.id)}
                                className="px-3 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-display font-bold cursor-pointer"
                              >
                                {isDone ? 'Replay (Reward Claimed)' : `Quick Complete`}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* SUB-TAB 3: 8 KEY CHARACTERS RELATIONSHIPS, CELESTE CAREER & DECISION LOG */}
          {missionTab === 'romance' && (
            <div className="mt-4 space-y-4 max-h-[62vh] overflow-y-auto pr-1">
              {/* 8 Key Story Characters Relationship Grid */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-mono-tabular text-sky-400 uppercase font-bold">
                    KEY STORY CHARACTER RELATIONSHIPS (8 CORE CAST MEMBERS)
                  </div>
                  <div className="text-[11px] font-mono-tabular text-slate-400">
                    Underworld: {underworldLoyaltyScore}% · Community: {communityStandingScore}%
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {STORY_CHARACTER_PROFILES.map((char) => {
                    const score = campaign.characterRelationships[char.id] ?? char.initialScore;
                    return (
                      <div
                        key={char.id}
                        data-testid={`character-rel-${char.id}`}
                        className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-display font-bold text-xs text-white truncate">
                            {char.name}
                          </span>
                          <span
                            className="font-mono-tabular text-xs font-bold"
                            style={{ color: char.accentColor }}
                          >
                            {score}%
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">{char.role}</div>
                        <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${score}%`, backgroundColor: char.accentColor }}
                          />
                        </div>
                        <div className="text-[10px] text-slate-300 leading-snug">
                          {char.ambition}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Celeste Morgan Independent Career Progression + Quality Time */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-950 border border-rose-500/40 space-y-3">
                  <div className="text-xs font-mono-tabular text-rose-400 uppercase font-bold">
                    CELESTE MORGAN — INDEPENDENT ARCHITECTURAL CAREER (STAGE {campaign.celesteCareerStage}/5)
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Celeste Morgan advances her own architectural career, civic commissions, and
                    friendships with Maya, Elena, and Daniel independently alongside Phoenix Carter.
                  </p>
                  <div className="space-y-2">
                    {CELESTE_CAREER_MILESTONES.map((ms) => {
                      const reached = campaign.celesteCareerStage >= ms.stage;
                      return (
                        <div
                          key={ms.stage}
                          className={`p-2.5 rounded-lg border text-xs ${
                            reached
                              ? 'bg-slate-900 border-rose-400/50 text-white'
                              : 'bg-slate-900/40 border-slate-800 text-slate-500'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 font-bold">
                            <span>
                              Stage {ms.stage}: {ms.title}
                            </span>
                            <span className="text-[10px] font-mono-tabular">
                              {reached ? 'REACHED' : 'UPCOMING'}
                            </span>
                          </div>
                          <div className="text-[11px] text-rose-200/90 mt-0.5">{ms.project}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {ms.friendshipNote}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                    <div className="text-xs font-mono-tabular text-amber-400 uppercase font-bold">
                      SHARED QUALITY TIME WITH CELESTE MORGAN ({celesteRelationshipScore}%)
                    </div>
                    {[
                      'Morning Espresso & Sketchbook Talk at Neon Bites Café',
                      'Sunset Coastal Drive Along Vice Bay Beach',
                      'Mountain Weekend Trip to Mirror Lake Overlook',
                      'Supporting Celeste Morgan’s Architectural Exhibition in Lakewood',
                      'Evening Dinner & Honest Conversation at Veridian Lofts',
                    ].map((act) => (
                      <div
                        key={act}
                        className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between gap-2"
                      >
                        <span className="text-xs text-slate-200">{act}</span>
                        <button
                          type="button"
                          onClick={() => spendQualityTimeWithCeleste(act)}
                          className="px-3 py-1 rounded bg-rose-500 hover:bg-rose-400 text-white font-display font-bold text-[11px] shrink-0 cursor-pointer"
                        >
                          Spend Time (+5)
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Branching Decisions & Business Opportunities Log */}
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                    <div className="text-xs font-mono-tabular text-emerald-400 uppercase font-bold">
                      RECORDED STORY DECISIONS & UNLOCKED OPPORTUNITIES
                    </div>
                    {campaign.unlockedBusinessOpportunities.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {campaign.unlockedBusinessOpportunities.map((opp) => (
                          <span
                            key={opp}
                            className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-[10px] font-bold text-emerald-300"
                          >
                            Unlocked: {opp}
                          </span>
                        ))}
                      </div>
                    )}
                    {campaign.dialogueLog.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        Play Chapter 1 missions to record branching dialogue choices and track
                        consequences here.
                      </p>
                    ) : (
                      <div className="space-y-1.5 max-h-40 overflow-y-auto">
                        {campaign.dialogueLog.slice(0, 8).map((entry, idx) => (
                          <div
                            key={`${entry.missionId}_${idx}`}
                            className="p-2 rounded bg-slate-900 border border-slate-800 text-[11px]"
                          >
                            <div className="text-cyan-300 font-bold">
                              {entry.speaker} · {entry.timeLabel}
                            </div>
                            <div className="text-white">{entry.choiceLabel}</div>
                            <div className="text-amber-300/90 text-[10px]">{entry.consequence}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SUB-TAB 4: 16 CONSEQUENCE-DRIVEN CAMPAIGN ENDINGS */}
          {missionTab === 'endings' && (() => {
            const { projectedEnding, allEndings } = evaluateAll16CampaignEndings({
              campaignState: campaign,
              netWorthDollars: credits + bankBalance,
              legitimateBusinessesOwned: ownedBusinessIds.length,
              ownedPropertiesCount: ownedPropertyIds.length,
              celesteRelationshipScore,
              underworldLoyaltyScore,
              communityStandingScore,
              cooperatedWithInspectorAdrian,
              discoveredDistrictsCount: discoveredDistricts.length,
              legalStatus: law.legalStatus,
              outstandingFines: law.outstandingFines,
            });
            const eligibleCount = allEndings.filter((e) => e.eligible).length;

            return (
              <div className="mt-4 space-y-4 max-h-[60vh] overflow-y-auto pr-1">
                <div className="p-4 rounded-xl bg-slate-950 border border-amber-500/60 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular">
                    <span className="text-amber-400 uppercase font-bold">
                      CURRENT PROJECTED CAMPAIGN ENDING (CONSEQUENCE EVALUATOR)
                    </span>
                    <span className="text-emerald-300 font-bold">
                      Eligible Endings: {eligibleCount} / 16
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-lg text-white">
                    {projectedEnding.title} ({projectedEnding.archetype})
                  </h3>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {projectedEnding.epilogueSummary}
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-2 text-[11px] font-mono-tabular">
                    <div className="p-2 rounded bg-slate-900 border border-slate-800 text-rose-300">
                      Celeste Morgan: {projectedEnding.celesteOutcome}
                    </div>
                    <div className="p-2 rounded bg-slate-900 border border-slate-800 text-amber-300">
                      Victor Moretti: {projectedEnding.victorOutcome}
                    </div>
                    <div className="p-2 rounded bg-slate-900 border border-slate-800 text-emerald-300">
                      Island Legacy: {projectedEnding.islandLegacy}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {allEndings.map((item) => {
                    const end = item.ending;
                    return (
                      <div
                        key={end.id}
                        data-testid={`ending-card-${end.id}`}
                        className={`p-3.5 rounded-xl border ${
                          item.isCurrentProjected
                            ? 'bg-slate-950 border-amber-400'
                            : item.eligible
                              ? 'bg-slate-950 border-emerald-500/60'
                              : 'bg-slate-950/75 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
                          <span className="text-sky-400 font-bold">{end.archetype}</span>
                          <span
                            className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                              item.isCurrentProjected
                                ? 'bg-amber-400 text-slate-950'
                                : item.eligible
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {item.isCurrentProjected
                              ? 'PROJECTED'
                              : item.eligible
                                ? 'ELIGIBLE'
                                : `${item.matchScore}% MATCH`}
                          </span>
                        </div>
                        <h4 className="font-display font-bold text-sm text-white mt-1">
                          {end.title}
                        </h4>
                        <p className="text-xs text-slate-300 mt-1">{end.epilogueSummary}</p>
                        <div className="mt-2 pt-1.5 border-t border-slate-800 text-[10px] font-mono-tabular text-amber-200/90">
                          Criteria: {item.requirementsSummary}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* SUB-TAB 5: SCROLLABLE COMPLETED MISSION HISTORY (PHOENIX CARTER & CELESTE MORGAN) */}
          {missionTab === 'history' && <MissionHistory />}

          {/* SUB-TAB 6: PHASE 1: VICE BAY DEVELOPMENT & COMPLETION CHECKLIST */}
          {missionTab === 'vice_bay_phase1' && <ViceBayChecklistPanel />}
        </div>
      )}

      {/* 7. PHASE 5 ADVANCED VEHICLE ECOSYSTEM, DEALERSHIP, TUNING GARAGE & ISLAND TRANSPORT MODAL */}
      {activeModal === 'garage' && (() => {
        const activeSpec =
          GARAGE_VEHICLES.find((v) => v.id === selectedVehicleId) ?? GARAGE_VEHICLES[0];
        const activeCust =
          vehicleCustomizations[activeSpec.id] ?? createDefaultCustomization(activeSpec);
        const effectiveStats = getCustomizedVehicleEffectiveStats(
          activeSpec,
          activeCust,
          activeVehicleDamage
        );
        const repairCost = calculateVehicleRepairCost(
          activeVehicleDamage,
          activeSpec.price ?? 85000
        );
        const fuelCost = Math.round(Math.max(0, 100 - vehicleFuelPercent) * 1.5);
        const totalServiceCost = Math.max(50, repairCost + fuelCost);
        const transportOptions = getIslandTransportOptions(
          playerPos.x,
          playerPos.z,
          transportFilter === 'all' ? undefined : transportFilter
        );

        return (
          <div
            className="w-full max-w-5xl bg-slate-900 border border-slate-700 rounded-xl p-6 shadow-2xl"
            data-testid="garage-modal"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <div className="text-xs font-mono-tabular text-sky-400 uppercase">
                  PHASE 5 VEHICLE ECOSYSTEM · 16 PLAYABLE CLASSES · PERSISTENT FLEET · 17-SETTLEMENT TRANSIT
                </div>
                <h2 className="font-display font-bold text-2xl text-white">
                  APEX DEALERSHIP, CUSTOM GARAGE & ISLAND TRANSPORT
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-sky-500/40 text-xs font-mono-tabular text-sky-300">
                  Active: {activeSpec.name} ({activeSpec.category}) · Fuel{' '}
                  {Math.round(vehicleFuelPercent)}% · Cond {Math.round(vehicleConditionPercent)}%
                </div>
                <button
                  type="button"
                  data-testid="garage-repair-btn"
                  onClick={() => repairAndRefuelVehicle()}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
                >
                  Service & Refuel (${totalServiceCost})
                </button>
                <button
                  type="button"
                  data-testid="garage-close-btn"
                  onClick={() => setActiveModal('none')}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-display font-bold text-slate-200 cursor-pointer"
                >
                  CLOSE
                </button>
              </div>
            </div>

            {/* 4 Sub-Tabs for Phase 5 Vehicle & Transportation Systems */}
            <div className="mt-3 flex flex-wrap gap-2 border-b border-slate-800 pb-3">
              {(
                [
                  {
                    id: 'showroom_16',
                    label: '1. 16-Class Showroom & Persistent Fleet',
                  },
                  {
                    id: 'customization',
                    label: '2. Paint, Wheels, Upgrades & Damage Service',
                  },
                  {
                    id: 'island_transport',
                    label: '3. 17-Settlement Island Transit (Bus/Taxi/Air/Harbor)',
                  },
                  {
                    id: 'catalog_212',
                    label: `4. Multi-Domain Encyclopedia (${TOTAL_VEHICLE_COUNT})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`garage-tab-${tab.id}`}
                  onClick={() => setGarageSubTab(tab.id)}
                  className={`px-3.5 py-2 rounded-lg font-display font-bold text-xs cursor-pointer transition-colors ${
                    garageSubTab === tab.id
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-950 border border-slate-800 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* SUB-TAB 1: 16 PLAYABLE VEHICLE CATEGORIES & PERSISTENT ISLAND FLEET */}
            {garageSubTab === 'showroom_16' && (
              <div className="mt-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-300">
                  <span>
                    All <strong>16 Vehicle Classes</strong> remain persistently tracked across the
                    2,050+ km² island with distance simulation tiers (
                    <span className="text-emerald-400">nearby_full</span>,{' '}
                    <span className="text-sky-400">medium_sim</span>,{' '}
                    <span className="text-amber-400">distant_lod</span>,{' '}
                    <span className="text-violet-400">unloaded_persistent</span>).
                  </span>
                  <span className="font-mono-tabular text-emerald-400">
                    Wallet: ${credits.toLocaleString()} · Bank: ${bankBalance.toLocaleString()}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[54vh] overflow-y-auto pr-1">
                  {GARAGE_VEHICLES.map((v) => {
                    const isSelected = v.id === selectedVehicleId;
                    const rec = persistentVehicleFleet.find((r) => r.specId === v.id);
                    const cust = vehicleCustomizations[v.id] ?? createDefaultCustomization(v);
                    const stats = getCustomizedVehicleEffectiveStats(v, cust, rec?.damage);
                    return (
                      <div
                        key={v.id}
                        data-testid={`showroom-card-${v.id}`}
                        className={`p-3.5 rounded-xl border flex flex-col justify-between ${
                          isSelected
                            ? 'bg-slate-950 border-sky-400 shadow-[0_0_20px_rgba(56,189,248,0.2)]'
                            : 'bg-slate-950/90 border-slate-800'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1 text-[10px] font-mono-tabular">
                            <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 font-bold uppercase">
                              {v.category}
                            </span>
                            <span className="text-emerald-400 uppercase">
                              {rec?.simulationTier ?? 'nearby_full'}
                            </span>
                          </div>

                          <div className="flex items-center justify-between mt-1.5">
                            <h3 className="font-display font-bold text-sm text-white">
                              {v.name}
                            </h3>
                            <span
                              className="w-4 h-4 rounded-full border border-white/40 shrink-0"
                              style={{ backgroundColor: cust.paintHex }}
                            />
                          </div>

                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {v.className} · {v.drivetrain ?? 'RWD'} · {v.seats ?? 2} Seats
                          </div>

                          <div className="mt-2 grid grid-cols-2 gap-1 text-[10px] font-mono-tabular text-slate-300 bg-slate-900/80 rounded p-2">
                            <div>Top Speed: {stats.topSpeedKmh} km/h</div>
                            <div>Mass: {(v.massKg ?? 1500).toLocaleString()} kg</div>
                            <div>Accel: {stats.acceleration}/10</div>
                            <div>Handling: {stats.handling}/10</div>
                            <div className="col-span-2 text-slate-400">
                              Dim: {v.lengthM ?? 4.6}m × {v.widthM ?? 1.9}m × {v.heightM ?? 1.3}m
                            </div>
                            {rec && (
                              <div className="col-span-2 text-sky-300 truncate">
                                Parked: {rec.parkedLocationLabel} ({Math.round(rec.x)}m,{' '}
                                {Math.round(rec.z)}m)
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between gap-1.5">
                          <button
                            type="button"
                            data-testid={`garage-select-${v.id}`}
                            onClick={() => selectVehicle(v.id)}
                            className={`flex-1 py-1.5 px-2.5 rounded-lg font-display font-bold text-xs cursor-pointer ${
                              isSelected
                                ? 'bg-sky-500 text-slate-950'
                                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                            }`}
                          >
                            {isSelected ? 'ACTIVE CHASSIS' : 'DELIVER / DRIVE'}
                          </button>
                          {rec && (
                            <button
                              type="button"
                              data-testid={`garage-locate-${v.id}`}
                              onClick={() => fastTravelTo(rec.x, rec.z, false)}
                              className="py-1.5 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-display font-semibold text-[11px] cursor-pointer"
                            >
                              Go to Bay
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SUB-TAB 2: VEHICLE CUSTOMIZATION, PERFORMANCE UPGRADES & NON-GRAPHIC DAMAGE SERVICE */}
            {garageSubTab === 'customization' && (
              <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4 max-h-[56vh] overflow-y-auto pr-1">
                {/* Left Column: Paint Swatches & Wheel Rim Options */}
                <div className="space-y-4 bg-slate-950 border border-slate-800 rounded-xl p-4">
                  <div>
                    <div className="text-xs font-mono-tabular text-sky-400 uppercase font-bold">
                      1. Automotive Metallic & Pearl Paint Finish ({activeSpec.name})
                    </div>
                    <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {VEHICLE_PAINT_SWATCHES.map((sw) => {
                        const isCurrent =
                          activeCust.paintHex.toLowerCase() === sw.paintHex.toLowerCase();
                        return (
                          <button
                            key={sw.id}
                            type="button"
                            data-testid={`paint-swatch-${sw.id}`}
                            onClick={() =>
                              customizeActiveVehicle(
                                { paintHex: sw.paintHex, accentHex: sw.accentHex },
                                isCurrent ? 0 : sw.price,
                                `${sw.name} Paint`
                              )
                            }
                            className={`p-2 rounded-lg border text-left flex items-center gap-2 cursor-pointer ${
                              isCurrent
                                ? 'bg-sky-500/20 border-sky-400 text-white'
                                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            <span
                              className="w-5 h-5 rounded-full border border-white/40 shrink-0"
                              style={{ backgroundColor: sw.paintHex }}
                            />
                            <div className="min-w-0">
                              <div className="text-[11px] font-display font-bold truncate">
                                {sw.name}
                              </div>
                              <div className="text-[10px] font-mono-tabular text-amber-400">
                                {isCurrent ? 'EQUIPPED' : `$${sw.price}`}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Phase 71 Paint Finish Selector */}
                  <div className="border-t border-slate-800 pt-3">
                    <div className="text-xs font-mono-tabular text-sky-400 uppercase font-bold">
                      1b. Surface Paint Finish
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {PAINT_FINISH_OPTIONS.map((fin) => {
                        const curFinish = vehiclePaintFinishes[activeSpec.id] ?? 'metallic';
                        const isFin = curFinish === fin.id;
                        return (
                          <button
                            key={fin.id}
                            type="button"
                            onClick={() =>
                              setVehiclePaintFinish(fin.id, isFin ? 0 : fin.price, fin.label)
                            }
                            className={`px-2.5 py-1 rounded-md border text-[11px] font-mono-tabular cursor-pointer ${
                              isFin
                                ? 'bg-sky-500/20 border-sky-400 text-white font-bold'
                                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            {fin.label} {isFin ? '✓' : fin.price > 0 ? `$${fin.price}` : 'Free'}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="border-t border-slate-800 pt-3">
                    <div className="text-xs font-mono-tabular text-sky-400 uppercase font-bold">
                      2. Custom Wheel Rim Package
                    </div>
                    <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {VEHICLE_WHEEL_OPTIONS.map((wOpt) => {
                        const isEquipped = activeCust.wheelStyle === wOpt.style;
                        return (
                          <button
                            key={wOpt.style}
                            type="button"
                            data-testid={`wheel-style-${wOpt.style.replace(/\s+/g, '_').toLowerCase()}`}
                            onClick={() =>
                              customizeActiveVehicle(
                                { wheelStyle: wOpt.style },
                                isEquipped ? 0 : wOpt.price,
                                `${wOpt.style} Wheels`
                              )
                            }
                            className={`p-2.5 rounded-lg border text-left flex items-center justify-between cursor-pointer ${
                              isEquipped
                                ? 'bg-sky-500/20 border-sky-400 text-white'
                                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            <div>
                              <div className="text-xs font-display font-bold">{wOpt.style}</div>
                              <div className="text-[10px] font-mono-tabular text-emerald-400">
                                +{Math.round(wOpt.gripBonus * 100)}% Grip · +
                                {wOpt.handlingBonus} Handling
                              </div>
                            </div>
                            <span className="text-xs font-mono-tabular font-bold text-amber-400">
                              {isEquipped ? 'ACTIVE' : `$${wOpt.price.toLocaleString()}`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Right Column: Performance Tuning Stages & Non-Graphic Damage Diagnostics */}
                <div className="space-y-4 bg-slate-950 border border-slate-800 rounded-xl p-4">
                  <div>
                    <div className="text-xs font-mono-tabular text-sky-400 uppercase font-bold">
                      3. Performance Powertrain, Brakes, Suspension & Tires
                    </div>
                    <div className="mt-2 space-y-2">
                      {(
                        [
                          {
                            key: 'engineStage',
                            title: 'Engine ECU & Twin-Turbo Stage',
                            current: activeCust.engineStage,
                          },
                          {
                            key: 'brakeStage',
                            title: 'Carbon-Ceramic Brake Calipers',
                            current: activeCust.brakeStage,
                          },
                          {
                            key: 'suspensionStage',
                            title: 'Active Coilover Suspension',
                            current: activeCust.suspensionStage,
                          },
                          {
                            key: 'tireStage',
                            title: 'High-Grip Tire Compound',
                            current: activeCust.tireStage,
                          },
                        ] as const
                      ).map((sys) => {
                        const nextStage = Math.min(3, sys.current + 1);
                        const nextDef = PERFORMANCE_UPGRADE_STAGES[nextStage];
                        const isMaxed = sys.current >= 3;
                        return (
                          <div
                            key={sys.key}
                            className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between gap-2"
                          >
                            <div>
                              <div className="text-xs font-display font-bold text-white">
                                {sys.title}
                              </div>
                              <div className="text-[10px] font-mono-tabular text-sky-300">
                                Current: Stage {sys.current} (
                                {PERFORMANCE_UPGRADE_STAGES[sys.current].label})
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={isMaxed}
                              data-testid={`upgrade-btn-${sys.key}`}
                              onClick={() =>
                                customizeActiveVehicle(
                                  { [sys.key]: nextStage },
                                  nextDef.price,
                                  `${sys.title} (${nextDef.label})`
                                )
                              }
                              className={`px-3 py-1.5 rounded-lg font-display font-bold text-xs ${
                                isMaxed
                                  ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                              }`}
                            >
                              {isMaxed
                                ? 'STAGE 3 MAXED'
                                : `Upgrade Stage ${nextStage} ($${nextDef.price.toLocaleString()})`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Non-Graphic Damage Diagnostics & Service Facility */}
                  <div className="border-t border-slate-800 pt-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono-tabular text-amber-400 uppercase font-bold">
                        4. Non-Graphic Vehicle Condition & Service Diagnostics
                      </span>
                      <button
                        type="button"
                        data-testid="simulate-wear-btn"
                        onClick={() => applyActiveVehicleCollisionDamage(11.5, 4.0)}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-mono-tabular text-slate-300 cursor-pointer"
                      >
                        Test Road/Impact Wear
                      </button>
                    </div>

                    <div className="mt-2 grid grid-cols-2 gap-2 text-xs font-mono-tabular">
                      {(
                        [
                          { label: 'Body Structure', val: activeVehicleDamage.bodyCondition },
                          { label: 'Paint Clearcoat', val: activeVehicleDamage.paintCondition },
                          { label: 'Engine Health', val: activeVehicleDamage.engineCondition },
                          { label: 'Tire Tread Grip', val: activeVehicleDamage.tireCondition },
                        ] as const
                      ).map((d) => (
                        <div
                          key={d.label}
                          className="p-2 rounded bg-slate-900 border border-slate-800"
                        >
                          <div className="flex justify-between text-[11px]">
                            <span className="text-slate-300">{d.label}</span>
                            <span
                              className={
                                d.val >= 80
                                  ? 'text-emerald-400 font-bold'
                                  : d.val >= 50
                                    ? 'text-amber-400 font-bold'
                                    : 'text-rose-400 font-bold'
                              }
                            >
                              {Math.round(d.val)}%
                            </span>
                          </div>
                          <div className="mt-1 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full ${
                                d.val >= 80
                                  ? 'bg-emerald-400'
                                  : d.val >= 50
                                    ? 'bg-amber-400'
                                    : 'bg-rose-500'
                              }`}
                              style={{ width: `${Math.max(5, Math.min(100, d.val))}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10px] font-mono-tabular">
                      {(
                        [
                          { label: 'Engine', val: activeVehicleExtendedCondition.engine },
                          { label: 'Body', val: activeVehicleExtendedCondition.body },
                          { label: 'Tyres', val: activeVehicleExtendedCondition.tyres },
                          { label: 'Suspension', val: activeVehicleExtendedCondition.suspension },
                          { label: 'Brakes', val: activeVehicleExtendedCondition.brakes },
                          { label: 'Battery', val: activeVehicleExtendedCondition.battery },
                          { label: 'Lighting', val: activeVehicleExtendedCondition.lighting },
                          { label: 'Clean', val: 100 - activeVehicleExtendedCondition.dirtLevel },
                        ] as const
                      ).map((c) => (
                        <div key={c.label} className="p-1.5 rounded bg-slate-900 border border-slate-800 flex justify-between">
                          <span className="text-slate-400">{c.label}</span>
                          <span className={c.val >= 80 ? 'text-emerald-400 font-bold' : c.val >= 50 ? 'text-amber-400 font-bold' : 'text-rose-400 font-bold'}>
                            {Math.round(c.val)}%
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {MAINTENANCE_SERVICE_CATALOG.filter((sv) => sv.id !== 'full_overhaul').slice(0, 6).map((sv) => {
                        const quote = calculateServiceQuote(sv.id, activeVehicleExtendedCondition, activeSpec.price ?? 85000, REPAIR_WORKSHOPS[0]);
                        return (
                          <button
                            key={sv.id}
                            type="button"
                            disabled={!quote.needed}
                            onClick={() => {
                              if (sv.audioMode === 'clean') soundEngine.playCleanWashPulse();
                              else soundEngine.playRepairToolPulse();
                              performVehicleMaintenanceService(sv.id, REPAIR_WORKSHOPS[0].id);
                            }}
                            className={`px-2 py-1 rounded text-[10px] font-mono-tabular border ${
                              quote.needed
                                ? 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-sky-300 cursor-pointer'
                                : 'bg-slate-950 border-slate-900 text-slate-600 cursor-default'
                            }`}
                          >
                            {sv.label.split(' ')[0]} {quote.needed ? `($${quote.costCredits})` : 'OK'}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playCleanWashPulse();
                          performVehicleMaintenanceService('exterior_cleaning', REPAIR_WORKSHOPS[0].id);
                        }}
                        className="px-2 py-1 rounded text-[10px] font-mono-tabular border bg-cyan-950/60 hover:bg-cyan-900/70 border-cyan-700 text-cyan-300 cursor-pointer"
                      >
                        Detail Wash
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                      <div className="text-xs font-mono-tabular text-slate-300">
                        Dynamic Repair (${repairCost}) + Fuel Top-Up (${fuelCost})
                      </div>
                      <button
                        type="button"
                        data-testid="service-overhaul-btn"
                        onClick={() => {
                          soundEngine.playRepairToolPulse();
                          repairAndRefuelVehicle();
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
                      >
                        Restore 100% Condition (${totalServiceCost})
                      </button>
                    </div>

                    {activeVehicleExtendedCondition.maintenanceHistory.length > 0 && (
                      <div className="mt-2 max-h-20 overflow-y-auto space-y-1 text-[10px] font-mono-tabular text-slate-400 border-t border-slate-800 pt-2">
                        {activeVehicleExtendedCondition.maintenanceHistory.slice(0, 4).map((h) => (
                          <div key={h.id} className="flex justify-between">
                            <span className="truncate pr-2">{h.serviceLabel}</span>
                            <span className="text-amber-300 shrink-0">-${h.costCredits}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* SUB-TAB 3: 17-SETTLEMENT ISLAND-WIDE TRANSPORTATION NETWORK */}
            {garageSubTab === 'island_transport' && (
              <div className="mt-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'all', label: 'All Island Services' },
                        { id: 'bus', label: 'Intercity Bus Routes (17)' },
                        { id: 'taxi', label: 'Yellow Cab Taxi Dispatch (17)' },
                        { id: 'airport', label: 'Airport Shuttle & Flights (6)' },
                        { id: 'harbor_boat', label: 'Harbor & Water-Taxi (8)' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        data-testid={`transport-filter-${f.id}`}
                        onClick={() => setTransportFilter(f.id)}
                        className={`px-3 py-1.5 rounded-lg font-display font-bold text-xs cursor-pointer ${
                          transportFilter === f.id
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-950 border border-slate-800 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs font-mono-tabular text-slate-400">
                    Personal vehicles remain parked persistently at their world coordinates
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[52vh] overflow-y-auto pr-1">
                  {transportOptions.map((opt) => (
                    <div
                      key={opt.id}
                      data-testid={`transport-card-${opt.id}`}
                      className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between text-[10px] font-mono-tabular">
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold uppercase">
                            {opt.serviceType.replace('_', ' ')}
                          </span>
                          <span className="text-sky-300">
                            {(opt.distanceMeters / 1000).toFixed(1)} km · ~{opt.travelTimeMinutes}{' '}
                            min
                          </span>
                        </div>
                        <h3 className="font-display font-bold text-sm text-white mt-1.5">
                          {opt.destinationName}
                        </h3>
                        <div className="text-[11px] text-slate-400">{opt.destinationZone}</div>
                        <div className="text-[11px] font-mono-tabular text-sky-400 mt-1">
                          {opt.routeLineName}
                        </div>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between">
                        <span className="font-mono-tabular font-bold text-xs text-emerald-400">
                          Fare: ${opt.fareCredits}
                        </span>
                        <button
                          type="button"
                          data-testid={`transport-ride-${opt.id}`}
                          onClick={() => useIslandTransportService(opt.id)}
                          className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
                        >
                          Board / Dispatch
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SUB-TAB 4: 212-VEHICLE MULTI-DOMAIN ENCYCLOPEDIA */}
            {garageSubTab === 'catalog_212' && (
              <>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { code: 'A_AIRCRAFT', label: 'A. Aircraft (24)' },
                        { code: 'B_WATER', label: 'B. Water & Subs (26)' },
                        { code: 'C_RAIL', label: 'C. Rail & Trains (14)' },
                        { code: 'D_RECREATIONAL', label: 'D. Recreational & RC (26)' },
                        { code: 'E_INDUSTRIAL', label: 'E. Industrial & HVY (36)' },
                        { code: 'F_ROAD_CARS', label: 'F. Cars & Road (62)' },
                        { code: 'G_MOTORCYCLES', label: 'G. Motorcycles (24)' },
                      ] as const
                    ).map((cat) => (
                      <button
                        key={cat.code}
                        type="button"
                        data-testid={`garage-cat-${cat.code}`}
                        onClick={() => setGarageCategory(cat.code)}
                        className={`px-3 py-1.5 rounded-lg font-display font-bold text-xs cursor-pointer ${
                          garageCategory === cat.code
                            ? 'bg-sky-500 text-slate-950'
                            : 'bg-slate-950 border border-slate-800 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  <input
                    type="text"
                    placeholder="Search 212 vehicles (e.g. Brute, HVY, Seaplane)..."
                    value={garageSearch}
                    onChange={(e) => setGarageSearch(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white w-full sm:w-64"
                  />
                </div>

                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 max-h-[50vh] overflow-y-auto pr-1">
                  {VEHICLE_CATALOG.filter((v) =>
                    garageSearch.trim().length > 0
                      ? v.name.toLowerCase().includes(garageSearch.toLowerCase()) ||
                        v.subCategory.toLowerCase().includes(garageSearch.toLowerCase()) ||
                        v.manufacturer.toLowerCase().includes(garageSearch.toLowerCase())
                      : v.category === garageCategory
                  ).map((v) => {
                    const isOwned = ownedCatalogVehicleIds.includes(v.id);
                    const isEquipped = activeCatalogVehicleId === v.id;
                    return (
                      <div
                        key={v.id}
                        className={`p-3.5 rounded-xl border flex flex-col justify-between ${
                          isEquipped
                            ? 'bg-slate-950 border-sky-400'
                            : isOwned
                              ? 'bg-slate-950 border-emerald-500/50'
                              : 'bg-slate-950/80 border-slate-800'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between text-[10px] font-mono-tabular">
                            <span className="text-sky-400 font-bold uppercase">
                              #{v.codeNumber} · {v.subCategory}
                            </span>
                            <span className="text-slate-400">
                              {v.drivetrain} · {v.physicsDomain.replace('_', ' ')}
                            </span>
                          </div>
                          <div className="flex items-center justify-between mt-1">
                            <h3 className="font-display font-bold text-sm text-white">{v.name}</h3>
                            <span
                              className="w-4 h-4 rounded-full border border-white/30 shrink-0"
                              style={{ backgroundColor: v.primaryColorHex }}
                            />
                          </div>
                          <div className="mt-2 grid grid-cols-3 gap-1 text-[11px] font-mono-tabular text-slate-300">
                            <div>Speed: {v.topSpeedKmh} km/h</div>
                            <div>Mass: {v.massKg.toLocaleString()} kg</div>
                            <div>Power: {v.enginePowerKw} kW</div>
                          </div>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between">
                          <span className="font-mono-tabular font-bold text-xs text-amber-400">
                            ${v.price.toLocaleString()}
                          </span>
                          <button
                            type="button"
                            onClick={() => buyOrSpawnCatalogVehicle(v.id)}
                            className={`px-3 py-1.5 rounded-lg font-display font-bold text-xs cursor-pointer ${
                              isEquipped
                                ? 'bg-sky-500 text-slate-950'
                                : isOwned
                                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            }`}
                          >
                            {isEquipped ? 'ACTIVE VEHICLE' : isOwned ? 'DELIVER / SPAWN' : 'PURCHASE'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        );
      })()}

      {/* 8. CENTRAL ORGANIZED SETTINGS MODAL */}
      {activeModal === 'settings' && (
        <div
          className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-slate-900 border border-slate-700 rounded-2xl p-5 sm:p-6 shadow-2xl"
          data-testid="central-settings-modal"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <div className="text-xs font-mono-tabular text-sky-400 uppercase tracking-widest">
                URBANVERSE · CENTRAL SETTINGS
              </div>
              <h2 className="font-display font-bold text-2xl text-white">
                SETTINGS
              </h2>
            </div>
            <button
              type="button"
              data-testid="close-settings-btn"
              onClick={() => setActiveModal('none')}
              className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-xs font-display font-bold text-slate-950 cursor-pointer"
            >
              DONE
            </button>
          </div>

          <div className="mt-5 space-y-6">
            {/* A. TIME & ENVIRONMENT */}
            <section className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 space-y-4">
              <div className="text-xs font-display font-extrabold uppercase tracking-wider text-amber-300">
                Time & Environment
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  data-testid="toggle-auto-time-btn"
                  onClick={() => setAutoTimeCycle(!autoTimeCycle)}
                  className={`py-2.5 px-3 rounded-lg border text-xs font-display font-bold cursor-pointer ${
                    autoTimeCycle
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                      : 'bg-slate-900 border-slate-700 text-slate-300'
                  }`}
                >
                  Auto Day/Night Cycle: {autoTimeCycle ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  data-testid="toggle-pause-time-btn"
                  onClick={() => setTimeProgressionPaused(!timeProgressionPaused)}
                  className={`py-2.5 px-3 rounded-lg border text-xs font-display font-bold cursor-pointer ${
                    timeProgressionPaused
                      ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                      : 'bg-slate-900 border-slate-700 text-slate-200'
                  }`}
                >
                  {timeProgressionPaused ? 'Time Progression: PAUSED' : 'Time Progression: LIVE'}
                </button>
              </div>

              <div>
                <label
                  htmlFor="time-of-day-slider"
                  className="flex justify-between text-xs font-semibold text-slate-200 mb-1"
                >
                  <span>Manual Time of Day</span>
                  <span className="font-mono-tabular text-sky-400">
                    {String(Math.floor(timeOfDay)).padStart(2, '0')}:
                    {timeOfDay % 1 >= 0.5 ? '30' : '00'}
                  </span>
                </label>
                <input
                  id="time-of-day-slider"
                  data-testid="time-of-day-slider"
                  type="range"
                  min={0}
                  max={23.5}
                  step={0.5}
                  value={timeOfDay}
                  onChange={(e) => setTimeOfDay(parseFloat(e.target.value))}
                  className="w-full accent-sky-500 cursor-pointer"
                />
                <div className="grid grid-cols-4 gap-1.5 mt-2">
                  {[
                    { label: 'Dawn (06:00)', hour: 6 },
                    { label: 'Noon (12:00)', hour: 12 },
                    { label: 'Sunset (18:00)', hour: 18 },
                    { label: 'Night (23:00)', hour: 23 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setTimeOfDay(preset.hour)}
                      className="py-1.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-mono-tabular text-slate-200 cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-2">
                  Season
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(['spring', 'summer', 'autumn', 'winter'] as SeasonState[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      data-testid={`season-btn-${s}`}
                      onClick={() => setSeason(s)}
                      className={`py-2 rounded-lg font-display font-bold text-xs uppercase cursor-pointer ${
                        season === s
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-slate-200">
                    Weather
                  </label>
                  <button
                    type="button"
                    onClick={() => setAutoWeatherCycle(!autoWeatherCycle)}
                    className={`px-2.5 py-1 rounded text-[11px] font-mono-tabular font-bold cursor-pointer ${
                      autoWeatherCycle
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    Auto-Cycle: {autoWeatherCycle ? 'ON' : 'OFF'}
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      'clear',
                      'overcast',
                      'rain',
                      'cloudy',
                      'heavy_rain',
                      'fog',
                      'storm',
                      'snow',
                    ] as WeatherState[]
                  ).map((w) => (
                    <button
                      key={w}
                      type="button"
                      data-testid={`weather-btn-${w}`}
                      onClick={() => setWeather(w)}
                      className={`py-1.5 px-1 rounded-lg font-display font-bold text-[10px] uppercase cursor-pointer ${
                        weather === w
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {w.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* B. GRAPHICS & DISPLAY */}
            <section className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 space-y-3">
              <div className="text-xs font-display font-extrabold uppercase tracking-wider text-sky-300">
                Graphics & Display
              </div>
              <div className="grid grid-cols-4 gap-2">
                {(['Low', 'Medium', 'High', 'Ultra'] as GraphicsPreset[]).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    data-testid={`graphics-preset-${preset.toLowerCase()}`}
                    onClick={() => setGraphicsPreset(preset)}
                    className={`py-2 rounded-lg font-display font-bold text-xs cursor-pointer ${
                      graphicsPreset === preset
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <span className="text-xs font-semibold text-slate-200">
                  Show On-Screen FPS Counter
                </span>
                <button
                  type="button"
                  data-testid="toggle-fps-counter-btn"
                  onClick={() => setShowFpsCounter(!showFpsCounter)}
                  className={`px-3.5 py-1.5 rounded-lg font-display font-bold text-xs cursor-pointer ${
                    showFpsCounter
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {showFpsCounter ? 'ON' : 'OFF'}
                </button>
              </div>
            </section>

            {/* C. CONTROLS & PLATFORM */}
            <section className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 space-y-3.5">
              <div className="text-xs font-display font-extrabold uppercase tracking-wider text-violet-300">
                Camera & Controls
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-200 mb-2">
                  Input Layout Mode ({selectedPlatform === 'mobile' || showTouchControls ? 'Mobile Touch' : 'Desktop PC'})
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'auto', label: 'Auto Detect' },
                      { id: 'mobile', label: 'Mobile Touch' },
                      { id: 'pc', label: 'Desktop PC' },
                    ] as Array<{ id: DeviceDetectionMode; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`device-mode-${opt.id}`}
                      onClick={() => setDeviceDetectionMode(opt.id)}
                      className={`py-2 rounded-lg font-display font-bold text-xs cursor-pointer ${
                        deviceDetectionMode === opt.id
                          ? 'bg-violet-500 text-white'
                          : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="cam-sens-slider"
                  className="flex justify-between text-xs font-semibold text-slate-200 mb-1"
                >
                  <span>Camera Orbit Sensitivity</span>
                  <span className="font-mono-tabular text-sky-400">
                    {cameraSensitivity.toFixed(1)}x
                  </span>
                </label>
                <input
                  id="cam-sens-slider"
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.1}
                  value={cameraSensitivity}
                  onChange={(e) => setCameraSensitivity(parseFloat(e.target.value))}
                  className="w-full accent-sky-500 cursor-pointer"
                />
              </div>

              <div>
                <label
                  htmlFor="steering-sens-slider"
                  className="flex justify-between text-xs font-semibold text-slate-200 mb-1"
                >
                  <span>Vehicle Steering Sensitivity</span>
                  <span className="font-mono-tabular text-sky-400">
                    {vehicleSteeringSensitivity.toFixed(1)}x
                  </span>
                </label>
                <input
                  id="steering-sens-slider"
                  data-testid="steering-sensitivity-slider"
                  type="range"
                  min={0.5}
                  max={1.8}
                  step={0.1}
                  value={vehicleSteeringSensitivity}
                  onChange={(e) => setVehicleSteeringSensitivity(parseFloat(e.target.value))}
                  className="w-full accent-sky-500 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <span className="text-xs font-semibold text-slate-200">
                  Invert Vertical Camera Look (Y-Axis)
                </span>
                <button
                  type="button"
                  data-testid="invert-y-toggle"
                  onClick={() => setInvertCameraY(!invertCameraY)}
                  className={`px-4 py-1.5 rounded-lg font-display font-bold text-xs cursor-pointer ${
                    invertCameraY
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {invertCameraY ? 'INVERTED' : 'STANDARD'}
                </button>
              </div>
            </section>

            {/* D. AUDIO & ACCESSIBILITY */}
            <section className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 space-y-3">
              <div className="text-xs font-display font-extrabold uppercase tracking-wider text-emerald-300">
                Audio & Accessibility
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">Master Audio</span>
                <button
                  type="button"
                  data-testid="toggle-audio-mute-btn"
                  onClick={() => toggleAudioMute()}
                  className={`px-4 py-1.5 rounded-lg font-display font-bold text-xs cursor-pointer ${
                    !audioMuted
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-rose-500/25 border border-rose-400/50 text-rose-200'
                  }`}
                >
                  {audioMuted ? 'MUTED' : 'ACTIVE'}
                </button>
              </div>

              <div
                data-testid="settings-music-section"
                className="pt-2 border-t border-slate-800 space-y-2.5"
              >
                <div>
                  <div className="text-xs font-display font-bold uppercase tracking-wider text-fuchsia-300">
                    Music
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    Official Theme: {musicState.trackTitle}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-slate-200">Music Playback</div>
                    <div className="text-[11px] text-slate-400">Enable or disable game music</div>
                  </div>
                  <button
                    type="button"
                    data-testid="toggle-theme-music-btn"
                    onClick={() => themeMusicPlayer.toggleMusicEnabled()}
                    className={`px-4 py-1.5 rounded-lg font-display font-bold text-xs cursor-pointer shrink-0 ${
                      musicState.musicEnabled
                        ? 'bg-fuchsia-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {musicState.musicEnabled ? 'ENABLED' : 'DISABLED'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-slate-200">Main Menu Music</div>
                    <div className="text-[11px] text-slate-400">
                      Play theme song automatically on the main menu
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="toggle-main-menu-music-btn"
                    onClick={() =>
                      themeMusicPlayer.setMainMenuMusicEnabled(!musicState.mainMenuMusicEnabled)
                    }
                    className={`px-4 py-1.5 rounded-lg font-display font-bold text-xs cursor-pointer shrink-0 ${
                      musicState.mainMenuMusicEnabled
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {musicState.mainMenuMusicEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>

                <label className="block">
                  <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
                    <span>Music Volume</span>
                    <span className="font-mono-tabular">{Math.round(musicState.musicVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    data-testid="theme-music-volume-slider"
                    value={Math.round(musicState.musicVolume * 100)}
                    onChange={(e) => themeMusicPlayer.setMusicVolume(Number(e.target.value) / 100)}
                    className="w-full accent-fuchsia-500 cursor-pointer"
                  />
                </label>
              </div>

              <div className="pt-2 border-t border-slate-800">
                <div className="text-xs font-semibold text-slate-200 mb-2">HUD Scale</div>
                <div className="grid grid-cols-3 gap-2">
                  {(['compact', 'standard', 'large'] as HudScale[]).map((sc) => (
                    <button
                      key={sc}
                      type="button"
                      data-testid={`hud-scale-${sc}`}
                      onClick={() => setHudScale(sc)}
                      className={`py-1.5 rounded-lg font-display font-bold text-xs uppercase cursor-pointer ${
                        hudScale === sc
                          ? 'bg-sky-500 text-slate-950'
                          : 'bg-slate-900 border border-slate-800 text-slate-300'
                      }`}
                    >
                      {sc}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <span className="text-xs font-semibold text-slate-200">High-Contrast HUD</span>
                <button
                  type="button"
                  onClick={() => setHighContrastHud(!highContrastHud)}
                  className={`px-3.5 py-1.5 rounded-lg font-display font-bold text-xs cursor-pointer ${
                    highContrastHud
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {highContrastHud ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <span className="text-xs font-semibold text-slate-200">Reduced Motion UI</span>
                <button
                  type="button"
                  onClick={() => setReducedMotion(!reducedMotion)}
                  className={`px-3.5 py-1.5 rounded-lg font-display font-bold text-xs cursor-pointer ${
                    reducedMotion
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {reducedMotion ? 'ON' : 'OFF'}
                </button>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* 9. IN-WORLD 3D VEHICLE SHOWROOM DISPLAY INSPECTION MODAL */}
      {activeModal === 'showroom_inspect' && (() => {
        const bay = SHOWROOM_DISPLAY_BAYS.find((b) => b.bayId === inspectingShowroomBayId);
        const spec = bay ? GARAGE_VEHICLES.find((v) => v.id === bay.specId) : null;
        if (!bay || !spec) return null;
        const owned = ownedVehicleIds.includes(spec.id);
        const price = spec.price ?? 85000;
        const totalFunds = credits + bankBalance;

        return (
          <div
            className="w-full max-w-lg bg-slate-900 border border-cyan-500/45 rounded-2xl p-6 shadow-2xl"
            data-testid="showroom-inspect-modal"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <div className="text-[11px] font-mono-tabular text-cyan-300 uppercase tracking-wider">
                  {bay.showroomName}
                </div>
                <h2 className="font-display font-bold text-2xl text-white mt-0.5">
                  {spec.name}
                </h2>
                <div className="text-xs text-slate-400 mt-0.5">
                  {spec.category} · ${price.toLocaleString()}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowroomFeedback(null);
                  inspectShowroomBay(null);
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-display font-bold text-slate-200 cursor-pointer"
              >
                CLOSE
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 mt-4 text-xs font-mono-tabular">
              <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
                <div className="text-[10px] text-slate-400 uppercase">Top Speed</div>
                <div className="text-white font-bold mt-0.5">{spec.topSpeedKmh} km/h</div>
              </div>
              <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
                <div className="text-[10px] text-slate-400 uppercase">Accel</div>
                <div className="text-sky-300 font-bold mt-0.5">{spec.acceleration}/10</div>
              </div>
              <div className="rounded-lg bg-slate-950 border border-slate-800 p-2.5">
                <div className="text-[10px] text-slate-400 uppercase">Handling</div>
                <div className="text-emerald-300 font-bold mt-0.5">{spec.handling}/10</div>
              </div>
            </div>

            <p className="text-xs text-slate-300 mt-3 leading-relaxed">
              Purchased or test-driven vehicles are prepared outside the showroom forecourt with full physical road access.
            </p>

            {showroomFeedback && (
              <div className="mt-3 rounded-lg bg-rose-500/15 border border-rose-400/40 px-3 py-2 text-xs text-rose-200">
                {showroomFeedback}
              </div>
            )}

            <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                data-testid="showroom-purchase-btn"
                onClick={() => {
                  const res = purchaseShowroomVehicle(bay.bayId);
                  if (!res.success) {
                    setShowroomFeedback(res.message);
                  } else {
                    setShowroomFeedback(null);
                  }
                }}
                disabled={!owned && totalFunds < price}
                className={`flex-1 py-2.5 px-4 rounded-xl font-display font-bold text-xs cursor-pointer ${
                  owned
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    : totalFunds >= price
                      ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                      : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                }`}
              >
                {owned
                  ? 'DELIVER OUTSIDE'
                  : `BUY & DELIVER ($${price.toLocaleString()})`}
              </button>
              <button
                type="button"
                data-testid="showroom-test-drive-btn"
                onClick={() => {
                  setShowroomFeedback(null);
                  testDriveShowroomVehicle(bay.bayId);
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/50 text-cyan-200 font-display font-bold text-xs cursor-pointer"
              >
                TEST DRIVE OUTSIDE
              </button>
            </div>
          </div>
        );
      })()}

      {/* 10. CREDITS & STUDIO GUIDE MODAL */}
      {activeModal === 'credits' && (
        <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-slate-900 border border-slate-700 rounded-xl p-5 sm:p-6 shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <div className="text-xs font-mono-tabular text-amber-400 uppercase">
                PRANAV PC GAME STUDIO
              </div>
              <h2 className="font-display font-bold text-2xl text-white">
                PROJECT URBANVERSE — STUDIO & CAST
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveModal('none')}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-display font-bold text-slate-200 cursor-pointer"
            >
              CLOSE
            </button>
          </div>

          <div className="mt-4 space-y-4 text-xs text-slate-300 leading-relaxed">
            <div>
              <div className="font-display font-bold text-sm text-sky-400">
                Primary Protagonist — Phoenix Carter
              </div>
              <p className="mt-0.5">
                Explore Vice Bay and the 2,050+ km² island freely on foot or by vehicle.
              </p>
            </div>

            <div>
              <div className="font-display font-bold text-sm text-rose-400">
                Companion — Celeste Morgan
              </div>
              <p className="mt-0.5">
                Communications specialist across the island story campaign.
              </p>
            </div>
          </div>
        </div>
      )}
      {/* 11. LOCATION-TRIGGERED LAW ENFORCEMENT MODAL */}
      {activeModal === 'law' && <LawEnforcementModal />}

      {/* 12. CHARACTER CUSTOMISATION & WARDROBE MODAL */}
      {activeModal === 'wardrobe' && <CharacterCustomisationModal />}

      {/* 13. PHASE 95 NPC CONVERSATION & VOICE INTERACTION MODAL */}
      {activeModal === 'npc_chat' && <NpcConversationModal />}
    </div>
  );
};
