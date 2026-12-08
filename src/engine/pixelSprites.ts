// Crisp 16x16 Pixel Art Sprite Generator & Animator for all 16 Champions, 4 PvE Monsters & Tactician

import { ITEMS } from '../data/items';
import { ItemId, TacticianId } from '../types/game';

interface SpritePalette {
  skin: string;
  hair: string;
  primary: string;
  secondary: string;
  weapon: string;
  accent: string;
  archetype: 'knight' | 'archer' | 'mage' | 'assassin' | 'dragon' | 'juggernaut' | 'monster_minion' | 'monster_krug' | 'monster_wolf' | 'monster_raptor';
}

const SPRITE_PALETTES: Record<string, SpritePalette> = {
  // === 40 PURE SET 19 CHAMPIONS ===
  kayn: { skin: '#e2c4b8', hair: '#18181b', primary: '#312e81', secondary: '#b91c1c', weapon: '#ef4444', accent: '#fb7185', archetype: 'assassin' },
  sett: { skin: '#f3caa6', hair: '#dc2626', primary: '#f8fafc', secondary: '#991b1b', weapon: '#facc15', accent: '#fb7185', archetype: 'juggernaut' },
  olaf: { skin: '#f0c5a0', hair: '#ea580c', primary: '#7f1d1d', secondary: '#475569', weapon: '#fb923c', accent: '#facc15', archetype: 'juggernaut' },
  gnar: { skin: '#ea580c', hair: '#fdba74', primary: '#18181b', secondary: '#b91c1c', weapon: '#fef3c7', accent: '#f97316', archetype: 'juggernaut' },
  katarina: { skin: '#f5d0b8', hair: '#dc2626', primary: '#18181b', secondary: '#991b1b', weapon: '#e2e8f0', accent: '#fb7185', archetype: 'assassin' },
  neeko: { skin: '#fde8d7', hair: '#c084fc', primary: '#7e22ce', secondary: '#06b6d4', weapon: '#f472b6', accent: '#38bdf8', archetype: 'mage' },
  lillia: { skin: '#fde8ef', hair: '#f472b6', primary: '#7e22ce', secondary: '#38bdf8', weapon: '#fde047', accent: '#e879f9', archetype: 'mage' },
  ziggs: { skin: '#d97706', hair: '#facc15', primary: '#ec4899', secondary: '#4c1d95', weapon: '#fde047', accent: '#f472b6', archetype: 'mage' },
  kobuko: { skin: '#f59e0b', hair: '#fde68a', primary: '#ec4899', secondary: '#b45309', weapon: '#facc15', accent: '#fb7185', archetype: 'juggernaut' },
  taric: { skin: '#f2c9a8', hair: '#78350f', primary: '#0d9488', secondary: '#38bdf8', weapon: '#67e8f9', accent: '#fde047', archetype: 'knight' },
  zoe: { skin: '#fde4dc', hair: '#f472b6', primary: '#06b6d4', secondary: '#facc15', weapon: '#fde047', accent: '#e879f9', archetype: 'mage' },

  annie: { skin: '#fde2cf', hair: '#9f1239', primary: '#ec4899', secondary: '#701a75', weapon: '#fb923c', accent: '#fde047', archetype: 'mage' },
  ashe: { skin: '#fde8d7', hair: '#f1f5f9', primary: '#0284c7', secondary: '#1e3a8a', weapon: '#7dd3fc', accent: '#bae6fd', archetype: 'archer' },
  ezreal: { skin: '#fde4d0', hair: '#facc15', primary: '#1e3a8a', secondary: '#be185d', weapon: '#38bdf8', accent: '#67e8f9', archetype: 'archer' },
  jax: { skin: '#312e81', hair: '#4338ca', primary: '#1e1b4b', secondary: '#0284c7', weapon: '#38bdf8', accent: '#67e8f9', archetype: 'knight' },
  lux: { skin: '#fde6d5', hair: '#fde047', primary: '#f8fafc', secondary: '#eab308', weapon: '#fef08a', accent: '#38bdf8', archetype: 'mage' },
  karthus: { skin: '#cbd5e1', hair: '#450a0a', primary: '#18181b', secondary: '#b91c1c', weapon: '#ef4444', accent: '#facc15', archetype: 'mage' },
  lulu: { skin: '#f5d0fe', hair: '#a855f7', primary: '#ec4899', secondary: '#6d28d9', weapon: '#fde047', accent: '#f472b6', archetype: 'mage' },
  lucian: { skin: '#8d5524', hair: '#18181b', primary: '#b45309', secondary: '#1e293b', weapon: '#fef08a', accent: '#facc15', archetype: 'archer' },
  samira: { skin: '#d9a074', hair: '#27272a', primary: '#991b1b', secondary: '#ca8a04', weapon: '#e2e8f0', accent: '#fbbf24', archetype: 'archer' },

  swain: { skin: '#e2cfc4', hair: '#e2e8f0', primary: '#450a0a', secondary: '#991b1b', weapon: '#ef4444', accent: '#fca5a5', archetype: 'mage' },
  viego: { skin: '#cbd5e1', hair: '#e2e8f0', primary: '#18181b', secondary: '#0f766e', weapon: '#2dd4bf', accent: '#ef4444', archetype: 'assassin' },
  ksante: { skin: '#7c4728', hair: '#18181b', primary: '#f8fafc', secondary: '#ca8a04', weapon: '#38bdf8', accent: '#fb7185', archetype: 'juggernaut' },
  kaisa: { skin: '#f3d0ba', hair: '#3b0764', primary: '#6b21a8', secondary: '#eab308', weapon: '#38bdf8', accent: '#e879f9', archetype: 'archer' },
  ekko: { skin: '#8d5524', hair: '#f8fafc', primary: '#0f766e', secondary: '#facc15', weapon: '#22d3ee', accent: '#4ade80', archetype: 'knight' },
  bard: { skin: '#fef08a', hair: '#f59e0b', primary: '#78350f', secondary: '#facc15', weapon: '#fde047', accent: '#38bdf8', archetype: 'mage' },

  garen: { skin: '#f5cba7', hair: '#5c3a21', primary: '#2563eb', secondary: '#facc15', weapon: '#cbd5e1', accent: '#93c5fd', archetype: 'knight' },
  vayne: { skin: '#f3d2c1', hair: '#1e1b4b', primary: '#312e81', secondary: '#991b1b', weapon: '#e2e8f0', accent: '#ef4444', archetype: 'archer' },
  jinx: { skin: '#fde4d8', hair: '#38bdf8', primary: '#be185d', secondary: '#1e1b4b', weapon: '#f472b6', accent: '#facc15', archetype: 'archer' },
  yasuo: { skin: '#e9c4a6', hair: '#1e293b', primary: '#0e7490', secondary: '#334155', weapon: '#bae6fd', accent: '#22d3ee', archetype: 'knight' },
  ahri: { skin: '#fde8e8', hair: '#e9d5ff', primary: '#9333ea', secondary: '#ec4899', weapon: '#38bdf8', accent: '#f472b6', archetype: 'mage' },
  leona: { skin: '#f5cfa8', hair: '#c2410c', primary: '#f59e0b', secondary: '#92400e', weapon: '#fef08a', accent: '#fbbf24', archetype: 'knight' },
  xayah: { skin: '#f5d2be', hair: '#065f46', primary: '#047857', secondary: '#ca8a04', weapon: '#34d399', accent: '#fde047', archetype: 'archer' },
  yone: { skin: '#e8d5cc', hair: '#18181b', primary: '#312e81', secondary: '#dc2626', weapon: '#38bdf8', accent: '#fb7185', archetype: 'assassin' },
  jhin: { skin: '#f8fafc', hair: '#7f1d1d', primary: '#991b1b', secondary: '#facc15', weapon: '#fde047', accent: '#f8fafc', archetype: 'archer' },

  akali: { skin: '#efd0b8', hair: '#18181b', primary: '#047857', secondary: '#064e3b', weapon: '#6ee7b7', accent: '#34d399', archetype: 'assassin' },
  mordekaiser: { skin: '#0f172a', hair: '#0f172a', primary: '#1e293b', secondary: '#0f766e', weapon: '#2dd4bf', accent: '#5eead4', archetype: 'juggernaut' },
  aphelios: { skin: '#e2e8f0', hair: '#1e1b4b', primary: '#1e293b', secondary: '#be185d', weapon: '#38bdf8', accent: '#67e8f9', archetype: 'archer' },
  leesin: { skin: '#e8bc96', hair: '#18181b', primary: '#065f46', secondary: '#dc2626', weapon: '#facc15', accent: '#34d399', archetype: 'juggernaut' },
  sona: { skin: '#fde8df', hair: '#38bdf8', primary: '#7c3aed', secondary: '#facc15', weapon: '#f472b6', accent: '#67e8f9', archetype: 'mage' },

  pve_minion: { skin: '#475569', hair: '#64748b', primary: '#334155', secondary: '#94a3b8', weapon: '#cbd5e1', accent: '#facc15', archetype: 'monster_minion' },
  pve_krug: { skin: '#78350f', hair: '#b45309', primary: '#92400e', secondary: '#d97706', weapon: '#fbbf24', accent: '#fef08a', archetype: 'monster_krug' },
  pve_wolf: { skin: '#4c1d95', hair: '#7c3aed', primary: '#2e1065', secondary: '#6d28d9', weapon: '#c4b5fd', accent: '#f43f5e', archetype: 'monster_wolf' },
  pve_raptor: { skin: '#9a3412', hair: '#ea580c', primary: '#c2410c', secondary: '#f97316', weapon: '#fde047', accent: '#ef4444', archetype: 'monster_raptor' },
};

