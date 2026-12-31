import * as THREE from 'three';
import { SeasonState, WeatherState } from '../../types/game';
import {
  NearbyWildlifeSnapshot,
  WildlifePersistentDelta,
  WildlifeSimulationMetrics,
  WildlifeStepOptions,
  WildlifeVisualManager,
} from '../wildlife/WildlifeSimulationManager';
import { TOTAL_WILDLIFE_ANIMALS } from '../wildlife/AnimalSpeciesCatalog';
import { soundEngine } from '../audio/soundEngine';

/**
 * AnimalManager — Unified Island-Wide Wildlife Engine managing 200,000 persistent animal identities
 * across 46 species (land mammals, birds, reptiles, amphibians & marine life) via 4-tier spatial LOD streaming.
 */
export class AnimalManager {
  public readonly wildlife: WildlifeVisualManager;
  public closestInteractableAnimal: NearbyWildlifeSnapshot | null = null;
  public lastMetrics: WildlifeSimulationMetrics | null = null;

  constructor(
    scene: THREE.Scene,
    isSoftwareGl = false,
    animalCount = TOTAL_WILDLIFE_ANIMALS,
    enableAudio = true
  ) {
    this.wildlife = new WildlifeVisualManager(scene, isSoftwareGl, animalCount, 15.5, enableAudio);
  }

  public update(
    dt: number,
    elapsed: number,
    playerX = 0,
    playerZ = 14,
    hourOfDay = 15.5,
    weather: WeatherState = 'clear',
    playerSpeedMps = 0,
    season: SeasonState = 'summer',
    extraOptions?: Omit<WildlifeStepOptions, 'season' | 'elapsedSec'>
  ): WildlifeSimulationMetrics {
    const res = this.wildlife.update(
      dt,
      elapsed,
      hourOfDay,
      weather,
      playerX,
      playerZ,
      playerSpeedMps,
      { ...extraOptions, season, elapsedSec: elapsed }
    );
    this.closestInteractableAnimal = res.closestInteractableAnimal;
    this.lastMetrics = res.metrics;
    return res.metrics;
  }

  public interactWithNearestAnimal(): WildlifePersistentDelta | null {
    const target = this.closestInteractableAnimal;
    if (!target) return null;
    const delta = this.wildlife.simulation.recordPlayerAnimalInteraction(target.animalIndex);
    if (this.wildlife.enableAudio) {
      soundEngine.playAnimalCall(
        target.speciesId === 'dog'
          ? 'bark'
          : target.speciesId === 'cat'
          ? 'meow'
          : target.speciesId === 'horse'
          ? 'neigh'
          : 'birdsong',
        Math.sqrt(target.distSq)
      );
    }
    return delta;
  }

  public getMetrics(): WildlifeSimulationMetrics {
    return this.lastMetrics ?? this.wildlife.simulation.getMetrics();
  }

  public dispose(_scene: THREE.Scene) {
    this.wildlife.dispose();
    this.closestInteractableAnimal = null;
  }
}
