export type TraitId =
  // 14 Multi-unit Origins (Bands)
  | 'beachpop'
  | 'classical'
  | 'edm'
  | 'gufeng'
  | 'heartsteel'
  | 'hyperpop'
  | 'illbeats'
  | 'ionicspark'
  | 'jazz'
  | 'kda'
  | 'pentakill'
  | 'rnb'
  | 'rock'
  | 'truedamage'
  // 14 Multi-unit Classes
  | 'arcanist'
  | 'bodyguard'
  | 'choreographer'
  | 'collab'
  | 'encore'
  | 'frontman'
  | 'hitmaker'
  | 'juggernaut'
  | 'manager'
  | 'prodigy'
  | 'renegade'
  | 'slayer'
  | 'swiftstriker'
  | 'trickshot'
  // 19 Solo Artist Traits
  | 'eightbit'
  | 'beatmaster'
  | 'boyband'
  | 'composer'
  | 'country'
  | 'disco'
  | 'emo'
  | 'freestyle'
  | 'goth'
  | 'hypeman'
  | 'indie'
  | 'mariachi'
  | 'melodicheart'
  | 'onemonsterband'
  | 'producer'
  | 'recordmogul'
  | 'synthwave'
  | 'tango'
  | 'windblessed'
  // 3 Official Riot Set 19 Bonus Evolution/Instrument Traits (Total = 50 Official Traits)
  | 'risingstar'
  | 'superstar'
  | 'mysticalinstrument';

export type CostTier = 1 | 2 | 3 | 4 | 5 | 7;

export type DamageType = 'physical' | 'magic' | 'true';

export type TacticianId =
  | 'pengu'
  | 'choncc'
  | 'aoshin'
  | 'chibi_ahri'
  | 'dango'
  | 'poggles'
  | 'poro'
  | 'chibi_yasuo'
  | 'chibi_jinx';

export interface TacticianDef {
  id: TacticianId;
  name: string;
  title: string;
  icon: string;
  primaryColor: string;
  accentColor: string;
  finisherName: string;
  finisherStyle:
    | 'gold_slash'
    | 'drum_quake'
    | 'storm_bolt'
    | 'fox_star'
    | 'mochi_roll'
    | 'sonic_bubbles'
    | 'poro_barrage'
    | 'neon_tempest'
    | 'mega_rocket';
}

export interface HexCoord {
  col: number;
  row: number;
}

export interface ChampionDef {
  id: string;
  name: string;
  title: string;
  role: string;
  cost: CostTier;
  traits: TraitId[];
  effects?: string[];
  locked?: boolean;
  unlockReqText?: string;
  unlockMinLevel?: number;
  teamSlots?: number; // 2 for Baron Nashor!
  maxHp: number;
  ad: number;
  ap: number;
  armor: number;
  mr: number;
  attackSpeed: number;
  range: number;
  maxMana: number;
  startMana: number;
  critChance: number;
  critMult: number;
  skillName: string;
  skillDesc: string;
  skillDamageType: DamageType;
  skillValues: [number, number, number];
  portraitUrl: string;
  accentColor: string;
  isMonster?: boolean;
}

export interface TraitBreakpoint {
  count: number;
  tier: 'bronze' | 'silver' | 'gold' | 'prismatic';
  summary: string;
}

export interface TraitDef {
  id: TraitId;
  name: string;
  kind: 'origin' | 'class' | 'solo';
  icon: string;
  color: string;
  description: string;
  breakpoints: TraitBreakpoint[];
  countByStars?: boolean; // K/DA Set 19 scales by star levels!
}

export type ComponentItemId =
  | 'sword'
  | 'bow'
  | 'rod'
  | 'vest'
  | 'belt'
  | 'tear'
  | 'cloak'
  | 'glove'
  | 'spatula'
  | 'pan';

export type ConsumableItemId =
  | 'item_remover'
  | 'reforger'
  | 'champ_duplicator';