// 16x16 pixel templates using symbolic characters:
// . = transparent, O = dark outline, H = hair, S = skin, P = primary, Q = secondary, W = weapon, A = accent, E = eye
const TEMPLATES: Record<SpritePalette['archetype'], string[]> = {
  knight: [
    '.....OOOOOO.....',
    '....OHHHHHHO....',
    '...OHHSSSSHH....',
    '...OOSESSSSO..OO',
    '....OSSSSSO..OWO',
    '...OQQPPPPQO.OWO',
    '..OQQPPPPPPQOWO.',
    '..OPPPPPPPPOOWO.',
    '..OPPPAPPPPOOO..',
    '...OPPPPPPO.....',
    '...OQQQQQQO.....',
    '...OPPOO.PO.....',
    '...OPO..OPO.....',
    '...OQO..OQO.....',
    '..OOOO..OOOO....',
    '................',
  ],
  juggernaut: [
    '...O.OOOOOO.O...',
    '..OHOHHHHHHOHO..',
    '..OOOHSSSSHOOO..',
    '...OOSESSSSO.OOO',
    '..OOQSSSSSQOOWWO',
    '.OQQQPPPPQQQOWWO',
    '.OQPPPPPPPPQOWO.',
    '.OPPPAPPPPPPOOO.',
    '.OPPPPPPPPPPO...',
    '..OQPPPPPPQO....',
    '..OQQQQQQQQO....',
    '..OPPP..PPPO....',
    '..OPPO..OPPO....',
    '..OQQO..OQQO....',
    '.OOOOO..OOOOO...',
    '................',
  ],
  archer: [
    '.....OOOOOO.....',
    '....OHHHHHHO....',
    '...OHHSSSSHO....',
    '...OOSESSSSO....',
    '....OSSSSSO..OO.',
    '...OPPPPPPO.OWO.',
    '..OPPQPPQPPO..WO',
    '..OPPPPPPPPO.AWO',
    '...OPPPPPPO..WO.',
    '...OQQQQQQO.OWO.',
    '...OPPOO.PO..OO.',
    '...OPO..OPO.....',
    '...OQO..OQO.....',
    '..OOOO..OOOO....',
    '................',
    '................',
  ],
  mage: [
    '.....OOOOOO.....',
    '....OHHHHHHO....',
    '...OHHSSSSHO.OA.',
    '...OOSESSSSOOAAO',
    '....OSSSSSO..OA.',
    '...OPPPPPPO..OW.',
    '..OQQPPPPQQO.OW.',
    '..OPPPAPPPPO.OW.',
    '..OPPPPPPPPO.OW.',
    '..OPPPPPPPPO.OW.',
    '..OQQPPPPQQO....',
    '..OPPPPPPPPO....',
    '...OQO..OQO.....',
    '..OOOO..OOOO....',
    '................',
    '................',
  ],
  assassin: [
    '.....OOOOOO.....',
    '....OHHHHHHO....',
    '...OHPPPPPHO....',
    '...OOPSESPOO....',
    '....OPPPPPO.....',
    '.OO.OQQPQQO..OO.',
    'OWWOPPPPPPPOOWWO',
    '.OOOPPPAPPPOOOO.',
    '...OPPPPPPO.....',
    '...OQQQQQQO.....',
    '..OPOO..OOPO....',
    '..OPO....OPO....',
    '..OQO....OQO....',
    '.OOOO....OOOO...',
    '................',
    '................',
  ],
  dragon: [
    '...O..OOOO..O...',
    '..OAOHHHHHHOAO..',
    '...OOPPPPPPOO...',
    '..OPPAEPPAEPPO..',
    '..OPPPPPPPPPPO..',
    '.OQQPPAAAAPPQQO.',
    'OQQPPPPPPPPPPQQO',
    'OQP.OPPPPPPO.PQO',
    '.OO..OPPPPO..OO.',
    '....OPPAAPPO....',
    '...OQQPPPPQQO...',
    '..OA.OPPPPO.AO..',
    '.....OOPPOO.....',
    '......OOOO......',
    '................',
    '................',
  ],
  monster_minion: [
    '................',
    '.....OOOOOO.....',
    '....OPPPPPPO....',
    '...OPQAEEAQPO...',
    '...OPPPPPPPPO...',
    '..OQQPPPPPPQOO..',
    '..OPPPPPPPPOOWO.',
    '..OPPPPPPPPOOWO.',
    '...OPPPPPPO..OO.',
    '...OQQQQQQO.....',
    '...OPO..OPO.....',
    '..OOOO..OOOO....',
    '................',
    '................',
    '................',
    '................',
  ],
  monster_krug: [
    '....OOOOOOOO....',
    '..OOPPPPPPPPOO..',
    '.OPPPQQPPQQPPPO.',
    '.OPPAEPPPAEPPPO.',
    'OPPPPPPPPPPPPPPO',
    'OPPQPPPPPPPPQPPO',
    'OPPPPPPPPPPPPPPO',
    '.OPPPPPPPPPPPPO.',
    '.OQQPPPPPPPPQQO.',
    '..OPPP....PPPO..',
    '..OQQO....OQQO..',
    '.OOOOO....OOOOO.',
    '................',
    '................',
    '................',
    '................',
  ],
  monster_wolf: [
    '................',
    '..OO........OO..',
    '.OPPO..OO..OPPO.',
    '.OPPPOPPPPOPPPO.',
    '..OPPAEPPAEPPO..',
    '..OPPPPPPPPPPO..',
    '.OQQPPWWWWPPQQO.',
    '.OPPPPPPPPPPPPO.',
    '..OPPPPPPPPPPO..',
    '..OPO..OO..OPO..',
    '..OQO......OQO..',
    '.OOOO......OOOO.',
    '................',
    '................',
    '................',
    '................',
  ],
  monster_raptor: [
    '.....OOOOOO.....',
    '....OHHHHHHO....',
    '...OPPAEPPAEO...',
    '...OPPPWWPPPO...',
    '..OQQPPWWPPQQO..',
    '.OQQPPPPPPPPQQO.',
    '.OQPPPPPPPPPPQO.',
    '..OOPPPPPPPPOO..',
    '....OPPPPPPO....',
    '....OPO..OPO....',
    '...OAO....OAO...',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
};

const spriteCache = new Map<string, HTMLCanvasElement>();

function getOrCreateSprite(champId: string, flashWhite = false): HTMLCanvasElement {
  const key = `${champId}_${flashWhite ? 'w' : 'n'}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const pal = SPRITE_PALETTES[champId] || SPRITE_PALETTES.garen;
  const grid = TEMPLATES[pal.archetype];

  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d')!;

  const colorMap: Record<string, string> = {
    O: '#0b0f19',
    H: pal.hair,
    S: pal.skin,
    P: pal.primary,
    Q: pal.secondary,
    W: pal.weapon,
    A: pal.accent,
    E: pal.archetype === 'juggernaut' && champId === 'mordekaiser' ? '#5eead4' : '#ffffff',
  };

  for (let y = 0; y < 16; y++) {
    const row = grid[y] || '';
    for (let x = 0; x < 16; x++) {
      const ch = row[x];
      if (!ch || ch === '.') continue;
      ctx.fillStyle = flashWhite ? '#ffffff' : colorMap[ch] || '#ffffff';
      ctx.fillRect(x, y, 1, 1);
    }
  }

  spriteCache.set(key, c);
  return c;
}

export interface DrawUnitParams {
  ctx: CanvasRenderingContext2D;
  champId: string;
  x: number;
  y: number;
  stars: 1 | 2 | 3;
  team: 'player' | 'enemy';
  hp: number;
  maxHp: number;
  shield: number;
  mana: number;
  maxMana: number;
  items: ItemId[];
  facing: number;
  time: number;
  attackAnim: number;
  castAnim: number;
  hitFlash: number;
  stunned: boolean;
  isSelected?: boolean;
  scale?: number;
  isMonster?: boolean;
}

export function drawPixelUnit(p: DrawUnitParams) {
  const {
    ctx,
    champId,
    x,
    y,
    stars,
    team,
    hp,
    maxHp,
    shield,
    mana,
    maxMana,
    items,
    facing,
    time,
    attackAnim,
    castAnim,
    hitFlash,
    stunned,
    isSelected,
    scale = 1,
    isMonster,
  } = p;

  const starScale = (stars === 1 ? 1 : stars === 2 ? 1.12 : 1.26) * scale;
  const spriteSize = Math.round(42 * starScale);

  // Idle bounce + attack lunge + cast levitate
  const phaseOffset = (champId.charCodeAt(0) % 7) * 0.7;
  const idleBob = Math.sin(time * 5.2 + phaseOffset) * 2.2;
  const attackLungeX = attackAnim > 0 ? Math.sin(attackAnim * Math.PI * 4) * 7 * facing : 0;
  const castLiftY = castAnim > 0 ? -Math.sin(castAnim * Math.PI * 2.4) * 7 : 0;

  ctx.save();

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(x, y + 14 * scale, 16 * starScale, 6 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Star aura ring under unit
  if (stars >= 2 || isSelected) {
    ctx.strokeStyle = isSelected
      ? '#fde047'
      : stars === 3
      ? '#fbbf24'
      : '#cbd5e1';
    ctx.lineWidth = stars === 3 ? 2.5 : 1.8;
    ctx.beginPath();
    ctx.ellipse(x, y + 14 * scale, 18 * starScale, 7.5 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Cast glow aura
  if (castAnim > 0) {
    const pal = SPRITE_PALETTES[champId] || SPRITE_PALETTES.garen;
    ctx.fillStyle = pal.accent + '55';
    ctx.beginPath();
    ctx.arc(x, y - 4, 24 * starScale, 0, Math.PI * 2);
    ctx.fill();
  }

  // Draw crisp 16x16 pixel art sprite
  const sprite = getOrCreateSprite(champId, hitFlash > 0);
  ctx.save();
  ctx.translate(x + attackLungeX, y + idleBob + castLiftY - 4);
  ctx.scale(facing, 1);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite, -spriteSize / 2, -spriteSize / 2, spriteSize, spriteSize);
  ctx.restore();

  // Stun indicator
  if (stunned) {
    ctx.fillStyle = '#fde047';
    for (let i = 0; i < 3; i++) {
      const a = time * 6 + (i * Math.PI * 2) / 3;
      ctx.fillRect(x + Math.cos(a) * 14 - 2, y - 24 * starScale + Math.sin(a) * 4, 4, 4);
    }
  }

  // === HP & MANA BARS ===
  const barW = Math.round(42 * Math.min(1.15, starScale));
  const barX = Math.round(x - barW / 2);
  const barY = Math.round(y - 26 * starScale - 8);

  // Star badge left of HP bar
  if (!isMonster) {
    const starColor = stars === 3 ? '#fbbf24' : stars === 2 ? '#e2e8f0' : '#d97706';
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(barX - 13, barY - 1, 12, 11);
    ctx.strokeStyle = starColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(barX - 13, barY - 1, 12, 11);
    ctx.fillStyle = starColor;
    ctx.font = 'bold 8px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${stars}`, barX - 7, barY + 5);
  }

  // HP Bar background
  ctx.fillStyle = '#090d16';
  ctx.fillRect(barX - 1, barY - 1, barW + 2, 11);

  const totalPool = Math.max(maxHp, hp + shield);
  const hpW = Math.max(0, Math.round((hp / totalPool) * barW));
  const shieldW = Math.max(0, Math.round((shield / totalPool) * barW));

  ctx.fillStyle = team === 'player' ? '#22c55e' : '#ef4444';
  ctx.fillRect(barX, barY, hpW, 6);

  if (shieldW > 0) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(barX + hpW, barY, Math.min(barW - hpW, shieldW), 6);
  }

  // HP segments every 250 HP
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  const ticks = Math.floor(maxHp / 250);
  for (let i = 1; i <= Math.min(8, ticks); i++) {
    const tx = barX + Math.round(((i * 250) / totalPool) * barW);
    if (tx < barX + barW) ctx.fillRect(tx, barY, 1, 6);
  }

  // Mana Bar
  const manaPct = maxMana > 0 ? Math.min(1, mana / maxMana) : 0;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(barX, barY + 7, barW, 3);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(barX, barY + 7, Math.round(manaPct * barW), 3);

  // Equipped Item mini squares above HP bar
  if (items.length > 0) {
    const itemSize = 11;
    const totalW = items.length * (itemSize + 2) - 2;
    const startX = x - totalW / 2;
    items.forEach((itemId, idx) => {
      const def = ITEMS[itemId];
      const ix = Math.round(startX + idx * (itemSize + 2));
      const iy = barY - itemSize - 3;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(ix, iy, itemSize, itemSize);
      ctx.strokeStyle = def ? def.color : '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(ix + 0.5, iy + 0.5, itemSize - 1, itemSize - 1);
      ctx.fillStyle = def ? def.color : '#cbd5e1';
      ctx.fillRect(ix + 3, iy + 3, itemSize - 6, itemSize - 6);
    });
  }

  ctx.restore();
}

