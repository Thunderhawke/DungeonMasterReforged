# Dungeon Master Web Multiplayer — Claude Code Project Specification

## Project Overview

Build a faithful browser-based recreation of **FTL Games' Dungeon Master (1987, Atari ST)** with multiplayer support. Each player controls their own 4-champion party exploring a shared dungeon instance. Parties encountering each other can fight using the game's native combat mechanics.

**This is the original Dungeon Master by FTL Games (Doug Bell, Andy Jaros, Wayne Holder) — NOT Dungeons & Dragons.**

---

## 1. Technology Stack

### Frontend
- **Renderer**: HTML5 Canvas (2D context) — the game uses pre-rendered 2D sprites composited into a pseudo-3D viewport, NOT actual 3D. Canvas 2D is the correct choice.
- **Language**: TypeScript (strict mode)
- **Build**: Vite
- **Audio**: Web Audio API for sound effects (footsteps, monster sounds, door mechanisms, combat impacts)

### Backend
- **Runtime**: Node.js with TypeScript
- **Networking**: WebSocket via `ws` library (NOT socket.io — too heavy for this use case)
- **Architecture**: Server-authoritative. Client sends player inputs (move, turn, attack, cast, use item). Server resolves all game logic and broadcasts state updates.
- **Persistence**: SQLite for saved games and player accounts

### Monorepo Structure
```
dungeon-master-web/
├── packages/
│   ├── shared/          # Shared types, constants, game data tables
│   │   ├── src/
│   │   │   ├── types.ts           # All game types (Champion, Item, Creature, Spell, Tile, etc.)
│   │   │   ├── constants.ts       # Game constants (timing, dimensions, limits)
│   │   │   ├── data/
│   │   │   │   ├── champions.ts   # All 24 champion definitions
│   │   │   │   ├── items.ts       # All item definitions (weapons, armor, misc, potions)
│   │   │   │   ├── creatures.ts   # All creature definitions with stats
│   │   │   │   ├── spells.ts      # All spell definitions (rune combos + effects)
│   │   │   │   ├── dungeonLevels/ # Per-level map data (14 levels + Hall of Heroes)
│   │   │   │   │   ├── level00.ts # Hall of Heroes / Entrance
│   │   │   │   │   ├── level01.ts # through level13.ts
│   │   │   │   │   └── ...
│   │   │   │   └── actions.ts     # Combat action definitions per weapon class
│   │   │   ├── formulas/
│   │   │   │   ├── combat.ts      # Damage calculation, hit/miss, armor reduction
│   │   │   │   ├── magic.ts       # Spell effect calculations, mana costs
│   │   │   │   ├── skills.ts      # Experience gain, level progression (power-of-2)
│   │   │   │   └── survival.ts    # Food, water, stamina, health regeneration
│   │   │   └── protocol.ts        # WebSocket message types (client→server, server→client)
│   ├── server/          # Game server
│   │   ├── src/
│   │   │   ├── index.ts           # Entry point, HTTP + WebSocket server
│   │   │   ├── GameWorld.ts       # Master dungeon state, all parties, all creatures
│   │   │   ├── Party.ts           # Party state management
│   │   │   ├── Champion.ts        # Champion instance (stats, inventory, status effects)
│   │   │   ├── CreatureManager.ts # Monster AI, spawning, pathfinding
│   │   │   ├── CombatResolver.ts  # All combat resolution (melee, ranged, magic, PvP)
│   │   │   ├── DungeonMechanics.ts# Pressure plates, teleporters, pits, doors, keys
│   │   │   ├── TimingEngine.ts    # Game clock (ticks at ~5.45/sec matching original)
│   │   │   └── PvPAdapter.ts      # Maps champion stats to "creature" equivalent for PvP
│   └── client/          # Browser client
│       ├── src/
│       │   ├── index.ts           # Entry point
│       │   ├── Game.ts            # Main game loop, input handling
│       │   ├── renderer/
│       │   │   ├── ViewportRenderer.ts  # The pseudo-3D dungeon view (224×136 logical)
│       │   │   ├── UIRenderer.ts        # Full screen layout (320×200 logical)
│       │   │   ├── SpriteSheet.ts       # Sprite atlas management
│       │   │   ├── PaletteManager.ts    # Color palette with light-level dimming
│       │   │   └── WallRenderer.ts      # Wall segment compositing by distance
│       │   ├── ui/
│       │   │   ├── PartyPanel.ts        # Champion portraits + health/stamina/mana bars
│       │   │   ├── ActionPanel.ts       # Combat action buttons per hand slot
│       │   │   ├── SpellPanel.ts        # Rune selection grid (6 runes × 4 categories)
│       │   │   ├── InventoryPanel.ts    # Paper-doll equipment + grid backpack
│       │   │   ├── MovementPanel.ts     # Movement arrows (forward, back, strafe L/R, turn L/R)
│       │   │   ├── ChampionSheet.ts     # Stats display (eye icon inspection)
│       │   │   └── ResurrectionAltar.ts # Vi Altar UI for resurrect/reincarnate
│       │   ├── input/
│       │   │   ├── MouseHandler.ts      # Click-based interaction (original style)
│       │   │   └── KeyboardHandler.ts   # WASD/arrow key bindings (modern addition)
│       │   ├── network/
│       │   │   └── Connection.ts        # WebSocket client, message queue, prediction
│       │   └── assets/
│       │       └── README.md            # Instructions for extracting original graphics
│       ├── public/
│       │   └── index.html
│       └── vite.config.ts
├── tools/
│   └── sprite-extractor/    # Tool to extract sprites from original game data files
├── package.json
└── README.md
```