export type CompletedItemId =
  // Original 21 + 15 new Cloak & Glove Completed Items (= Full 36 Official TFT Base Recipes!)
  | 'infinity_edge'
  | 'deathblade'
  | 'giant_slayer'
  | 'hextech_gunblade'
  | 'bloodthirster'
  | 'edge_of_night'
  | 'spear_of_shojin'
  | 'guinsoo'
  | 'rapid_firecannon'
  | 'red_buff'
  | 'titan_resolve'
  | 'krakens_fury'
  | 'last_whisper'
  | 'rabadon'
  | 'jeweled_gauntlet'
  | 'crownguard'
  | 'ionic_spark_item'
  | 'archangel'
  | 'bramble_vest'
  | 'sunfire_cape'
  | 'gargoyle'
  | 'protectors_vow'
  | 'steadfast_heart'
  | 'warmog'
  | 'evenshroud'
  | 'guardbreaker'
  | 'blue_buff'
  | 'adaptive_helm'
  | 'hand_of_justice'
  | 'dragons_claw'
  | 'quicksilver'
  | 'thiefs_gloves'
  | 'morello'
  | 'sterak'
  | 'redemption'
  | 'statikk'
  | 'frozen_heart'
  // 3 Tactician +1 Team Size Items (Spatula / Frying Pan combos)
  | 'tacticians_crown'
  | 'tacticians_cape'
  | 'tacticians_shield'
  // 16 Official Set 19 Craftable Emblems (8 Spatula Origin + 8 Pan Class)
  | 'emblem_pentakill'
  | 'emblem_classical'
  | 'emblem_kda'
  | 'emblem_beachpop'
  | 'emblem_heartsteel'
  | 'emblem_ionicspark'
  | 'emblem_illbeats'
  | 'emblem_rock'
  | 'emblem_hitmaker'
  | 'emblem_swiftstriker'
  | 'emblem_arcanist'
  | 'emblem_prodigy'
  | 'emblem_bodyguard'
  | 'emblem_slayer'
  | 'emblem_frontman'
  | 'emblem_renegade'
  // 6 Official Set 19 Uncraftable Special Emblems (Augments, Carousel, Gold Orbs, Reforger)
  | 'emblem_truedamage'
  | 'emblem_jazz'
  | 'emblem_hyperpop'
  | 'emblem_choreographer'
  | 'emblem_juggernaut'
  | 'emblem_manager';

export type ItemId = ComponentItemId | CompletedItemId | ConsumableItemId;

export interface ItemStats {
  ad?: number;      // flat AD bonus
  adPct?: number;   // percentage AD bonus (e.g., 0.55 = +55% AD for Deathblade!)
  ap?: number;
  as?: number;      // percentage Attack Speed bonus (e.g., 0.25 = +25% AS)
  hp?: number;
  hpPct?: number;   // percentage Max HP bonus (e.g., 0.12 = +12% Max HP for Warmog!)
  armor?: number;
  mr?: number;
  mana?: number;
  critChance?: number;
  critDamage?: number;
  omnivamp?: number;
  dmgAmp?: number;
  dmgReduction?: number;
  range?: number;
}

export interface ItemDef {
  id: ItemId;
  name: string;
  shortName: string;
  isComponent: boolean;
  isConsumable?: boolean;
  grantsTrait?: TraitId;
  grantsTeamSize?: number;
  recipe?: [ComponentItemId, ComponentItemId];
  color: string;
  icon: string;
  riotIconFile?: string; // Official Riot DDragon 16.23.1 tft-item/*.png!
  stats: ItemStats;
  passive?: string;
  metaTier?: 'S' | 'A' | 'B';
  avgPlace?: string;
  bestFor?: string;
}

export type AugmentTier = 'silver' | 'gold' | 'prismatic';

export interface AugmentDef {
  id: string;
  name: string;
  tier: AugmentTier;
  category: 'hero' | 'prismatic_tour' | 'economy' | 'items' | 'combat';
  icon: string;
  description: string;
  shortDesc: string;
  tag?: string;
  heroChampId?: string;
  allowedStages?: number[]; // e.g. [2] for 2-1 Hero Augments
}

export interface EncounterDef {
  id: string;
  name: string;
  championName: string;
  champId?: string;
  icon: string;
  category: 'resource' | 'economy' | 'augment_tier' | 'festival';
  description: string;
  accentColor: string;
  augmentTierOverride?: [AugmentTier | null, AugmentTier | null, AugmentTier | null];
}

export interface OwnedUnit {
  uid: string;
  champId: string;
  stars: 1 | 2 | 3;
  items: ItemId[];
  location: { type: 'bench'; slot: number } | { type: 'board'; col: number; row: number };
  lockedUntilStage?: number;
  lockedUntilRound?: number;
}

