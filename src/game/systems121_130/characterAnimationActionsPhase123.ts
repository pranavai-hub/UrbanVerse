import {
  ALL_BODY_LANGUAGE_STATES,
  ALL_CHARACTER_GESTURES,
  BodyLanguageStateId,
  CharacterGestureId,
} from '../characters/gesturesAndBodyLanguagePhase90';

// ============================================================================
// PHASE 123 — ADVANCED CHARACTER ANIMATION & INTERACTIVE ACTIONS SYSTEM
// Reuses existing gestures/body-language definitions from Phase 90 without
// duplicating character controllers. Provides movement state blending,
// contextual everyday actions, environmental interaction mapping, facial blink/
// expression descriptor, NPC routine animation mapping, and distance LOD.
// ============================================================================

export type MovementAnimState123 =
  | 'idle'
  | 'walk'
  | 'jog'
  | 'run'
  | 'sprint'
  | 'turn'
  | 'backward'
  | 'strafe'
  | 'crouch'
  | 'jump'
  | 'land'
  | 'stairs'
  | 'slope';

export type EverydayAction123 =
  | 'none'
  | 'sit'
  | 'wait'
  | 'read_book'
  | 'use_smartphone'
  | 'typing_computer'
  | 'drink_eat'
  | 'open_door'
  | 'pickup_object'
  | 'carry_object'
  | 'use_facility'
  | 'greet_wave'
  | 'converse';

export type EnvironmentalTarget123 =
  | 'door'
  | 'elevator'
  | 'stairs'
  | 'chair'
  | 'shop_counter'
  | 'atm'
  | 'info_display'
  | 'vehicle'
  | 'bench'
  | 'generic';

export type AnimationLodTier123 = 'near' | 'mid' | 'far' | 'culled';

export interface ActiveAnimationState123 {
  movement: MovementAnimState123;
  previousMovement: MovementAnimState123;
  blendAlpha: number; // 0..1 smooth crossfade
  action: EverydayAction123;
  gesture: CharacterGestureId;
  bodyLanguage: BodyLanguageStateId;
  blinkWeight: number; // 0..1
  priority: 1 | 2 | 3; // 1=locomotion, 2=everyday, 3=critical transition
}

export function resolveMovementAnimState123(params: {
  speedMps: number;
  backward?: boolean;
  strafing?: boolean;
  crouching?: boolean;
  airborne?: boolean;
  justLanded?: boolean;
  onStairs?: boolean;
  slopeAbsRad?: number;
  turningAbsRad?: number;
}): MovementAnimState123 {
  if (params.airborne) return 'jump';
  if (params.justLanded) return 'land';
  if (params.crouching) return 'crouch';
  if (params.onStairs && params.speedMps > 0.25) return 'stairs';
  if ((params.slopeAbsRad ?? 0) > 0.2 && params.speedMps > 0.25) return 'slope';
  if (params.backward && params.speedMps > 0.25) return 'backward';
  if (params.strafing && params.speedMps > 0.25) return 'strafe';
  if (params.speedMps < 0.15) return (params.turningAbsRad ?? 0) > 0.45 ? 'turn' : 'idle';
  if (params.speedMps < 2.2) return 'walk';
  if (params.speedMps < 4.2) return 'jog';
  if (params.speedMps < 6.4) return 'run';
  return 'sprint';
}

export function mapEnvironmentTargetToAction123(target: EnvironmentalTarget123): {
  action: EverydayAction123;
  gesture: CharacterGestureId;
  blendDurationSec: number;
  cameraHint: 'follow' | 'close_interaction' | 'dialogue';
} {
  switch (target) {
    case 'chair':
    case 'bench':
      return { action: 'sit', gesture: 'none', blendDurationSec: 0.35, cameraHint: 'follow' };
    case 'door':
    case 'elevator':
      return { action: 'open_door', gesture: 'point', blendDurationSec: 0.25, cameraHint: 'follow' };
    case 'shop_counter':
      return { action: 'converse', gesture: 'greet', blendDurationSec: 0.3, cameraHint: 'dialogue' };
    case 'atm':
    case 'info_display':
      return { action: 'use_facility', gesture: 'point', blendDurationSec: 0.25, cameraHint: 'close_interaction' };
    case 'vehicle':
      return { action: 'open_door', gesture: 'none', blendDurationSec: 0.4, cameraHint: 'follow' };
    case 'stairs':
      return { action: 'none', gesture: 'none', blendDurationSec: 0.2, cameraHint: 'follow' };
    default:
      return { action: 'pickup_object', gesture: 'none', blendDurationSec: 0.25, cameraHint: 'follow' };
  }
}