---

## 2. Original Game Screen Layout (320×200 pixels)

The Atari ST ran at 320×200 with 16 colors. The screen is divided into precise regions:

```
┌──────────────────────────────────────────┐
│  [P1 portrait] [P2] [P3] [P4]  [compass]│  ← Top bar: 4 champion portraits
│  [HP/STA/MANA bars for each champion]    │     + HP/Stamina/Mana bar graphs
├──────────────────────────────────────────┤
│                                          │
│         3D VIEWPORT (224×136)            │  ← Pseudo-3D dungeon view
│         (centered in main area)          │     Shows walls, floors, creatures,
│                                          │     items on ground, other parties
│                                          │
├──────────────────────────────────────────┤
│ [Hand1][Hand2]│[↑]     │[Spell runes  ] │  ← Bottom panel:
│ [Action btns] │[←][→]  │[or champion  ] │     Left: selected champion's hands
│ [for hands  ] │[↓]     │[stat sheet   ] │     Center: movement arrows
│               │[Compass]│[or inventory ] │     Right: context-dependent panel
└──────────────────────────────────────────┘
```

**Critical**: Scale the entire 320×200 layout to fit the browser window while preserving pixel-perfect aspect ratio. Use nearest-neighbor scaling (CSS `image-rendering: pixelated`). The canvas renders at 320×200, then CSS scales it up.

---

## 3. Pseudo-3D Viewport Rendering

The viewport does NOT use raycasting. It composites pre-drawn wall segments at specific screen positions based on distance and lateral offset from the party's facing direction.

### How it works:
1. The party occupies one tile and faces N/E/S/W
2. The renderer checks tiles in a viewing cone: 3 tiles deep, 3 tiles wide at max distance
3. For each visible wall face, a pre-drawn wall graphic is selected based on:
   - **Distance**: 1 (close), 2 (medium), 3 (far)
   - **Lateral position**: left wall, center, right wall
   - **Wall type**: normal stone, door (open/closed), fake wall, decorated wall, etc.