export interface ShopSlot {
  champId: string;
  purchased: boolean;
  isUnlockGuaranteed?: boolean;
}

export interface LootOrb {
  id: string;
  x: number;
  y: number;
  tier: 'common' | 'rare' | 'gold';
  rewardType: 'gold' | 'item' | 'champion' | 'anvil' | 'completed_anvil';
  goldAmount?: number;
  itemId?: ItemId;
  champId?: string;
  collected: boolean;
  spawnTime: number;
}

export interface DamageRecord {
  uid: string;
  champId: string;
  name: string;
  stars: 1 | 2 | 3;
  team: 'player' | 'enemy';
  physical: number;
  magic: number;
  trueDmg: number;
  taken: number;
  healed: number;
  kills: number;
}

export interface CombatUnit {
  uid: string;
  champId: string;
  name: string;
  team: 'player' | 'enemy';
  stars: 1 | 2 | 3;
  items: ItemId[];
  traits: TraitId[];
  isMonster?: boolean;
  ccImmune?: boolean;
  noBasicAttack?: boolean;

  col: number;
  row: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  facing: number;

  maxHp: number;
  hp: number;
  shield: number;
  ad: number;
  ap: number;
  armor: number;
  mr: number;
  attackSpeed: number;
  range: number;
  maxMana: number;
  mana: number;
  critChance: number;
  critMult: number;
  omnivamp: number;
  spellCrit: boolean;
  dmgAmp: number;
  dmgReduction: number;

  alive: boolean;
  attackCooldown: number;
  moveCooldown: number;
  stunTimer: number;
  attackAnimTimer: number;
  castAnimTimer: number;
  hitFlashTimer: number;
  guinsooStacks: number;
  guinsooTimer: number;
  krakenStacks: number;
  titanStacks: number;
  archangelTimer: number;
  sunfireTimer: number;
  warmogTimer: number;
  dragonClawTimer: number;
  adaptiveTimer: number;
  qssTimer: number;
  nashorTimer: number;
  nashorActive: boolean;
  crownguardTriggered: boolean;
  edgeOfNightUsed: boolean;
  sterakUsed: boolean;
  brambleCooldown: number;
  shredArmorTimer: number;
  shredMrTimer: number;
  baseAttackSpeed: number;
  baseArmor: number;
  baseMr: number;
  gargoyleBonus: number;
  burnTimer: number;
  killStacks: number;
  castCount: number;
  leaped: boolean;
  btShieldUsed: boolean;
  frozenShieldUsed: boolean;
  kdaEncoreDone: boolean;
  periodicTimer: number;
  hitCounter: number;
  ascended: boolean;
  secondWindDone: boolean;
  targetUid: string | null;
}

export interface Projectile {
  id: string;
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  targetUid?: string;
  speed: number;
  color: string;
  size: number;
  style:
    | 'arrow'
    | 'frost_arrow'
    | 'orb'
    | 'fox_orb'
    | 'rocket'
    | 'bomb'
    | 'shuriken'
    | 'feather'
    | 'music_note'
    | 'bolt'
    | 'energy_wave';
  onHit?: () => void;
  life: number;
  maxLife: number;
}

export type SpellVfxKind =
  | 'ring'
  | 'beam'
  | 'rainbow_laser'
  | 'slash'
  | 'shadow_cross'
  | 'whirlwind'
  | 'axe_cleave'
  | 'dagger_storm'
  | 'tornado'
  | 'solar_pillar'
  | 'mace_slam'
  | 'galaxy_star'
  | 'music_wave'
  | 'flame_cone'
  | 'frost_shatter'
  | 'lightning_slam'
  | 'haymaker'
  | 'feather_fan'
  | 'meteor'
  | 'shield'
  | 'starup'
  | 'explosion'
  | 'heal'
  | 'stun'
  | 'tactician_bolt'
  | 'hit_spark'
  | 'crit_burst';

export interface VisualEffect {
  id: string;
  kind: SpellVfxKind;
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  radius: number;
  color: string;
  secondaryColor?: string;
  age: number;
  duration: number;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  age: number;
  duration: number;
  isCrit?: boolean;
}