// Draw selectable 16-bit Pixel Tactician (Pengu / Choncc / Ao Shin / Chibi Ahri)
export function drawPixelTactician(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  tacticianId: TacticianId = 'pengu',
  label?: string,
  hp?: number,
  isCelebrating = false
) {
  const bob = isCelebrating
    ? -Math.abs(Math.sin(time * 10)) * 12
    : Math.sin(time * 4.5) * 3;
  ctx.save();
  ctx.translate(x, y + bob);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 18 - bob, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Glow ring under tactician
  ctx.strokeStyle =
    tacticianId === 'choncc'
      ? '#f472b6'
      : tacticianId === 'aoshin'
      ? '#38bdf8'
      : tacticianId === 'chibi_ahri'
      ? '#c084fc'
      : '#facc15';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(0, 18 - bob, 18, 7, 0, 0, Math.PI * 2);
  ctx.stroke();

  const s = 3;
  const px = (gx: number, gy: number, color: string, w = 1, h = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect((gx - 5) * s, (gy - 6) * s, w * s, h * s);
  };

  if (tacticianId === 'choncc') {
    // Choncc Chubby Pink-Gold Dragon!
    px(2, 0, '#facc15', 2, 2); // horns
    px(6, 0, '#facc15', 2, 2);
    px(1, 2, '#ec4899', 8, 7); // chubby body
    px(3, 4, '#fde68a', 4, 5); // belly
    px(3, 3, '#0f172a', 1, 1); // eyes
    px(6, 3, '#0f172a', 1, 1);
    px(0, 5, '#db2777', 1, 2); // stubby arms
    px(9, 5, '#db2777', 1, 2);
    px(2, 9, '#be185d', 2, 1);
    px(6, 9, '#be185d', 2, 1);
  } else if (tacticianId === 'aoshin') {
    // Ao Shin Storm Dragon!
    px(1, 0, '#38bdf8', 2, 2); // lightning antlers
    px(7, 0, '#38bdf8', 2, 2);
    px(2, 1, '#0284c7', 6, 8);
    px(3, 2, '#bae6fd', 4, 5);
    px(3, 3, '#facc15', 1, 1); // glowing eyes
    px(6, 3, '#facc15', 1, 1);
    px(0, 3, '#67e8f9', 2, 3); // storm wings
    px(8, 3, '#67e8f9', 2, 3);
    px(3, 9, '#0369a1', 4, 1);
  } else if (tacticianId === 'chibi_ahri') {
    // Chibi K/DA Ahri!
    px(2, -1, '#c084fc', 2, 2); // fox ears
    px(6, -1, '#c084fc', 2, 2);
    px(2, 1, '#e9d5ff', 6, 4); // lavender hair
    px(3, 2, '#fde8e8', 4, 3); // face
    px(3, 3, '#1e1b4b', 1, 1);
    px(6, 3, '#1e1b4b', 1, 1);
    px(2, 5, '#9333ea', 6, 4); // pop outfit
    px(4, 6, '#f472b6', 2, 2);
    px(8, 4, '#38bdf8', 2, 2); // glowing star orb
    px(0, 6, '#f5d0fe', 2, 3); // fluffy fox tail
  } else {
    // Pengu Knight!
    px(3, 0, '#facc15', 4, 1);
    px(3, -1, '#fde047', 1, 1);
    px(5, -1, '#fde047', 1, 1);
    px(6, -1, '#fde047', 1, 1);
    px(2, 1, '#1e3a8a', 6, 8);
    px(3, 2, '#f8fafc', 4, 6);
    px(3, 3, '#0f172a', 1, 1);
    px(6, 3, '#0f172a', 1, 1);
    px(4, 4, '#f59e0b', 2, 1);
    px(1, 4, '#1d4ed8', 1, 3);
    px(8, 4, '#1d4ed8', 1, 3);
    px(9, 2, '#cbd5e1', 1, 4);
    px(8, 5, '#f59e0b', 3, 1);
    px(3, 9, '#f59e0b', 1, 1);
    px(6, 9, '#f59e0b', 1, 1);
  }

  // Name & HP tag above Tactician
  if (label) {
    ctx.fillStyle = 'rgba(7, 11, 20, 0.86)';
    ctx.fillRect(-32, -34, 64, 14);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.strokeRect(-32, -34, 64, 14);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 9px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const text = hp !== undefined ? `${label.slice(0, 7)} ${hp}` : label.slice(0, 10);
    ctx.fillText(text, 0, -27);
  }

  ctx.restore();
}
