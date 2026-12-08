export type BodyArchetype =
  | 'slender'      // Agile female / mage / assassin / performer
  | 'athletic'     // Standard warrior / marksman / fighter
  | 'bruiser'      // Broad-shouldered tank / juggernaut
  | 'yordle'       // Cute compact big-headed yordle
  | 'floating'     // Floating concert mage / angel / spirit
  | 'void_boss'    // Baron Nashor colossal serpent
  | 'bear_beast'   // Tibbers / massive beast
  | 'slime_blob'   // Zac translucent bouncing slime
  | 'cat_book'     // Yuumi cat riding floating spellbook
  | 'yeti_rider'   // Nunu riding giant Yeti Willump
  | 'mummy'        // Amumu wrapped bandage boy
  | 'croc_beast'   // Renekton armored crocodile
  | 'jackal'       // Nasus Anubis guardian
  | 'minotaur'     // Alistar horned bull tank
  | 'monkey_king'  // Wukong
  | 'colossus'     // Galio winged white-gold statue
  | 'spider_queen' // Elise with arachnid back legs
  | 'chem_spider'; // Smeech cyber-spider jazz mobster

export type HairHeadStyle =
  | 'long_flowing'
  | 'twin_braids'
  | 'twin_drills'
  | 'ponytail'
  | 'spiky'
  | 'mohawk'
  | 'bob'
  | 'slick_back'
  | 'hood'
  | 'knight_helm'
  | 'horned_helm'
  | 'crown'
  | 'fedora'
  | 'wizard_hat'
  | 'scout_hat'
  | 'blindfold'
  | 'jhin_mask'
  | 'akali_mask'
  | 'flaming_skull'
  | 'visor_shades'
  | 'headphones'
  | 'bald_beard'
  | 'bandages'
  | 'beast_head';

export type BackAccessory =
  | 'none'
  | 'fox_tails_9'
  | 'angel_wings'
  | 'crystal_wings'
  | 'demon_wings'
  | 'feather_cloak'
  | 'cape'
  | 'fur_collar'
  | 'etwahl_deck'
  | 'hover_stage'
  | 'dark_orbs'
  | 'spider_legs'
  | 'scarf'
  | 'halo'
  | 'rock_aura'
  | 'music_ring'
  | 'dragon_tail'
  | 'deer_body'
  | 'twin_lashers';

export type HeadAccessory =
  | 'none'
  | 'fox_ears'
  | 'cat_ears'
  | 'bunny_ears'
  | 'yordle_ears'
  | 'deer_antlers'
  | 'horns'
  | 'headphones'
  | 'crown_gem'
  | 'sunglasses'
  | 'star_clip';

export type WeaponKind =
  | 'greatsword'
  | 'katana'
  | 'dual_katanas'
  | 'dual_daggers'
  | 'giant_scissors'
  | 'scythe'
  | 'lantern_hook'
  | 'great_axe'
  | 'dual_axes'
  | 'heavy_mace'
  | 'ram_shield'
  | 'sun_shield_sword'
  | 'lance_shield'
  | 'gauntlets'
  | 'bow'
  | 'crossbow'
  | 'rocket_launcher'
  | 'cannon'
  | 'dual_guns'
  | 'rifle'
  | 'long_pistol'
  | 'magic_staff'
  | 'spirit_orb'
  | 'feathers'
  | 'ring_blade'
  | 'guitar_blade'
  | 'etwahl'
  | 'cards'
  | 'spear'
  | 'bo_staff'
  | 'idol_totem'
  | 'bombs'
  | 'blowgun'
  | 'saxophone'
  | 'boomerang'
  | 'tonfas'
  | 'claws'
  | 'dragon_fists'
  | 'blade_legs'
  | 'gun_blade'
  | 'shotgun'
  | 'void_jaws'
  | 'spirit_beads'
  | 'horn_instrument'
  | 'mic_stand'
  | 'syringe_cleaver'
  | 'none';

export interface ChampVisualSpec {
  body: BodyArchetype;
  skin: string;
  hair: string;
  hairStyle: HairHeadStyle;
  outfitPrimary: string;
  outfitSecondary: string;
  trim: string;
  eyeColor: string;
  weapon: WeaponKind;
  weaponColor: string;
  back?: BackAccessory;
  headAcc?: HeadAccessory;
  scale?: number;
}