4. Graphics are drawn back-to-front (painter's algorithm): far walls first, then medium, then close
5. Creatures and floor items are drawn as sprites scaled by distance (3 sizes: far, medium, near)
6. Lighting: The viewport palette dims with distance from light source. 7 light levels (0=pitch black, 6=full bright). Light sources: Torch spell (FUL), Light spell (OH IR RA), torches (item), magic items

### Wall segment positions (logical coordinates within 224×136 viewport):
Pre-calculate a table mapping (distance, lateral_offset) → (x, y, width, height) for each wall segment position. There are approximately 20 distinct wall-segment screen positions.

### Color palette:
- 16 colors total (Atari ST limitation)
- Two palettes swap per frame: one for the portrait area, one for the viewport
- Viewport palette has 2 variable colors (indices 9, 10) that change per dungeon level based on which creatures are present
- Light dimming: darken all viewport palette colors proportionally to light level

---

## 4. The Dungeon (14 Levels)

### Map Format
Each level is a 32×32 grid (maximum). Each tile has:
```typescript
interface DungeonTile {
  type: 'wall' | 'floor' | 'pit' | 'stairs_down' | 'stairs_up' | 'door' | 'teleporter' | 'fake_wall';
  
  // For doors:
  doorType?: 'wooden' | 'iron' | 'ra_door' | 'champion_door';
  doorState?: 'open' | 'closed' | 'locked' | 'destroyed';
  doorButton?: boolean;  // has button on side?
  keyRequired?: number;  // item ID of required key
  
  // For teleporters:
  teleportDestLevel?: number;
  teleportDestX?: number;
  teleportDestY?: number;
  teleportDestFacing?: Direction;
  teleportVisible?: boolean;  // false = invisible teleporter
  teleportAudible?: boolean;  // plays sound?
  
  // For pits:
  pitOpen?: boolean;
  pitInvisible?: boolean;  // false floor
  pitDestLevel?: number;   // usually current + 1
  
  // Wall decorations (per face: N, E, S, W):
  wallDecoration?: {[face in Direction]?: WallDecorationType};
  // Decorations: text, lever, button, keyhole, alcove, vi_altar, 
  //              fountain, torch_holder, champion_mirror, ornate
  
  // Pressure plates:
  pressurePlate?: {
    type: 'party' | 'creature' | 'item' | 'any';
    action: MechanismAction;  // open/close door, activate teleporter, etc.
    targetTile: {level: number, x: number, y: number};
  };
  
  // Floor items:
  items: ItemInstance[];
  
  // Creatures occupying this tile:
  creatures: CreatureInstance[];
}
```

### Level Descriptions (condensed — full data to be extracted from dmweb.free.fr maps):

| Level | Name | Size | Key Features |
|-------|------|------|-------------|
| 0 | Hall of Heroes | ~20×32 | 24 champion mirrors, entrance, no monsters |
| 1 | Upper Dungeon | 32×32 | Screamer slime, mummies, basic puzzles |
| 2 | Tunnels | 32×32 | Troopers, worms, key puzzles |
| 3 | Underground | 32×32 | Magenta worms, rock piles, pressure plate sequences |
| 4 | The Arena | 32×32 | Screamers, animated armor, pit traps |
| 5 | Deep Dungeon | 32×32 | Pain rats, skeletons, teleporter mazes |
| 6 | The Dark | 32×32 | Oitu, couatl, poison worms, limited light |
| 7 | Dragon Lair | 32×32 | Fire drakes, dragons, fireball scroll |
| 8 | Chaos Realm | 32×32 | Black flames, stone golems, materializers |
| 9 | Lower Ruins | 32×32 | Rust monsters, ghosts, water elementals |
| 10 | The Dungeon | 32×32 | Vexirk, demon, complex mechanisms |
| 11 | The Pits | 32×32 | Multiple pits, complex vertical navigation |
| 12 | The Crypt | 32×32 | Lord Chaos's minions, final puzzles |
| 13 | Lord Chaos | 32×32 | Final boss encounter, Firestaff + Power Gem puzzle |

**Data extraction approach**: Parse dungeon map data from the existing community resources:
- CSBwin source code (https://github.com/BeipDev/CSBWin) contains dungeon.dat parser
- ReDMCSB reverse-engineered source (http://dmweb.free.fr/community/redmcsb/) has exact binary format
- dmweb.free.fr interactive maps show complete tile-by-tile layouts
- Dungeon file format is fully documented at http://dmweb.free.fr/community/documentation/file-formats/dungeon-files/

---

## 5. Champions (24 total)

### Champion Data Structure
```typescript
interface ChampionDefinition {
  id: number;                    // 0-23
  name: string;                  // e.g., "Iaido Ruyito Chiburi"
  title: string;                 // e.g., "Samurai"
  gender: 'male' | 'female';
  portraitId: number;            // sprite index
  
  // Base statistics (before reincarnation bonuses)
  stats: {
    health: number;              // max HP
    stamina: number;             // max stamina (displayed value = internal / 10)
    mana: number;                // max mana
    strength: number;            // 0-255
    dexterity: number;           // 0-255
    wisdom: number;              // 0-255
    vitality: number;            // 0-255
    antiMagic: number;           // 0-255
    antiFire: number;            // 0-255
    luck: number;                // hidden stat, 0-255
  };
  
  // Starting skills (experience values)
  skills: {
    fighter: number;
    ninja: number;
    priest: number;
    wizard: number;
    // 16 hidden sub-skills tracked internally:
    // Fighter: swing, thrust, club, parry
    // Ninja: steal, fight, throw, shoot
    // Priest: identify, heal, influence, defend
    // Wizard: fire, air, earth, water
  };
  
  // Starting equipment (item IDs)
  equipment: {
    head?: number;
    torso?: number;
    legs?: number;
    feet?: number;
    leftHand?: number;
    rightHand?: number;
    backpack: number[];           // up to 17 slots
    neck?: number;                // Illumulet slot
    pouch1?: number;
    pouch2?: number;
  };
}
```

### All 24 Champions (names and classes — full stats from dmweb.free.fr/?q=node/199):
```
 0: Iaido Ruyito Chiburi    - Samurai (Fighter/Ninja)
 1: Zed Duke of Banville     - Lord (balanced)
 2: Chani Sayyadina Sihaya   - Fighter/Priest
 3: Daroou                   - Fighter
 4: Hawk the Fearless         - Fighter
 5: Boris Wizard of Baldor    - Wizard
 6: Alex Ander               - Ninja
 7: Nabi the Prophet          - Priest/Wizard
 8: Halk the Barbarian        - Fighter
 9: Syra Child of Nature      - Priest
10: Leif the Valiant          - Fighter
11: Mophus the Healer         - Priest
12: Wuuf the Bika             - Ninja
13: Sonja She Devil           - Fighter/Ninja
14: Leyla Shadowseek          - Ninja
15: Azizi Johari              - Ninja/Priest
16: Stamm Bladecaster         - Fighter/Wizard
17: Gothmog                   - Wizard
18: Elija Lion of Yaitopya    - Priest/Fighter
19: Hissssa Lizard of Dorin   - Fighter
20: Gando Doansen Doansen     - Wizard
21: Linflas                   - Wizard/Ninja
22: Wu Tse Son of Heaven      - Priest
23: Tiggy Tamal               - Wizard/Priest
```

---

## 6. Skill & Experience System

### Skill Progression
Experience required per level follows a power-of-2 progression:

| Level | Title | Experience Required |
|-------|-------|-------------------|
| 0 | None | 0 |
| 1 | Neophyte | 500 |
| 2 | Novice | 1,000 |
| 3 | Apprentice | 2,000 |
| 4 | Journeyman | 4,000 |
| 5 | Craftsman | 8,000 |
| 6 | Artisan | 16,000 |
| 7 | Adept | 32,000 |
| 8 | Expert | 64,000 |
| 9 | Lo Master | 128,000 |
| 10 | Um Master | 256,000 |
| 11 | On Master | 512,000 |
| 12 | Ee Master | 1,024,000 |
| 13 | Pal Master | 2,048,000 |
| 14 | Mon Master | 4,096,000 |
| 15 | Archmaster | 8,192,000 |

**Level-up stat increases**: When gaining a level in any basic skill, some stats increase:
- Fighter: +Strength, +Health, +Stamina
- Ninja: +Dexterity, +Health, +Stamina  
- Priest: +Wisdom, +Health, +Mana
- Wizard: +Wisdom, +Health, +Mana

### Hidden Sub-skills
Each basic skill has 4 hidden sub-skills. Experience is gained in the specific sub-skill used, AND also added to the parent basic skill. The effective hidden skill level uses the average of the hidden skill XP and its parent basic skill XP.

| Basic Skill | Hidden Skills |
|-------------|--------------|
| Fighter (0) | Swing (4), Thrust (5), Club (6), Parry (7) |
| Ninja (1) | Steal (8), Fight (9), Throw (10), Shoot (11) |
| Priest (2) | Identify (12), Heal (13), Influence (14), Defend (15) |
| Wizard (3) | Fire (16), Air (17), Earth (18), Water (19) |

---

## 7. Magic System — Rune-Based Spell Casting

### Rune Categories (4 sets of 6 runes each)

**Power Runes** (first rune of every spell, determines strength/cost):
| Index | Name | Mana Cost |
|-------|------|-----------|
| 0 | Lo | 1 |
| 1 | Um | 2 |
| 2 | On | 3 |
| 3 | Ee | 4 |
| 4 | Pal | 5 |
| 5 | Mon | 6 |

**Elemental Runes** (second rune):
| Index | Name | Base Mana | Meaning |
|-------|------|-----------|---------|
| 0 | Ya | 2 | Stillness |
| 1 | Vi | 3 | Life |
| 2 | Oh | 4 | Void |
| 3 | Ful | 5 | Fire |
| 4 | Des | 6 | Darkness |
| 5 | Zo | 7 | Motion |

**Form Runes** (third rune, optional):
| Index | Name | Base Mana | Meaning |
|-------|------|-----------|---------|
| 0 | Ven | 1 | Poison/Venom |
| 1 | Ew | 2 | Weakness |
| 2 | Kath | 3 | Power |
| 3 | Ir | 4 | Light |
| 4 | Bro | 5 | Protection |
| 5 | Gor | 6 | (unused in DM, used in CSB for magic map) |

**Class/Alignment Runes** (fourth rune, optional):
| Index | Name | Base Mana | Meaning |
|-------|------|-----------|---------|
| 0 | Ku | 1 | Strength |
| 1 | Ros | 2 | Dexterity |
| 2 | Dain | 3 | Wisdom |
| 3 | Neta | 4 | Vitality |
| 4 | Ra | 5 | Energy |
| 5 | Sar | 6 | Shield/Calm |

### Mana Cost Formula
Each rune beyond the power rune costs: `baseManaCost × (powerLevel + 1) / 2` (rounded down)
Plus the power rune itself costs its level (1-6).

### Complete Spell List

**Priest Spells** (casting gains Priest experience):
| Runes | Name | Effect | Difficulty |
|-------|------|--------|-----------|
| Vi | Health Potion | Creates potion healing HP | 1 |
| Ya | Stamina Potion | Creates stamina potion | 1 |
| Zo Bro Ra | Mana Potion | Creates mana potion | 1 |
| Ya Ir | Party Shield | Reduces damage to party, short duration | 3 |
| Ya Bro | Shield (one) | Reduces damage to caster, long duration | 2 |
| Ful Bro Ku | Strength Potion | Creates strength-boosting potion | 2 |
| Oh Bro Ros | Dexterity Potion | Creates dexterity-boosting potion | 2 |
| Ya Bro Dain | Wisdom Potion | Creates wisdom potion | 2 |
| Ya Bro Neta | Vitality Potion | Creates vitality potion | 2 |
| Vi Bro | Cure Poison Potion | Creates antidote potion | 2 |

**Wizard Spells** (casting gains Wizard experience):
| Runes | Name | Effect | Difficulty |
|-------|------|--------|-----------|
| Ful | Torch | Light (dim, short) | 1 |
| Oh Ir Ra | Light | Light (bright, longer) | 4 |
| Zo | Open Door | Opens doors | 1 |
| Ya Bro Ros | Magic Footprints | Shows footprints where party walked | 1 |
| Oh Ew Sar | Invisibility | Makes party invisible temporarily | 3 |
| Zo Ven | Poison Potion | Creates poison bolt potion | 2 |
| Des Ven | Poison Bolt | Ranged poison attack | 1 |
| Oh Ven | Poison Cloud | Area poison cloud | 3 |
| Des Ew | Weaken Non-material | Damages ghosts/non-material beings | 1 |
| Ful Ir | Fireball | Ranged fire damage projectile | 3 |
| Oh Kath Ra | Lightning Bolt | Ranged lightning damage | 4 |
| Zo Kath Ra | Zokathra Spell | Creates Zokathra material (Firestaff related) | 0 |

### Spell Casting UI Flow
1. Click champion name to select
2. Click power rune (Lo through Mon) — this starts spell input
3. Click 1-3 more runes to form the spell sequence
4. Click the spell rune area again to cast
5. If sequence is invalid or champion lacks skill: spell fizzles, mana still consumed
6. Success depends on champion's relevant skill level vs. spell difficulty
7. After casting, champion has a fatigue cooldown before next action

---

## 8. Combat System

### Real-Time Click-Based Combat
Combat is NOT turn-based. Each champion acts independently. Each champion has two hand slots (left and right). Each hand can hold a weapon or item. Clicking a hand's action button initiates an attack with that hand.

### Weapon Actions
Each weapon type offers different combat actions:
```typescript
interface WeaponActions {
  class: 'swing' | 'thrust' | 'club' | 'dagger_and_axes' | 'bow' | 'sling' | 'magic_weapon';
  actions: {
    name: string;          // "Swing", "Thrust", "Chop", "Berzerk", "Shoot", etc.
    damage: number;         // base damage for this action
    experienceGain: number; // XP gained per use
    staminaCost: number;    // stamina consumed
    skill: number;          // hidden skill index used (4-19)
    difficulty: number;     // minimum skill level to use
  }[];
}
```

**Standard action types by weapon class**:
- **Swords** (swing class): Swing, Thrust, Slash, Berzerk
- **Maces/Clubs** (club class): Swing, Club, Bash, Berzerk  
- **Daggers/Axes** (dagger class): Swing, Thrust, Chop, Berzerk
- **Bows**: Shoot (requires arrows)
- **Slings**: Sling (requires rocks)
- **Bare hands**: Punch, Kick, War Cry

### Damage Calculation (simplified from CSBwin source):
```
baseDamage = weaponActionDamage + random(0, weaponActionDamage)
strengthBonus = championStrength / 16
skillBonus = relevantSkillLevel * 2
totalAttack = baseDamage + strengthBonus + skillBonus

armorReduction = sum(equipped armor values) * (for sharp attacks: sharpResistance / 7)
finalDamage = max(1, totalAttack - armorReduction + random(-3, 3))
```

**Note**: The actual formulas in the source are more complex with many edge cases. Reference the CSBwin source code (Code11f52.cpp) and ReDMCSB for exact calculations.

### Attack Cooldowns
After any action (attack, cast spell), each champion enters a fatigue cooldown measured in 1/6ths of a second. During cooldown, that champion cannot perform further actions. This is per-champion, not per-party.

### Front Row / Back Row
Champions 1-2 are front row, champions 3-4 are back row. Only front-row champions can melee attack or be melee attacked (unless creature has reach). Back-row champions can use ranged weapons, cast spells, and throw items.

---

## 9. Creature System

### Creature Definitions
Each creature type has:
```typescript
interface CreatureDefinition {
  id: number;
  name: string;
  graphicId: number;           // sprite index (3 sizes: near/medium/far)
  health: number;
  armor: number;
  attackType: 'physical' | 'magic' | 'fire' | 'poison' | 'sharp';
  attackDamage: number;
  attackRange: number;          // 0 = melee only, 1+ = ranged
  speed: number;                // movement ticks between moves
  experienceGain: number;       // XP for killing
  poisonous: boolean;
  nonMaterial: boolean;         // ghost-type, immune to physical
  canSeeInDark: boolean;
  frightened: boolean;          // runs from light?
  drops: {itemId: number, chance: number}[];
  
  // Palette colors (indices 9,10) used when this creature is on the level
  paletteColor9: number;
  paletteColor10: number;
  
  // Movement behavior
  behavior: 'patrol' | 'chase' | 'guard' | 'flee';
  canOpenDoors: boolean;
  sideSteps: boolean;           // can strafe to avoid projectiles?
}
```

### Creature List (from dmweb.free.fr/?q=node/1363):
```
Mummy, Screamer (slime), Troopers (blue sword guys), Magenta Worm,
Rock Pile (enemy), Pain Rat, Animated Armor, Skeleton, Oitu (ghost),
Couatl (flying serpent), Giant Wasp, Vexirk (demon), Fire Drake,
Red Dragon, Stone Golem, Water Elemental, Rust Monster, 
Materializer, Giggler (thief creature), Lord Chaos (boss)
```

### Monster AI Behavior
- **Patrol**: Move randomly through accessible tiles, reverse on dead ends
- **Chase**: Move toward nearest party using simple pathfinding (no diagonal, check line of sight)
- **Guard**: Stay near spawn point, chase if party enters range, return after
- **Flee**: Move away from party (used when creature HP is low, or for frightened creatures near light)
- **Sidestep**: Some creatures dodge sideways after being hit or when projectile approaches
- All creatures respect collision with walls, closed doors, and pits. Some creatures can open doors.

---

## 10. Item System

### Item Categories
```typescript
type ItemCategory = 
  | 'weapon'     // swords, axes, maces, daggers, bows, staffs
  | 'armor'      // head, torso, legs, feet pieces
  | 'shield'     // shields (equip in hand)
  | 'potion'     // consumable potions
  | 'scroll'     // reveals spell rune combinations
  | 'key'        // opens specific doors
  | 'torch'      // provides light, has charges
  | 'food'       // restores food meter
  | 'water_container' // flask, waterskin — fills at fountains
  | 'chest'      // container for other items
  | 'miscellaneous'   // quest items, gems, bones, etc.
;

interface ItemDefinition {
  id: number;
  name: string;
  category: ItemCategory;
  weight: number;                // affects load
  graphicFloor: number;          // sprite when on ground
  graphicInventory: number;      // sprite in inventory/hand
  
  // Weapon properties (if weapon):
  weaponClass?: number;          // determines available actions
  damage?: number;               // base damage
  distance?: number;             // throw range
  
  // Armor properties:
  armorStrength?: number;        // 0-200
  sharpResistance?: number;      // 0-7
  
  // Equipment slot:
  equipSlot?: 'head' | 'torso' | 'legs' | 'feet' | 'hand' | 'neck' | 'pouch';
  
  // Stat modifiers when equipped:
  statModifiers?: Partial<ChampionStats>;
  
  // Special properties:
  charges?: number;              // for torches, wands
  lightPower?: number;           // illumination provided
  foodValue?: number;            // for food items
  waterCapacity?: number;        // for flasks/waterskins
  
  // Potion type (for created potions):
  potionType?: string;
}
```

### Inventory System
- Each champion has: 2 hand slots, head, torso, legs, feet, neck, 2 pouch slots, backpack (17 slots)
- Items can only be placed in valid slots (swords in hands, boots on feet, etc.)
- Weight affects stamina consumption: heavier load = faster stamina drain
- The **Mouth** slot: click food/potion to mouth to consume
- The **Eye** slot: click item to eye to inspect (shows item description)
- **Containers** (chests, pouches): open to see sub-inventory grid
- **Item manipulation**: Click to pick up, click again to place. Swap if destination occupied.

---

## 11. Survival Systems

### Food
- Each champion has a food meter (0-2048, displayed as bar)
- Decreases over time (~1 per tick)
- At 0: stamina regeneration stops, stamina starts decreasing
- Food sources: Screamer slices (from killed Screamer slimes), bread, apples, corn, drumsticks, dragon steaks
- Champions do NOT share food — each has individual meter

### Water  
- Each champion has a water meter (0-2048)
- Decreases over time (slower than food)
- At 0: same effect as food depletion
- Water sources: Fountains (click to drink in later versions, or fill flask/waterskin), water containers

### Light
- Dungeon starts dark. Light comes from:
  - **Torch spell** (FUL): dim, short duration (~15 seconds at Lo power)
  - **Light spell** (OH IR RA): bright, longer duration (~22 seconds at Lo power)
  - **Torch item**: when held in hand, provides light. Has charges that deplete.
  - Some items glow when equipped
- Light level affects viewport rendering (palette dimming) and monster behavior
- Duration scales with power rune: higher power = longer duration

### Stamina & Health Regeneration
- Both regenerate slowly over time when champion is alive
- Rate depends on Vitality stat
- Sleeping (party not moving, no combat) increases regeneration rate significantly
- Mana regenerates based on Wisdom and Priest/Wizard levels
- Mana regeneration consumes a small amount of Stamina

---

## 12. Dungeon Mechanics

### Doors
- **Wooden doors**: can be broken down by attacks
- **Iron doors**: require buttons, levers, or keys
- **Champion doors**: only specific champions can open
- **Ra doors**: open with Zo spell
- Doors can be opened/closed by: buttons (wall-mounted), pressure plates, levers, keys, spells (Zo), attacks

### Pressure Plates
- **Party-triggered**: activate when party steps on them
- **Creature-triggered**: activate when monster steps on
- **Item-triggered**: activate when item placed/thrown onto them
- **Any-triggered**: any of the above
- Effects: open/close doors, activate/deactivate teleporters, trigger pits

### Teleporters
- Some visible (swirling graphic), some invisible
- Can teleport to any tile on any level
- Can set facing direction after teleport
- Some are one-way, some bidirectional
- Can be turned on/off by mechanisms

### Pits
- **Open pit**: visible hole, party falls to level below
- **Hidden pit**: floor looks normal, opens when stepped on (or triggered by mechanism)
- **Toggling pits**: switch between open and closed via mechanisms
- Items can be dropped down pits
- Falling damages all champions based on fall height

### Text on Walls
- Some walls display text when clicked (lore, hints, puzzle clues)
- Scrolls on walls reveal spell rune combinations

### Vi Altars (Resurrection)
- Located at specific points in dungeon
- Place dead champion's bones on altar
- Choose **Resurrect** (keep all skills, restore to pre-death state) or **Reincarnate** (lose all skill levels, but stats improve slightly)

---

## 13. Multiplayer Architecture

### Server Authority Model
```
Client A ──→ [Input Message] ──→ SERVER ──→ [State Update] ──→ Client A
Client B ──→ [Input Message] ──→        ──→ [State Update] ──→ Client B
                                    ↓
                               Game World
                            (single source of truth)
```

### WebSocket Protocol Messages

**Client → Server**:
```typescript
type ClientMessage =
  | { type: 'MOVE', direction: 'forward' | 'backward' | 'strafe_left' | 'strafe_right' }
  | { type: 'TURN', direction: 'left' | 'right' }
  | { type: 'ATTACK', championIndex: number, handSlot: 'left' | 'right', actionIndex: number }
  | { type: 'CAST_SPELL', championIndex: number, runes: number[] }
  | { type: 'USE_ITEM', championIndex: number, fromSlot: InventorySlot, toSlot: InventorySlot }
  | { type: 'PICK_UP_ITEM', championIndex: number, floorItemIndex: number }
  | { type: 'DROP_ITEM', championIndex: number, slot: InventorySlot }
  | { type: 'THROW_ITEM', championIndex: number, slot: InventorySlot }
  | { type: 'CLICK_WALL', face: Direction, decorationType: string }
  | { type: 'INTERACT_DOOR' }
  | { type: 'RESURRECT', altarPosition: Position, boneSlot: InventorySlot, mode: 'resurrect' | 'reincarnate' }
  | { type: 'SELECT_CHAMPION', mirrorIndex: number }  // Hall of Heroes
  | { type: 'CHAT', text: string }
;
```

**Server → Client**:
```typescript
type ServerMessage =
  | { type: 'FULL_STATE', state: PartyState }           // On connect, level change
  | { type: 'PARTY_UPDATE', changes: Partial<PartyState> }  // Incremental updates
  | { type: 'VIEWPORT_UPDATE', visibleCreatures: VisibleEntity[], visibleItems: VisibleEntity[], visibleParties: VisibleEntity[] }
  | { type: 'COMBAT_EVENT', source: string, target: string, damage: number, type: string }
  | { type: 'SOUND_EVENT', soundId: string, volume: number, pan: number }
  | { type: 'TEXT_MESSAGE', text: string }               // Wall text, game messages
  | { type: 'CHAMPION_DIED', championIndex: number }
  | { type: 'LEVEL_CHANGE', newLevel: number }
  | { type: 'OTHER_PARTY_VISIBLE', partyId: string, position: Position, facing: Direction }
  | { type: 'OTHER_PARTY_GONE', partyId: string }
  | { type: 'CHAT_MESSAGE', fromParty: string, text: string }
;
```

### Tick Rate
- Server runs the game clock at approximately **5.45 ticks per second** (matching original Atari ST at 60Hz with 11 VBLs per tick)
- Each tick: process queued player inputs, update creature AI, resolve combat, update survival meters, check mechanisms
- Broadcast state updates to all affected clients after each tick

### Multiplayer-Specific Rules

**Shared Dungeon Instance**:
- All parties share the same dungeon. Doors opened by one party stay open for all.
- Items picked up by one party are removed from the floor for all.
- Monster spawns are shared — if Party A kills a creature, it's dead for everyone.
- Each party can be on any level independently.

**PvP Combat**:
- When parties are on adjacent tiles facing each other (or same tile), PvP mode activates
- The other party's champions are rendered as a special "adventurer party" sprite
- Combat uses the same mechanics as monster combat:
  - Attacking party's champion attacks as normal (weapon damage + skills)
  - Defending party's champions act as defenders with their actual armor values and HP
  - The "creature equivalent" of a defending party uses the front-row champions' combined stats
- Killed champions in PvP drop their equipment on the ground (lootable)
- Party wipe in PvP: all champions dead → respawn at Hall of Heroes with no equipment

**Party Visibility**:
- Parties within 3 tiles of each other (line of sight) are visible in each other's viewport
- Render other parties as a distinct sprite (different from any monster)
- Other party's light sources contribute to local lighting

---

## 14. Asset Pipeline

### Sprite Extraction Strategy
The original game's graphics are stored in a proprietary format in `graphics.dat`. Multiple tools exist to extract them:

1. **CSBGraffer** (http://dmweb.free.fr/community/tools/csbgraffer/) — extracts all graphics to individual files
2. **DM/CSB Data File Decoders** (http://dmweb.free.fr/community/tools/dm-csb-and-dmii-data-files-and-animations-decoders-for-pc/) — command-line extractors
3. **ReDMCSB source** — contains the exact rendering pipeline showing how sprites are composited

### Required Sprite Sheets
Create these sprite atlases from extracted graphics:

| Atlas | Contents | Approximate Count |
|-------|----------|-------------------|
| `walls.png` | Wall segments at 3 distances × 5 lateral positions | ~60 sprites |
| `floors.png` | Floor/ceiling tiles, pit graphics | ~10 sprites |
| `doors.png` | Door types × open/closed × 3 distances | ~30 sprites |
| `decorations.png` | Wall decorations (buttons, levers, alcoves, text, altars, fountains) | ~40 sprites |
| `creatures.png` | All creature types × 3 sizes × animation frames | ~200 sprites |
| `items-floor.png` | All items as they appear on the floor | ~100 sprites |
| `items-inventory.png` | All items as they appear in inventory | ~100 sprites |
| `ui.png` | Champion portraits, action buttons, rune symbols, bars, borders | ~150 sprites |
| `effects.png` | Fireball, lightning, poison cloud, spell effects | ~30 sprites |

### Fallback: Procedural Placeholders
If original graphics extraction is complex, generate placeholder graphics:
- Walls: solid colored rectangles with brick-line patterns, darkened by distance
- Creatures: simple colored shapes with eyes/features
- Items: distinctive colored icons
- UI: clean pixel-art interface matching original layout proportions

This allows the game to be playable immediately while real graphics are integrated later.

---

## 15. Implementation Phases

### Phase 1: Core Engine (Target: Playable dungeon walk-through)
1. Set up monorepo with Vite + TypeScript
2. Implement 320×200 canvas with pixel scaling
3. Build viewport renderer with wall compositing (placeholder wall graphics)
4. Implement grid-based movement (forward/back/strafe/turn)
5. Load Level 0 (Hall of Heroes) and Level 1 dungeon geometry
6. Implement basic collision detection (walls, closed doors)
7. Render floor items as sprites
8. Build UI layout: champion portraits, movement arrows, hand slots
9. Implement basic door interaction (open/close)

**Deliverable**: Walk around Levels 0-1 in browser, see walls/doors/items, open doors.

### Phase 2: Champion & Item Systems
1. Implement champion data structures with all 24 champions
2. Build Hall of Heroes selection UI (resurrect/reincarnate mirrors)
3. Implement inventory system (paper-doll, backpack, drag-and-drop)
4. Implement item equipping and stat modifiers
5. Build champion stat sheet (eye inspection)
6. Implement food/water/stamina/health/mana bars and depletion
7. Implement light system (torch spell, torch items, palette dimming)

**Deliverable**: Select party, equip items, manage inventory, watch survival meters.

### Phase 3: Combat & Magic
1. Implement weapon action system (swing/thrust/chop/etc. per weapon class)
2. Implement damage calculation formulas
3. Add creatures to dungeon levels with basic AI (patrol + chase)
4. Implement creature rendering in viewport (3 distance sizes)
5. Implement spell casting UI (rune selection → cast)
6. Implement all priest and wizard spells
7. Implement potion creation system
8. Implement projectile system (fireballs, thrown items, arrows)
9. Implement death, bones, Vi Altar resurrection

**Deliverable**: Full single-player combat with creatures and magic.

### Phase 4: Dungeon Content
1. Implement all 14 dungeon levels with correct geometry
2. Implement all puzzle mechanisms (pressure plates, teleporters, pits, hidden walls)
3. Add all creatures to correct spawn positions
4. Place all items in correct dungeon positions
5. Implement wall text and scroll content
6. Add sound effects (Web Audio API)
7. Implement stairs (level transitions)
8. Implement Lord Chaos boss encounter and Firestaff puzzle

**Deliverable**: Complete single-player Dungeon Master experience.

### Phase 5: Multiplayer
1. Set up Node.js WebSocket server
2. Move game logic to server (server-authoritative)
3. Implement client-server protocol (input → state sync)
4. Handle multiple parties in shared dungeon
5. Implement other-party rendering in viewport
6. Implement PvP combat resolution
7. Add lobby system (create/join game)
8. Add chat system
9. Handle reconnection and save/load
10. Implement party death/respawn in PvP

**Deliverable**: Full multiplayer Dungeon Master with PvP.

### Phase 6: Polish
1. Replace placeholder graphics with extracted originals
2. Fine-tune timing to match original game feel
3. Add all sound effects
4. Mobile touch controls
5. Performance optimization
6. Deployment (Docker container, static frontend on CDN)

---

## 16. Key Reference Sources (in priority order)

1. **ReDMCSB Reverse-Engineered Source Code** — http://dmweb.free.fr/community/redmcsb/
   - Exact C source that compiles to identical Atari ST binary
   - THE authoritative reference for all game mechanics, formulas, timing
   
2. **CSBwin Source Code** — https://github.com/BeipDev/CSBWin
   - Working C++ port, easier to read than ReDMCSB
   - Contains dungeon.dat parser, all game logic
   
3. **Dungeon Master Encyclopaedia** — http://dmweb.free.fr/
   - Champions: http://dmweb.free.fr/?q=node/199
   - Items: http://dmweb.free.fr/games/dungeon-master/solutions/items/
   - Creatures: http://dmweb.free.fr/?q=node/1363
   - Spells: http://dmweb.free.fr/?q=node/195
   - Skills: http://dmweb.free.fr/?q=node/691
   - Dungeon maps: http://dmweb.free.fr/games/dungeon-master/solutions/maps-christophef/
   - File formats: http://dmweb.free.fr/community/documentation/file-formats/dungeon-files/
   
4. **CSBwin Technical Documentation** — http://www.dianneandpaul.net/CSBwin/TechDoc/
   - Viewport rendering details, palette management, timing
   
5. **StrategyWiki Spell List** — https://strategywiki.org/wiki/Dungeon_Master/Spells
   
6. **Dungeon Master Forum** — https://www.dungeon-master.com/forum/
   - Community knowledge base, edge case discussions

---

## 17. Development Guidelines for Claude Code

### Starting the Project
```bash
mkdir dungeon-master-web && cd dungeon-master-web
npm init -y
# Set up workspaces in package.json for packages/shared, packages/server, packages/client
```

### Critical Implementation Notes

1. **Start with Phase 1**. Get walls rendering and movement working before anything else. This is the hardest visual challenge and must be right.

2. **The viewport renderer is the core technical challenge.** Don't try raycasting. The original composites pre-positioned 2D wall segment images. Build a lookup table mapping (relative_tile_position, wall_face) → (screen_x, screen_y, width, height, sprite_index).

3. **Use placeholder graphics initially.** Generate simple colored rectangles for walls (gray), floors (brown), doors (darker brown). This lets you test all game logic without needing sprite extraction.

4. **Game timing**: Use `requestAnimationFrame` for rendering, but run game logic on a separate fixed-timestep loop (~5.45 ticks/sec). Don't tie game logic to frame rate.

5. **TypeScript strict mode**: Use it. The game has complex interconnected state. Strong typing will save massive debugging time.

6. **Test with Level 1 only** during development. It has all the basic mechanics (doors, buttons, creatures, items, pits, text) without the complexity of later levels.

7. **The multiplayer architecture should be designed from Phase 1** even if not implemented until Phase 5. Structure code so game logic lives in shared/server packages, not in the client renderer.

8. **Front-row/back-row** is a critical and easy-to-forget mechanic. Champions 0-1 are front (can melee, get hit first), champions 2-3 are back row (ranged only, protected).

9. **Per-champion cooldowns** are the key to the real-time combat feel. Each champion acts independently. The player clicks fast between champions to manage all four.

10. **Save frequently during development** — dungeon data entry is tedious. Consider writing a simple dungeon level editor tool or parser that reads community map data formats.

### Code Style
- Functional where possible, class-based for entities with state (Champion, Creature, Party)
- No global mutable state — all game state in a single GameWorld object
- All random number generation through a seeded RNG for reproducibility
- Separate pure game logic from rendering completely