export function mapNpcRoutineToAnim123(routine: string): { action: EverydayAction123; bodyLanguage: BodyLanguageStateId; gesture: CharacterGestureId } {
  const r = routine.toLowerCase();
  if (r.includes('work') || r.includes('office')) return { action: 'typing_computer', bodyLanguage: 'professional', gesture: 'explain' };
  if (r.includes('study') || r.includes('library')) return { action: 'read_book', bodyLanguage: 'curious', gesture: 'agree_nod' };
  if (r.includes('shop')) return { action: 'use_facility', bodyLanguage: 'curious', gesture: 'point' };
  if (r.includes('eat') || r.includes('cafe') || r.includes('dining')) return { action: 'drink_eat', bodyLanguage: 'relaxed', gesture: 'none' };
  if (r.includes('sport') || r.includes('exercise')) return { action: 'none', bodyLanguage: 'confident', gesture: 'thumbs_up' };
  if (r.includes('social') || r.includes('chat')) return { action: 'converse', bodyLanguage: 'conversational', gesture: 'greet' };
  if (r.includes('wait') || r.includes('transit')) return { action: 'wait', bodyLanguage: 'relaxed', gesture: 'none' };
  if (r.includes('sleep') || r.includes('rest')) return { action: 'sit', bodyLanguage: 'tired', gesture: 'none' };
  return { action: 'use_smartphone', bodyLanguage: 'relaxed', gesture: 'none' };
}

export function selectAnimationLod123(distanceM: number): { tier: AnimationLodTier123; updateIntervalHz: number } {
  if (distanceM <= 28) return { tier: 'near', updateIntervalHz: 60 };
  if (distanceM <= 75) return { tier: 'mid', updateIntervalHz: 20 };
  if (distanceM <= 160) return { tier: 'far', updateIntervalHz: 6 };
  return { tier: 'culled', updateIntervalHz: 0 };
}

export class CharacterAnimationController123 {
  private state: ActiveAnimationState123 = {
    movement: 'idle',
    previousMovement: 'idle',
    blendAlpha: 1,
    action: 'none',
    gesture: 'none',
    bodyLanguage: 'relaxed',
    blinkWeight: 0,
    priority: 1,
  };
  private elapsedSec = 0;

  public getState(): ActiveAnimationState123 {
    return { ...this.state };
  }

  public updateMovement(next: MovementAnimState123, dtSec: number): ActiveAnimationState123 {
    this.elapsedSec += Math.max(0, dtSec);
    if (next !== this.state.movement) {
      this.state.previousMovement = this.state.movement;
      this.state.movement = next;
      this.state.blendAlpha = 0;
      // Moving interrupts low-priority everyday actions gracefully
      if (next !== 'idle' && this.state.priority === 2) {
        this.state.action = 'none';
        this.state.priority = 1;
      }
    }
    this.state.blendAlpha = Math.min(1, Number((this.state.blendAlpha + Math.max(0.01, dtSec * 5.2)).toFixed(3)));
    // Subtle natural blink cycle ~every 4.2s
    const phase = this.elapsedSec % 4.2;
    this.state.blinkWeight = phase > 4.02 ? Number(Math.sin(((phase - 4.02) / 0.18) * Math.PI).toFixed(2)) : 0;
    return this.getState();
  }

  public triggerAction(action: EverydayAction123, gesture: CharacterGestureId = 'none', bodyLanguage?: BodyLanguageStateId): ActiveAnimationState123 {
    this.state.action = action;
    this.state.gesture = ALL_CHARACTER_GESTURES.includes(gesture) ? gesture : 'none';
    if (bodyLanguage && ALL_BODY_LANGUAGE_STATES.includes(bodyLanguage)) {
      this.state.bodyLanguage = bodyLanguage;
    }
    this.state.priority = action === 'none' ? 1 : 2;
    return this.getState();
  }

  public getAuditSummary() {
    return {
      gesturesAvailable: ALL_CHARACTER_GESTURES.length,
      bodyLanguageStates: ALL_BODY_LANGUAGE_STATES.length,
      currentMovement: this.state.movement,
      currentAction: this.state.action,
    };
  }
}