export interface BotPlayer {
  id: string;
  name: string;
  avatarEmoji: string;
  color: string;
  hp: number;
  prevHp?: number;
  maxHp: number;
  level: number;
  streak: number;
  eliminated: boolean;
  preferredTraits: TraitId[];
  boardPower: number;
  rosterPreview: { champId: string; stars: 1 | 2 | 3 }[];
  boardSnapshot?: { champId: string; stars: 1 | 2 | 3; col: number; row: number; items: ItemId[] }[];
  benchRoster?: { champId: string; stars: 1 | 2 | 3 }[];
}

export type RoundPhase =
  | 'title'
  | 'carousel'
  | 'augment'
  | 'anvil'
  | 'prep'
  | 'combat'
  | 'round_end'
  | 'game_over';

export interface StageInfo {
  stage: number;
  round: number;
  isPvE: boolean;
  pveName?: string;
  isAugmentRound: boolean;
  isAnvilRound: boolean;
  isCarouselRound?: boolean;
}

export interface ActiveTraitStatus {
  trait: TraitDef;
  count: number;
  activeBreakpoint: TraitBreakpoint | null;
  nextBreakpoint: TraitBreakpoint | null;
}

export type ArenaId =
  | 'celestial_festival'
  | 'kda_neon_stage'
  | 'ionia_blossom'
  | 'pentakill_citadel'
  | 'heartsteel_vault'
  | 'beachpop_island'
  | 'gufeng_pavilion'
  | 'eightbit_arcade';

export type BoomId =
  | 'prism_laser'
  | 'spirit_blossom_petals'
  | 'inferno_meteor'
  | 'thunder_dragon'
  | 'kda_spotlight'
  | 'heartsteel_jackpot'
  | 'arcade_pixel_blast'
  | 'ocean_tidal_wave'
  | 'gufeng_jade_dragon'
  | 'poro_cannon';

export interface ArenaFloorQuad {
  topY: number;
  botY: number;
  topLeftX: number;
  topRightX: number;
  botLeftX: number;
  botRightX: number;
  benchY: number;
  benchH: number;
  benchLeftX: number;
  benchRightX: number;
  playerPedX: number;
  playerPedY: number;
  enemyPedX: number;
  enemyPedY: number;
}

export interface ArenaDef {
  id: ArenaId;
  name: string;
  subtitle: string;
  imageUrl: string;
  accentColor: string;
  hexPlayerFill: string;
  hexPlayerStroke: string;
  floor: ArenaFloorQuad;
}

export interface BoomDef {
  id: BoomId;
  name: string;
  icon: string;
  color: string;
  secondaryColor: string;
  description: string;
}

export interface BoomVfxEvent {
  id: string;
  boomId: BoomId;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  damage: number;
  createdAt: number; // performance.now() ms
  durationMs: number;
}

export interface FinisherEvent {
  id: string;
  tactician: TacticianDef;
  victimName: string;
  isVictoryFinal: boolean;
}

export interface UnlockProgressStats {
  rerollsBeforeStage2_4: number;
  hyperpopCasts: number;
  hyperpopKills: number;
  hyperpopHype: number;
  classicalCaptivateSec: number;
  xayahTeamDamage: number;
  xayahInterestEarned: number;
  xayahPlayerDamage: number;
  trueDamageBling: number;
  ionicFanCheers: number;
  malzaharDamage: number;
  collabInspired: number;
  winStreakMax: number;
  lossStreakMax: number;
}

export interface SpecialTraitState {
  // True Damage + Freestyle (Akali TD) Side A (Win/Gold) vs Side B (Loss/Heal)
  tdSide: 'A' | 'B';
  tdBling: number;
  // Heartsteel Bias (Thần Tượng: max 1 at HS 3, max 2 at HS 5+)
  heartsteelBiases: string[];
  // Illbeats Decibel Mixer (attack decibels; defense = maxDecibels - atk)
  illbeatsAtkDecibels: number;
  // Producer (Sona) chosen Band Origin
  sonaBand: TraitId;
  // Collab random 3 champs chosen per match
  collabChampIds: string[];
  // Hyperpop + Hype Man (Teemo) Hype progression
  hyperpopHype: number;
  hyperpopLevel: number;
  // 8-Bit (Miss Fortune) High Score & Reward Tier
  eightBitScore: number;
  eightBitTier: number;
  // Goth (Zeri) permanently stolen AD across rounds
  zeriGothBonusAd: number;
  // Tango (Twisted Fate) flag whether shop was rerolled this round
  rerolledThisRound: boolean;
  // Gu Feng 4 Level 11 Scroll
  guFengMaxLevel11: boolean;
}
