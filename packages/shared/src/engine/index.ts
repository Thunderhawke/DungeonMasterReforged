/**
 * Engine Module - Core game engine components
 *
 * Provides deterministic game simulation based on
 * the original Dungeon Master TIMELINE.C architecture.
 */

// Types
export {
  EventType,
  type GameEvent,
  type EventData,
  type StateChange,
  type InputCommand,
  type RandomState,
  type GameSnapshot,
  type EngineConfig,
  DEFAULT_ENGINE_CONFIG,
  createRandomState,
  nextRandom,
  randomRange,
  // Event data types
  type CreatureMoveData,
  type CreatureAttackData,
  type CreatureThinkData,
  type CreatureSpawnData,
  type CreatureDieData,
  type ChampionReadyData,
  type ChampionRegenData,
  type ChampionHungerData,
  type ChampionPoisonData,
  type AttackResolveData,
  type DamageApplyData,
  type ProjectileMoveData,
  type ProjectileHitData,
  type SpellCastData,
  type SpellEffectData,
  type SpellExpireData,
  type LightExpireData,
  type DoorActionData,
  type PitToggleData,
  type TeleporterActivateData,
  type PressurePlateData,
  type ButtonReleaseData,
  type PartyFallData,
  type PartyLandData,
} from './types';

// EventQueue
export {
  EventQueue,
  generateEventId,
  resetEventIdCounter,
} from './EventQueue';

// GameClock
export {
  GameClock,
  type ClockState,
} from './GameClock';

// GameStateManager
export {
  GameStateManager,
  type EventHandler,
  type InputHandler,
  type StateChangeListener,
  type FullGameState,
  type ActiveSpell,
  type Projectile,
} from './GameStateManager';