export const CHAMPION_VISUALS: Record<string, ChampVisualSpec> = {
  // ================= 1-COST (15) =================
  elise: {
    body: 'spider_queen', skin: '#f1e4f3', hair: '#1e1b4b', hairStyle: 'crown',
    outfitPrimary: '#4c1d95', outfitSecondary: '#18181b', trim: '#e879f9',
    eyeColor: '#f43f5e', weapon: 'claws', weaponColor: '#c084fc', back: 'spider_legs',
  },
  gnar: {
    body: 'yordle', skin: '#fb923c', hair: '#ea580c', hairStyle: 'beast_head',
    outfitPrimary: '#c2410c', outfitSecondary: '#fef3c7', trim: '#facc15',
    eyeColor: '#1e293b', weapon: 'boomerang', weaponColor: '#fde68a', headAcc: 'yordle_ears',
  },
  katarina: {
    body: 'slender', skin: '#fde2cf', hair: '#dc2626', hairStyle: 'long_flowing',
    outfitPrimary: '#1f2937', outfitSecondary: '#7f1d1d', trim: '#facc15',
    eyeColor: '#4ade80', weapon: 'dual_daggers', weaponColor: '#f43f5e', back: 'scarf',
  },
  kayn: {
    body: 'athletic', skin: '#f5d0b5', hair: '#1e1b4b', hairStyle: 'spiky',
    outfitPrimary: '#be123c', outfitSecondary: '#0f172a', trim: '#38bdf8',
    eyeColor: '#f43f5e', weapon: 'scythe', weaponColor: '#fb7185', back: 'scarf',
  },
  kennen: {
    body: 'yordle', skin: '#a5b4fc', hair: '#312e81', hairStyle: 'hood',
    outfitPrimary: '#0f766e', outfitSecondary: '#0f172a', trim: '#22d3ee',
    eyeColor: '#38bdf8', weapon: 'dual_daggers', weaponColor: '#38bdf8', headAcc: 'yordle_ears',
  },
  kobuko: {
    body: 'yordle', skin: '#fde68a', hair: '#f472b6', hairStyle: 'headphones',
    outfitPrimary: '#db2777', outfitSecondary: '#0284c7', trim: '#fef08a',
    eyeColor: '#0f172a', weapon: 'gauntlets', weaponColor: '#facc15', headAcc: 'yordle_ears', scale: 1.08,
  },
  lillia: {
    body: 'slender', skin: '#fde2cf', hair: '#f472b6', hairStyle: 'long_flowing',
    outfitPrimary: '#581c87', outfitSecondary: '#38bdf8', trim: '#f9a8d4',
    eyeColor: '#facc15', weapon: 'magic_staff', weaponColor: '#f472b6', back: 'deer_body', headAcc: 'deer_antlers',
  },
  neeko: {
    body: 'slender', skin: '#e9d5ff', hair: '#ec4899', hairStyle: 'bob',
    outfitPrimary: '#7e22ce', outfitSecondary: '#06b6d4', trim: '#fde047',
    eyeColor: '#fde047', weapon: 'spirit_orb', weaponColor: '#a855f7', back: 'dragon_tail',
  },
  olaf: {
    body: 'bruiser', skin: '#f5cba7', hair: '#f59e0b', hairStyle: 'horned_helm',
    outfitPrimary: '#7f1d1d', outfitSecondary: '#18181b', trim: '#f97316',
    eyeColor: '#38bdf8', weapon: 'dual_axes', weaponColor: '#f97316', back: 'fur_collar',
  },
  sett: {
    body: 'bruiser', skin: '#f1c29b', hair: '#f43f5e', hairStyle: 'spiky',
    outfitPrimary: '#1e1b4b', outfitSecondary: '#be123c', trim: '#facc15',
    eyeColor: '#facc15', weapon: 'gauntlets', weaponColor: '#fb7185', back: 'fur_collar', headAcc: 'fox_ears',
  },
  taric: {
    body: 'bruiser', skin: '#f5cba7', hair: '#78350f', hairStyle: 'long_flowing',
    outfitPrimary: '#0891b2', outfitSecondary: '#f8fafc', trim: '#facc15',
    eyeColor: '#38bdf8', weapon: 'heavy_mace', weaponColor: '#67e8f9', back: 'cape',
  },
  varus: {
    body: 'athletic', skin: '#e2d4f0', hair: '#f8fafc', hairStyle: 'spiky',
    outfitPrimary: '#450a0a', outfitSecondary: '#7c2d12', trim: '#f97316',
    eyeColor: '#f97316', weapon: 'bow', weaponColor: '#f97316', back: 'scarf',
  },
  yunara: {
    body: 'slender', skin: '#fde2cf', hair: '#1e293b', hairStyle: 'ponytail',
    outfitPrimary: '#4f46e5', outfitSecondary: '#0f172a', trim: '#38bdf8',
    eyeColor: '#38bdf8', weapon: 'spirit_beads', weaponColor: '#38bdf8', back: 'music_ring',
  },
  ziggs: {
    body: 'yordle', skin: '#fde68a', hair: '#92400e', hairStyle: 'visor_shades',
    outfitPrimary: '#db2777', outfitSecondary: '#3b0764', trim: '#facc15',
    eyeColor: '#facc15', weapon: 'bombs', weaponColor: '#f472b6', headAcc: 'yordle_ears',
  },
  zoe: {
    body: 'floating', skin: '#fde2cf', hair: '#f472b6', hairStyle: 'long_flowing',
    outfitPrimary: '#06b6d4', outfitSecondary: '#facc15', trim: '#f472b6',
    eyeColor: '#38bdf8', weapon: 'spirit_orb', weaponColor: '#facc15', headAcc: 'star_clip',
  },

  // ================= 2-COST (18) =================
  annie: {
    body: 'yordle', skin: '#fde2cf', hair: '#991b1b', hairStyle: 'bob',
    outfitPrimary: '#7c3aed', outfitSecondary: '#1e1b4b', trim: '#f97316',
    eyeColor: '#34d399', weapon: 'spirit_orb', weaponColor: '#f97316', headAcc: 'cat_ears',
  },
  ashe: {
    body: 'slender', skin: '#fde2cf', hair: '#e0f2fe', hairStyle: 'long_flowing',
    outfitPrimary: '#0284c7', outfitSecondary: '#0f172a', trim: '#67e8f9',
    eyeColor: '#38bdf8', weapon: 'bow', weaponColor: '#67e8f9', back: 'cape', headAcc: 'crown_gem',
  },
  camille: {
    body: 'slender', skin: '#f1f5f9', hair: '#e2e8f0', hairStyle: 'bob',
    outfitPrimary: '#1e293b', outfitSecondary: '#991b1b', trim: '#f97316',
    eyeColor: '#38bdf8', weapon: 'blade_legs', weaponColor: '#38bdf8', back: 'cape',
  },
  ezreal: {
    body: 'athletic', skin: '#fde2cf', hair: '#facc15', hairStyle: 'spiky',
    outfitPrimary: '#0f172a', outfitSecondary: '#e11d48', trim: '#38bdf8',
    eyeColor: '#38bdf8', weapon: 'gauntlets', weaponColor: '#38bdf8', headAcc: 'sunglasses',
  },
  gragas: {
    body: 'bruiser', skin: '#f5cba7', hair: '#f97316', hairStyle: 'bald_beard',
    outfitPrimary: '#7e22ce', outfitSecondary: '#1e1b4b', trim: '#f472b6',
    eyeColor: '#38bdf8', weapon: 'bombs', weaponColor: '#e879f9', scale: 1.08,
  },
  illaoi: {
    body: 'bruiser', skin: '#c68642', hair: '#1e293b', hairStyle: 'ponytail',
    outfitPrimary: '#4c1d95', outfitSecondary: '#0e7490', trim: '#facc15',
    eyeColor: '#22d3ee', weapon: 'idol_totem', weaponColor: '#38bdf8', back: 'music_ring',
  },
  jax: {
    body: 'bruiser', skin: '#312e81', hair: '#1e1b4b', hairStyle: 'hood',
    outfitPrimary: '#1d4ed8', outfitSecondary: '#090d16', trim: '#22d3ee',
    eyeColor: '#38bdf8', weapon: 'bo_staff', weaponColor: '#38bdf8', back: 'cape',
  },
  karthus: {
    body: 'floating', skin: '#cbd5e1', hair: '#450a0a', hairStyle: 'crown',
    outfitPrimary: '#450a0a', outfitSecondary: '#18181b', trim: '#ef4444',
    eyeColor: '#22d3ee', weapon: 'magic_staff', weaponColor: '#ef4444', back: 'cape',
  },
  lucian: {
    body: 'athletic', skin: '#8d5524', hair: '#18181b', hairStyle: 'slick_back',
    outfitPrimary: '#78350f', outfitSecondary: '#1e1b4b', trim: '#facc15',
    eyeColor: '#fde047', weapon: 'dual_guns', weaponColor: '#facc15', back: 'cape',
  },
  lulu: {
    body: 'yordle', skin: '#e9d5ff', hair: '#ec4899', hairStyle: 'wizard_hat',
    outfitPrimary: '#db2777', outfitSecondary: '#38bdf8', trim: '#fde047',
    eyeColor: '#fde047', weapon: 'magic_staff', weaponColor: '#f472b6', headAcc: 'yordle_ears',
  },
  lux: {
    body: 'slender', skin: '#fde2cf', hair: '#fde047', hairStyle: 'long_flowing',
    outfitPrimary: '#f8fafc', outfitSecondary: '#7c3aed', trim: '#facc15',
    eyeColor: '#38bdf8', weapon: 'magic_staff', weaponColor: '#fde047', back: 'halo',
  },
  nasus: {
    body: 'jackal', skin: '#451a03', hair: '#facc15', hairStyle: 'crown',
    outfitPrimary: '#7f1d1d', outfitSecondary: '#1e293b', trim: '#facc15',
    eyeColor: '#facc15', weapon: 'spear', weaponColor: '#facc15', back: 'cape',
  },
  qiyana: {
    body: 'slender', skin: '#d49a6a', hair: '#f8fafc', hairStyle: 'ponytail',
    outfitPrimary: '#0f766e', outfitSecondary: '#18181b', trim: '#22d3ee',
    eyeColor: '#22d3ee', weapon: 'ring_blade', weaponColor: '#22d3ee', headAcc: 'crown_gem',
  },
  renata: {
    body: 'slender', skin: '#8d5524', hair: '#e2e8f0', hairStyle: 'slick_back',
    outfitPrimary: '#450a0a', outfitSecondary: '#18181b', trim: '#facc15',
    eyeColor: '#f472b6', weapon: 'long_pistol', weaponColor: '#f472b6', back: 'cape',
  },
  renekton: {
    body: 'croc_beast', skin: '#15803d', hair: '#064e3b', hairStyle: 'beast_head',
    outfitPrimary: '#0891b2', outfitSecondary: '#78350f', trim: '#facc15',
    eyeColor: '#fde047', weapon: 'great_axe', weaponColor: '#38bdf8', scale: 1.08,
  },
  samira: {
    body: 'slender', skin: '#c68642', hair: '#1e1b4b', hairStyle: 'ponytail',
    outfitPrimary: '#991b1b', outfitSecondary: '#18181b', trim: '#facc15',
    eyeColor: '#facc15', weapon: 'gun_blade', weaponColor: '#fbbf24', back: 'scarf',
  },
  seraphine: {
    body: 'floating', skin: '#fde2cf', hair: '#f472b6', hairStyle: 'long_flowing',
    outfitPrimary: '#38bdf8', outfitSecondary: '#a855f7', trim: '#fde047',
    eyeColor: '#38bdf8', weapon: 'mic_stand', weaponColor: '#f472b6', back: 'hover_stage', headAcc: 'star_clip',
  },
  tristana: {
    body: 'yordle', skin: '#c4b5fd', hair: '#f8fafc', hairStyle: 'ponytail',
    outfitPrimary: '#ec4899', outfitSecondary: '#0f172a', trim: '#facc15',
    eyeColor: '#38bdf8', weapon: 'cannon', weaponColor: '#f472b6', headAcc: 'yordle_ears',
  },

  // ================= 3-COST (16) =================
  amumu: {
    body: 'mummy', skin: '#34d399', hair: '#10b981', hairStyle: 'bandages',
    outfitPrimary: '#1e1b4b', outfitSecondary: '#312e81', trim: '#818cf8',
    eyeColor: '#fef08a', weapon: 'none', weaponColor: '#818cf8',
  },
  bard: {
    body: 'floating', skin: '#fde68a', hair: '#facc15', hairStyle: 'crown',
    outfitPrimary: '#92400e', outfitSecondary: '#1e1b4b', trim: '#fde047',
    eyeColor: '#38bdf8', weapon: 'horn_instrument', weaponColor: '#facc15', back: 'halo',
  },
  braum: {
    body: 'bruiser', skin: '#f5cba7', hair: '#78350f', hairStyle: 'bald_beard',
    outfitPrimary: '#1e3a8a', outfitSecondary: '#0f172a', trim: '#38bdf8',
    eyeColor: '#38bdf8', weapon: 'ram_shield', weaponColor: '#38bdf8', scale: 1.08,
  },
  briar: {
    body: 'slender', skin: '#f8fafc', hair: '#fda4af', hairStyle: 'bob',
    outfitPrimary: '#4c1d95', outfitSecondary: '#991b1b', trim: '#e879f9',
    eyeColor: '#f43f5e', weapon: 'claws', weaponColor: '#f43f5e',
  },
  draven: {
    body: 'athletic', skin: '#e5b89b', hair: '#18181b', hairStyle: 'ponytail',
    outfitPrimary: '#4c1d95', outfitSecondary: '#1e1b4b', trim: '#38bdf8',
    eyeColor: '#facc15', weapon: 'dual_axes', weaponColor: '#38bdf8',
  },
  ekko: {
    body: 'athletic', skin: '#8d5524', hair: '#f8fafc', hairStyle: 'mohawk',
    outfitPrimary: '#0f766e', outfitSecondary: '#0f172a', trim: '#22d3ee',
    eyeColor: '#22d3ee', weapon: 'guitar_blade', weaponColor: '#22d3ee', back: 'scarf',
  },
  evelynn: {
    body: 'slender', skin: '#e9d5ff', hair: '#c084fc', hairStyle: 'bob',
    outfitPrimary: '#1e1b4b', outfitSecondary: '#7e22ce', trim: '#f472b6',
    eyeColor: '#f472b6', weapon: 'claws', weaponColor: '#e879f9', back: 'twin_lashers', headAcc: 'sunglasses',
  },
  galio: {
    body: 'colossus', skin: '#f1f5f9', hair: '#facc15', hairStyle: 'crown',
    outfitPrimary: '#e2e8f0', outfitSecondary: '#92400e', trim: '#facc15',
    eyeColor: '#38bdf8', weapon: 'gauntlets', weaponColor: '#facc15', back: 'angel_wings', scale: 1.12,
  },
  ksante: {
    body: 'bruiser', skin: '#78350f', hair: '#18181b', hairStyle: 'slick_back',
    outfitPrimary: '#be123c', outfitSecondary: '#0f172a', trim: '#38bdf8',
    eyeColor: '#38bdf8', weapon: 'tonfas', weaponColor: '#fb7185', scale: 1.06,
  },
  kaisa: {
    body: 'slender', skin: '#fde2cf', hair: '#7e22ce', hairStyle: 'ponytail',
    outfitPrimary: '#2e1065', outfitSecondary: '#f8fafc', trim: '#38bdf8',
    eyeColor: '#c084fc', weapon: 'spirit_orb', weaponColor: '#e879f9', back: 'crystal_wings',
  },
  malzahar: {
    body: 'floating', skin: '#cbd5e1', hair: '#3b0764', hairStyle: 'hood',
    outfitPrimary: '#4c1d95', outfitSecondary: '#0f172a', trim: '#facc15',
    eyeColor: '#e879f9', weapon: 'spirit_orb', weaponColor: '#a855f7', back: 'dark_orbs',
  },
  senna: {
    body: 'slender', skin: '#8d5524', hair: '#18181b', hairStyle: 'long_flowing',
    outfitPrimary: '#0f766e', outfitSecondary: '#0f172a', trim: '#22d3ee',
    eyeColor: '#22d3ee', weapon: 'cannon', weaponColor: '#22d3ee', back: 'scarf',
  },
  swain: {
    body: 'bruiser', skin: '#e2e8f0', hair: '#f8fafc', hairStyle: 'long_flowing',
    outfitPrimary: '#7f1d1d', outfitSecondary: '#18181b', trim: '#f97316',
    eyeColor: '#ef4444', weapon: 'spirit_orb', weaponColor: '#ef4444', back: 'demon_wings',
  },
  syndra: {
    body: 'floating', skin: '#f1e4f3', hair: '#f8fafc', hairStyle: 'long_flowing',
    outfitPrimary: '#0891b2', outfitSecondary: '#4c1d95', trim: '#38bdf8',
    eyeColor: '#c084fc', weapon: 'spirit_orb', weaponColor: '#38bdf8', back: 'dark_orbs', headAcc: 'crown_gem',
  },
  tibbers: {
    body: 'bear_beast', skin: '#7c2d12', hair: '#ea580c', hairStyle: 'beast_head',
    outfitPrimary: '#431407', outfitSecondary: '#0284c7', trim: '#38bdf8',
    eyeColor: '#38bdf8', weapon: 'claws', weaponColor: '#f97316', scale: 1.15,
  },
  viego: {
    body: 'athletic', skin: '#e2e8f0', hair: '#f8fafc', hairStyle: 'crown',
    outfitPrimary: '#18181b', outfitSecondary: '#7f1d1d', trim: '#ef4444',
    eyeColor: '#ef4444', weapon: 'greatsword', weaponColor: '#f43f5e', back: 'cape',
  },

  // ================= 4-COST (22) =================
  ahri: {
    body: 'slender', skin: '#fde2cf', hair: '#f8fafc', hairStyle: 'long_flowing',
    outfitPrimary: '#312e81', outfitSecondary: '#ec4899', trim: '#38bdf8',
    eyeColor: '#38bdf8', weapon: 'spirit_orb', weaponColor: '#38bdf8', back: 'fox_tails_9', headAcc: 'fox_ears',
  },
  alistar: {
    body: 'minotaur', skin: '#6b21a8', hair: '#3b0764', hairStyle: 'beast_head',
    outfitPrimary: '#78350f', outfitSecondary: '#1c1917', trim: '#facc15',
    eyeColor: '#facc15', weapon: 'gauntlets', weaponColor: '#f59e0b', scale: 1.12,
  },
  alune: {
    body: 'floating', skin: '#f1f5f9', hair: '#c7d2fe', hairStyle: 'long_flowing',
    outfitPrimary: '#1e1b4b', outfitSecondary: '#be123c', trim: '#38bdf8',
    eyeColor: '#38bdf8', weapon: 'spirit_orb', weaponColor: '#818cf8', back: 'halo',
  },
  aurora: {
    body: 'slender', skin: '#fde2cf', hair: '#fb923c', hairStyle: 'wizard_hat',
    outfitPrimary: '#4c1d95', outfitSecondary: '#0f172a', trim: '#e879f9',
    eyeColor: '#fde047', weapon: 'magic_staff', weaponColor: '#e879f9', headAcc: 'bunny_ears',
  },
  garen: {
    body: 'bruiser', skin: '#f5cba7', hair: '#451a03', hairStyle: 'slick_back',
    outfitPrimary: '#1d4ed8', outfitSecondary: '#db2777', trim: '#facc15',
    eyeColor: '#38bdf8', weapon: 'greatsword', weaponColor: '#e879f9', back: 'cape', headAcc: 'sunglasses', scale: 1.06,
  },
  graves: {
    body: 'bruiser', skin: '#e5b89b', hair: '#451a03', hairStyle: 'bald_beard',
    outfitPrimary: '#0891b2', outfitSecondary: '#1e293b', trim: '#facc15',
    eyeColor: '#facc15', weapon: 'shotgun', weaponColor: '#38bdf8', headAcc: 'sunglasses',
  },
  jhin: {
    body: 'athletic', skin: '#f8fafc', hair: '#1e293b', hairStyle: 'jhin_mask',
    outfitPrimary: '#f8fafc', outfitSecondary: '#7f1d1d', trim: '#facc15',
    eyeColor: '#ef4444', weapon: 'long_pistol', weaponColor: '#facc15', back: 'cape',
  },
  jinx: {
    body: 'slender', skin: '#fde2cf', hair: '#38bdf8', hairStyle: 'twin_braids',
    outfitPrimary: '#be185d', outfitSecondary: '#1e1b4b', trim: '#facc15',
    eyeColor: '#f472b6', weapon: 'rocket_launcher', weaponColor: '#ec4899',
  },
  kayle: {
    body: 'floating', skin: '#fde2cf', hair: '#fde047', hairStyle: 'knight_helm',
    outfitPrimary: '#7f1d1d', outfitSecondary: '#facc15', trim: '#fef08a',
    eyeColor: '#fde047', weapon: 'dual_katanas', weaponColor: '#f97316', back: 'angel_wings',
  },
  leona: {
    body: 'bruiser', skin: '#f5cba7', hair: '#c2410c', hairStyle: 'crown',
    outfitPrimary: '#7e22ce', outfitSecondary: '#facc15', trim: '#f472b6',
    eyeColor: '#facc15', weapon: 'sun_shield_sword', weaponColor: '#facc15', back: 'cape',
  },
  locke: {
    body: 'athletic', skin: '#f1e4f3', hair: '#dc2626', hairStyle: 'spiky',
    outfitPrimary: '#18181b', outfitSecondary: '#991b1b', trim: '#a855f7',
    eyeColor: '#c084fc', weapon: 'guitar_blade', weaponColor: '#ef4444', back: 'rock_aura',
  },
  mel: {
    body: 'floating', skin: '#78350f', hair: '#18181b', hairStyle: 'crown',
    outfitPrimary: '#f8fafc', outfitSecondary: '#b45309', trim: '#facc15',
    eyeColor: '#facc15', weapon: 'spirit_orb', weaponColor: '#facc15', back: 'halo',
  },
  shyvana: {
    body: 'athletic', skin: '#c084fc', hair: '#7f1d1d', hairStyle: 'horned_helm',
    outfitPrimary: '#7c3aed', outfitSecondary: '#991b1b', trim: '#f97316',
    eyeColor: '#fde047', weapon: 'dragon_fists', weaponColor: '#f97316', back: 'demon_wings',
  },
  thresh: {
    body: 'bruiser', skin: '#14b8a6', hair: '#2dd4bf', hairStyle: 'flaming_skull',
    outfitPrimary: '#0f172a', outfitSecondary: '#7f1d1d', trim: '#2dd4bf',
    eyeColor: '#2dd4bf', weapon: 'lantern_hook', weaponColor: '#2dd4bf', back: 'cape',
  },
  vayne: {
    body: 'slender', skin: '#fde2cf', hair: '#18181b', hairStyle: 'ponytail',
    outfitPrimary: '#1f2937', outfitSecondary: '#991b1b', trim: '#f97316',
    eyeColor: '#ef4444', weapon: 'crossbow', weaponColor: '#f97316', back: 'cape', headAcc: 'sunglasses',
  },
  wukong: {
    body: 'monkey_king', skin: '#b45309', hair: '#78350f', hairStyle: 'crown',
    outfitPrimary: '#047857', outfitSecondary: '#facc15', trim: '#fde047',
    eyeColor: '#fde047', weapon: 'bo_staff', weaponColor: '#facc15', back: 'dragon_tail',
  },
  xayah: {
    body: 'slender', skin: '#fde2cf', hair: '#be123c', hairStyle: 'long_flowing',
    outfitPrimary: '#047857', outfitSecondary: '#1e1b4b', trim: '#facc15',
    eyeColor: '#facc15', weapon: 'feathers', weaponColor: '#10b981', back: 'feather_cloak', headAcc: 'fox_ears',
  },
  yasuo: {
    body: 'athletic', skin: '#e5b89b', hair: '#18181b', hairStyle: 'ponytail',
    outfitPrimary: '#0f766e', outfitSecondary: '#18181b', trim: '#22d3ee',
    eyeColor: '#38bdf8', weapon: 'katana', weaponColor: '#38bdf8', back: 'scarf',
  },
  yone: {
    body: 'athletic', skin: '#f1e4f3', hair: '#f8fafc', hairStyle: 'long_flowing',
    outfitPrimary: '#be123c', outfitSecondary: '#0f172a', trim: '#38bdf8',
    eyeColor: '#f43f5e', weapon: 'dual_katanas', weaponColor: '#fb7185', back: 'scarf',
  },
  yorick: {
    body: 'bruiser', skin: '#94a3b8', hair: '#1e293b', hairStyle: 'hood',
    outfitPrimary: '#450a0a', outfitSecondary: '#18181b', trim: '#f97316',
    eyeColor: '#38bdf8', weapon: 'heavy_mace', weaponColor: '#f97316', back: 'cape',
  },
  yuumi: {
    body: 'cat_book', skin: '#60a5fa', hair: '#fef08a', hairStyle: 'beast_head',
    outfitPrimary: '#3b82f6', outfitSecondary: '#facc15', trim: '#fde047',
    eyeColor: '#fde047', weapon: 'none', weaponColor: '#facc15', headAcc: 'cat_ears',
  },
  zac: {
    body: 'slime_blob', skin: '#22c55e', hair: '#4ade80', hairStyle: 'beast_head',
    outfitPrimary: '#16a34a', outfitSecondary: '#06b6d4', trim: '#86efac',
    eyeColor: '#fef08a', weapon: 'none', weaponColor: '#4ade80', scale: 1.08,
  },

  // ================= 5-COST (19) =================
  akali_kda: {
    body: 'slender', skin: '#fde2cf', hair: '#c084fc', hairStyle: 'akali_mask',
    outfitPrimary: '#2e1065', outfitSecondary: '#ec4899', trim: '#38bdf8',
    eyeColor: '#38bdf8', weapon: 'dual_daggers', weaponColor: '#e879f9', back: 'scarf',
  },
  akali_td: {
    body: 'slender', skin: '#fde2cf', hair: '#f8fafc', hairStyle: 'akali_mask',
    outfitPrimary: '#0f766e', outfitSecondary: '#18181b', trim: '#facc15',
    eyeColor: '#22d3ee', weapon: 'dual_daggers', weaponColor: '#22d3ee', back: 'scarf',
  },
  aphelios: {
    body: 'athletic', skin: '#f1f5f9', hair: '#1e1b4b', hairStyle: 'spiky',
    outfitPrimary: '#0f172a', outfitSecondary: '#e11d48', trim: '#38bdf8',
    eyeColor: '#38bdf8', weapon: 'rifle', weaponColor: '#38bdf8', back: 'scarf',
  },
  dr_mundo: {
    body: 'bruiser', skin: '#7e22ce', hair: '#18181b', hairStyle: 'slick_back',
    outfitPrimary: '#1e293b', outfitSecondary: '#f8fafc', trim: '#22c55e',
    eyeColor: '#fde047', weapon: 'syringe_cleaver', weaponColor: '#22c55e', scale: 1.12,
  },
  gwen: {
    body: 'slender', skin: '#fde2cf', hair: '#38bdf8', hairStyle: 'twin_drills',
    outfitPrimary: '#1e1b4b', outfitSecondary: '#f8fafc', trim: '#38bdf8',
    eyeColor: '#67e8f9', weapon: 'giant_scissors', weaponColor: '#67e8f9', headAcc: 'crown_gem',
  },
  janna: {
    body: 'floating', skin: '#fde2cf', hair: '#e0f2fe', hairStyle: 'long_flowing',
    outfitPrimary: '#f8fafc', outfitSecondary: '#10b981', trim: '#67e8f9',
    eyeColor: '#38bdf8', weapon: 'magic_staff', weaponColor: '#67e8f9', back: 'scarf',
  },
  leesin: {
    body: 'athletic', skin: '#e5b89b', hair: '#18181b', hairStyle: 'blindfold',
    outfitPrimary: '#047857', outfitSecondary: '#7f1d1d', trim: '#facc15',
    eyeColor: '#ef4444', weapon: 'dragon_fists', weaponColor: '#facc15', back: 'rock_aura',
  },
  miss_fortune: {
    body: 'slender', skin: '#fde2cf', hair: '#ef4444', hairStyle: 'long_flowing',
    outfitPrimary: '#db2777', outfitSecondary: '#3b0764', trim: '#38bdf8',
    eyeColor: '#4ade80', weapon: 'dual_guns', weaponColor: '#f472b6', headAcc: 'star_clip',
  },
  mordekaiser: {
    body: 'bruiser', skin: '#334155', hair: '#ef4444', hairStyle: 'horned_helm',
    outfitPrimary: '#18181b', outfitSecondary: '#7f1d1d', trim: '#f97316',
    eyeColor: '#ef4444', weapon: 'heavy_mace', weaponColor: '#ef4444', back: 'cape', scale: 1.14,
  },
  nidalee: {
    body: 'slender', skin: '#c68642', hair: '#451a03', hairStyle: 'long_flowing',
    outfitPrimary: '#ea580c', outfitSecondary: '#15803d', trim: '#facc15',
    eyeColor: '#facc15', weapon: 'spear', weaponColor: '#f97316', back: 'fur_collar',
  },
  nunu: {
    body: 'yeti_rider', skin: '#e0f2fe', hair: '#38bdf8', hairStyle: 'beast_head',
    outfitPrimary: '#0284c7', outfitSecondary: '#facc15', trim: '#f472b6',
    eyeColor: '#38bdf8', weapon: 'none', weaponColor: '#38bdf8', scale: 1.14,
  },
  pyke: {
    body: 'athletic', skin: '#475569', hair: '#0f172a', hairStyle: 'akali_mask',
    outfitPrimary: '#18181b', outfitSecondary: '#991b1b', trim: '#f97316',
    eyeColor: '#f97316', weapon: 'dual_daggers', weaponColor: '#f97316', back: 'scarf',
  },
  rell: {
    body: 'bruiser', skin: '#8d5524', hair: '#e2e8f0', hairStyle: 'spiky',
    outfitPrimary: '#312e81', outfitSecondary: '#f472b6', trim: '#facc15',
    eyeColor: '#facc15', weapon: 'lance_shield', weaponColor: '#818cf8',
  },
  taliyah: {
    body: 'slender', skin: '#c68642', hair: '#451a03', hairStyle: 'long_flowing',
    outfitPrimary: '#0891b2', outfitSecondary: '#f59e0b', trim: '#67e8f9',
    eyeColor: '#38bdf8', weapon: 'spirit_orb', weaponColor: '#38bdf8', back: 'scarf',
  },
  teemo: {
    body: 'yordle', skin: '#fde68a', hair: '#b45309', hairStyle: 'scout_hat',
    outfitPrimary: '#db2777', outfitSecondary: '#06b6d4', trim: '#fde047',
    eyeColor: '#0f172a', weapon: 'blowgun', weaponColor: '#facc15', headAcc: 'yordle_ears',
  },
  twisted_fate: {
    body: 'athletic', skin: '#f5cba7', hair: '#18181b', hairStyle: 'fedora',
    outfitPrimary: '#7f1d1d', outfitSecondary: '#18181b', trim: '#facc15',
    eyeColor: '#facc15', weapon: 'cards', weaponColor: '#facc15', back: 'cape',
  },
  vi: {
    body: 'athletic', skin: '#fde2cf', hair: '#ec4899', hairStyle: 'spiky',
    outfitPrimary: '#1d4ed8', outfitSecondary: '#1e1b4b', trim: '#22d3ee',
    eyeColor: '#38bdf8', weapon: 'gauntlets', weaponColor: '#38bdf8',
  },
  vladimir: {
    body: 'floating', skin: '#f8fafc', hair: '#f8fafc', hairStyle: 'long_flowing',
    outfitPrimary: '#7f1d1d', outfitSecondary: '#18181b', trim: '#facc15',
    eyeColor: '#ef4444', weapon: 'spirit_orb', weaponColor: '#ef4444', back: 'cape',
  },
  zeri: {
    body: 'slender', skin: '#d49a6a', hair: '#4ade80', hairStyle: 'ponytail',
    outfitPrimary: '#3b0764', outfitSecondary: '#18181b', trim: '#f43f5e',
    eyeColor: '#fde047', weapon: 'rifle', weaponColor: '#4ade80',
  },

  // ================= 7-COST LEGENDARY BOSSES (4) =================
  baron_nashor: {
    body: 'void_boss', skin: '#6b21a8', hair: '#3b0764', hairStyle: 'beast_head',
    outfitPrimary: '#4c1d95', outfitSecondary: '#1e1b4b', trim: '#22d3ee',
    eyeColor: '#4ade80', weapon: 'void_jaws', weaponColor: '#e879f9', scale: 1.32,
  },
  rakan: {
    body: 'athletic', skin: '#fde2cf', hair: '#fef08a', hairStyle: 'spiky',
    outfitPrimary: '#db2777', outfitSecondary: '#f8fafc', trim: '#facc15',
    eyeColor: '#38bdf8', weapon: 'feathers', weaponColor: '#facc15', back: 'feather_cloak', headAcc: 'fox_ears', scale: 1.08,
  },
  smeech: {
    body: 'chem_spider', skin: '#a3e635', hair: '#3f6212', hairStyle: 'fedora',
    outfitPrimary: '#065f46', outfitSecondary: '#78350f', trim: '#facc15',
    eyeColor: '#fde047', weapon: 'saxophone', weaponColor: '#facc15', back: 'spider_legs', scale: 1.08,
  },
  sona: {
    body: 'floating', skin: '#fde2cf', hair: '#38bdf8', hairStyle: 'twin_braids',
    outfitPrimary: '#1e1b4b', outfitSecondary: '#0284c7', trim: '#e879f9',
    eyeColor: '#67e8f9', weapon: 'etwahl', weaponColor: '#38bdf8', back: 'etwahl_deck', headAcc: 'headphones', scale: 1.12,
  },

  // ================= SUMMONED SET 19 ENTITIES =================
  rock_idol: {
    body: 'minotaur', skin: '#7c2d12', hair: '#f97316', hairStyle: 'horned_helm',
    outfitPrimary: '#450a0a', outfitSecondary: '#18181b', trim: '#facc15',
    eyeColor: '#fde047', weapon: 'guitar_blade', weaponColor: '#f97316', back: 'rock_aura', scale: 1.25,
  },
  pentakill_ghoul: {
    body: 'athletic', skin: '#64748b', hair: '#ef4444', hairStyle: 'flaming_skull',
    outfitPrimary: '#450a0a', outfitSecondary: '#0f172a', trim: '#ef4444',
    eyeColor: '#ef4444', weapon: 'claws', weaponColor: '#ef4444', scale: 0.85,
  },
  rakan_clone: {
    body: 'athletic', skin: '#fde2cf', hair: '#fef08a', hairStyle: 'spiky',
    outfitPrimary: '#ec4899', outfitSecondary: '#312e81', trim: '#38bdf8',
    eyeColor: '#38bdf8', weapon: 'feathers', weaponColor: '#f472b6', back: 'feather_cloak', headAcc: 'fox_ears', scale: 1.0,
  },
};
