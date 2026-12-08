import { CHAMPIONS } from '../data/champions';
import { ITEMS } from '../data/items';
import { ItemId, TacticianId } from '../types/game';
import { CHAMPION_VISUALS, ChampVisualSpec, WeaponKind } from './championVisuals';
import { getLoadedChibiSprite, getLoadedItemImage, getLoadedTacticianImage } from './portraitGenerator';

const COST_COLORS: Record<number, string> = {
  1: '#94a3b8',
  2: '#34d399',
  3: '#38bdf8',
  4: '#c084fc',
  5: '#facc15',
  7: '#f472b6',
};

const INK = '#121629';

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function getSpec(champId: string): ChampVisualSpec {
  const found = CHAMPION_VISUALS[champId];
  if (found) return found;
  const def = CHAMPIONS[champId];
  return {
    body: 'athletic',
    skin: '#f5cba7',
    hair: '#334155',
    hairStyle: 'spiky',
    outfitPrimary: def?.accentColor || '#38bdf8',
    outfitSecondary: '#0f172a',
    trim: '#facc15',
    eyeColor: '#38bdf8',
    weapon: 'katana',
    weaponColor: def?.accentColor || '#38bdf8',
  };
}

function drawBackLayer(
  ctx: CanvasRenderingContext2D,
  spec: ChampVisualSpec,
  time: number,
  castAnim: number
) {
  const back = spec.back || 'none';
  if (back === 'none') return;
  const sway = Math.sin(time * 3.8) * 2.5;

  ctx.save();
  switch (back) {
    case 'fox_tails_9': {
      // Ahri's iconic lush glowing 9 fox tails fanning out smoothly behind her!
      for (let i = -3; i <= 3; i++) {
        const ang = -Math.PI / 2 + i * 0.34 + Math.sin(time * 3.2 + i) * 0.08;
        ctx.save();
        ctx.translate(-3, -6);
        ctx.rotate(ang);
        const grad = ctx.createLinearGradient(0, 0, 0, -24);
        grad.addColorStop(0, '#f8fafc');
        grad.addColorStop(0.65, '#bae6fd');
        grad.addColorStop(1, '#f472b6');
        ctx.fillStyle = grad;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-5, -12, 0, -23);
        ctx.quadraticCurveTo(5, -12, 0, 0);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'angel_wings':
    case 'crystal_wings':
    case 'demon_wings': {
      const flap = Math.sin(time * 5.2) * 0.14 + (castAnim > 0 ? 0.2 : 0);
      const isDemon = back === 'demon_wings';
      const isCrystal = back === 'crystal_wings';
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(dir * 5, -14);
        ctx.scale(dir, 1);
        ctx.rotate(-0.2 + flap);
        const wg = ctx.createLinearGradient(0, -10, 22, 6);
        if (isDemon) {
          wg.addColorStop(0, '#450a0a');
          wg.addColorStop(1, '#dc2626');
        } else if (isCrystal) {
          wg.addColorStop(0, '#e879f9');
          wg.addColorStop(1, '#38bdf8');
        } else {
          wg.addColorStop(0, '#fef9c3');
          wg.addColorStop(0.6, '#facc15');
          wg.addColorStop(1, '#f97316');
        }
        ctx.fillStyle = wg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        if (isDemon) {
          ctx.lineTo(18, -14);
          ctx.lineTo(14, -2);
          ctx.lineTo(20, 4);
          ctx.lineTo(10, 5);
          ctx.lineTo(6, 10);
        } else if (isCrystal) {
          ctx.lineTo(16, -12);
          ctx.lineTo(22, -4);
          ctx.lineTo(15, 6);
          ctx.lineTo(4, 3);
        } else {
          ctx.quadraticCurveTo(14, -18, 24, -8);
          ctx.quadraticCurveTo(20, 0, 18, 6);
          ctx.quadraticCurveTo(10, 8, 0, 4);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'feather_cloak': {
      ctx.fillStyle = spec.outfitPrimary;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-8, -16);
      ctx.quadraticCurveTo(-18 + sway * 0.5, -2, -16 + sway, 9);
      ctx.lineTo(-9, 5);
      ctx.lineTo(-4, 10);
      ctx.lineTo(5, 6);
      ctx.lineTo(10, -15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Feather trim highlights
      ctx.strokeStyle = spec.trim;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-14 + sway * 0.8, 7);
      ctx.lineTo(-7, -12);
      ctx.stroke();
      break;
    }

    case 'cape': {
      const cg = ctx.createLinearGradient(0, -16, 0, 10);
      cg.addColorStop(0, spec.outfitSecondary);
      cg.addColorStop(1, spec.outfitPrimary);
      ctx.fillStyle = cg;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-9, -16);
      ctx.lineTo(9, -16);
      ctx.quadraticCurveTo(13 + sway * 0.5, -2, 12 + sway, 9);
      ctx.lineTo(-12 + sway, 9);
      ctx.quadraticCurveTo(-13 + sway * 0.5, -2, -9, -16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'scarf': {
      ctx.fillStyle = spec.trim;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-5, -16);
      ctx.quadraticCurveTo(-16, -13 + sway, -20, -6 + sway * 1.2);
      ctx.lineTo(-17, -1 + sway);
      ctx.quadraticCurveTo(-12, -8, -4, -12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'fur_collar': {
      ctx.fillStyle = '#f1f5f9';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.arc(i * 4.5, -16 + Math.abs(i) * 0.8, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'etwahl_deck': {
      // Sona's floating holographic DJ Etwahl ring behind & around her!
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, -10, 22, 8, -0.1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, -10, 18, 6, 0.1, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'hover_stage': {
      // Seraphine's glowing hover stage platform
      const hg = ctx.createLinearGradient(-16, 4, 16, 12);
      hg.addColorStop(0, '#38bdf8');
      hg.addColorStop(0.5, '#f472b6');
      hg.addColorStop(1, '#facc15');
      ctx.fillStyle = hg;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 9, 17, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'dark_orbs': {
      for (let i = 0; i < 3; i++) {
        const a = time * 3.2 + (i * Math.PI * 2) / 3;
        const ox = Math.cos(a) * 18;
        const oy = -15 + Math.sin(a) * 6;
        const og = ctx.createRadialGradient(ox - 1, oy - 1, 1, ox, oy, 5);
        og.addColorStop(0, '#ffffff');
        og.addColorStop(0.5, spec.weaponColor);
        og.addColorStop(1, '#1e1b4b');
        ctx.fillStyle = og;
        ctx.beginPath();
        ctx.arc(ox, oy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'spider_legs': {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      for (const dir of [-1, 1]) {
        for (let i = 0; i < 2; i++) {
          const wave = Math.sin(time * 5 + i * 2 + dir) * 2;
          ctx.beginPath();
          ctx.moveTo(dir * 5, -12 + i * 5);
          ctx.lineTo(dir * (16 + i * 2), -18 + i * 8 + wave);
          ctx.lineTo(dir * (21 + i * 2), -4 + i * 10 - wave);
          ctx.stroke();
          ctx.strokeStyle = spec.trim;
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.strokeStyle = INK;
          ctx.lineWidth = 3.2;
        }
      }
      break;
    }

    case 'twin_lashers': {
      for (const dir of [-1, 1]) {
        ctx.strokeStyle = '#e879f9';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(dir * 5, -9);
        ctx.quadraticCurveTo(dir * 20, -18 + sway, dir * 18, -26 - sway);
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(dir * 18, -26 - sway, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'halo':
    case 'music_ring':
    case 'rock_aura': {
      ctx.strokeStyle = spec.trim;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -18, 16, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'deer_body': {
      // Lillia cute spotted fawn body extending slightly behind
      ctx.fillStyle = '#b45309';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(-9, 0, 10, 6.5, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(-11, -2, 1.8, 0, Math.PI * 2);
      ctx.arc(-7, -3, 1.5, 0, Math.PI * 2);
      ctx.fill();
      // Hind legs
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-14, 4);
      ctx.lineTo(-15, 11);
      ctx.moveTo(-10, 5);
      ctx.lineTo(-10, 11);
      ctx.stroke();
      break;
    }

    case 'dragon_tail': {
      ctx.strokeStyle = spec.skin;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4, 2);
      ctx.quadraticCurveTo(-16, 6 + sway, -18, -4 + sway);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

function drawIconicWeapon(
  ctx: CanvasRenderingContext2D,
  weapon: WeaponKind,
  color: string,
  trim: string,
  attackAnim: number,
  castAnim: number,
  time: number
) {
  if (weapon === 'none' || weapon === 'void_jaws') return;

  const swing = attackAnim > 0 ? Math.sin(attackAnim * Math.PI * 4) * 1.15 : Math.sin(time * 3.2) * 0.06;
  ctx.save();
  ctx.translate(10, -8);
  ctx.rotate(swing);
  if (castAnim > 0) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
  }

  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (weapon) {
    case 'greatsword': {
      ctx.rotate(-0.55);
      const bg = ctx.createLinearGradient(0, -24, 0, 4);
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(0.5, color);
      bg.addColorStop(1, '#334155');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(0, -26);
      ctx.lineTo(4.5, -18);
      ctx.lineTo(3.5, 2);
      ctx.lineTo(-3.5, 2);
      ctx.lineTo(-4.5, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = trim;
      ctx.fillRect(-7, 1, 14, 3);
      ctx.strokeRect(-7, 1, 14, 3);
      break;
    }

    case 'katana':
    case 'dual_katanas': {
      ctx.rotate(-0.4);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.quadraticCurveTo(3, -12, 1.5, 2);
      ctx.lineTo(-1.5, 2);
      ctx.quadraticCurveTo(-0.5, -12, 0, -24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-4, 1, 8, 2);
      if (weapon === 'dual_katanas') {
        ctx.save();
        ctx.translate(-19, 2);
        ctx.rotate(-0.6);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(0, -20);
        ctx.lineTo(2, 2);
        ctx.lineTo(-1.5, 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'dual_daggers': {
      for (const [ox, oy, rot] of [
        [1, 0, -0.35],
        [-19, 2, -2.4],
      ] as const) {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(rot);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.lineTo(3.5, -3);
        ctx.lineTo(0, 2);
        ctx.lineTo(-3.5, -3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'giant_scissors': {
      // Gwen's iconic giant glowing blue scissors!
      ctx.rotate(-0.35);
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.rotate(dir * (0.18 + (attackAnim > 0 ? 0.25 : 0)));
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, -22);
        ctx.lineTo(3.5 * dir, -5);
        ctx.lineTo(0, 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-3, 5, 3, 0, Math.PI * 2);
      ctx.arc(3, 5, 3, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'scythe':
    case 'lantern_hook': {
      ctx.rotate(-0.25);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.lineTo(0, -20);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.quadraticCurveTo(14, -22, 16, -9);
      ctx.quadraticCurveTo(8, -14, 0, -15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (weapon === 'lantern_hook') {
        // Thresh glowing teal lantern in off-hand
        ctx.fillStyle = '#2dd4bf';
        ctx.beginPath();
        ctx.arc(-20, 2, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'great_axe':
    case 'dual_axes': {
      const drawAxe = (ox: number, oy: number, rot: number) => {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(rot);
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(0, 8);
        ctx.lineTo(0, -16);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(0, -15);
        ctx.quadraticCurveTo(12, -20, 11, -6);
        ctx.lineTo(0, -9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      };
      drawAxe(0, 0, -0.35);
      if (weapon === 'dual_axes') drawAxe(-19, 2, -2.5);
      break;
    }

    case 'heavy_mace': {
      ctx.rotate(-0.4);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.lineTo(0, -16);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-6, -24);
      ctx.lineTo(6, -24);
      ctx.lineTo(8, -15);
      ctx.lineTo(-8, -15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'ram_shield':
    case 'sun_shield_sword':
    case 'lance_shield': {
      // Big iconic shield in front!
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-4, -14);
      ctx.lineTo(9, -11);
      ctx.lineTo(10, 7);
      ctx.lineTo(2, 13);
      ctx.lineTo(-5, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = trim;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(2, -9);
      ctx.lineTo(2, 8);
      ctx.moveTo(-2, -2);
      ctx.lineTo(7, -2);
      ctx.stroke();
      break;
    }

    case 'gauntlets':
    case 'dragon_fists': {
      for (const [gx, gy] of [
        [2, 0],
        [-19, 1],
      ] as const) {
        const gg = ctx.createRadialGradient(gx, gy, 1, gx, gy, 7);
        gg.addColorStop(0, '#ffffff');
        gg.addColorStop(0.5, color);
        gg.addColorStop(1, '#1e293b');
        ctx.fillStyle = gg;
        ctx.beginPath();
        ctx.arc(gx, gy, 5.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'bow':
    case 'crossbow': {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(-2, -2, 12, -Math.PI * 0.48, Math.PI * 0.48);
      ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(0, 10);
      ctx.stroke();
      if (attackAnim > 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, -3, 14, 2);
      }
      break;
    }

    case 'rocket_launcher':
    case 'cannon':
    case 'shotgun':
    case 'rifle': {
      const len = weapon === 'rocket_launcher' || weapon === 'cannon' ? 20 : 17;
      const h = weapon === 'rocket_launcher' || weapon === 'cannon' ? 7.5 : 5;
      ctx.fillStyle = '#1e293b';
      roundRectPath(ctx, -4, -h / 2, len, h, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fillRect(len - 7, -h / 2 + 0.5, 6, h - 1);
      if (attackAnim > 0) {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(len, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'dual_guns':
    case 'long_pistol':
    case 'gun_blade': {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-1, -3, weapon === 'long_pistol' ? 16 : 11, 4);
      ctx.strokeRect(-1, -3, weapon === 'long_pistol' ? 16 : 11, 4);
      ctx.fillStyle = color;
      ctx.fillRect(2, -2, 6, 2);
      if (weapon === 'dual_guns') {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-24, -1, 10, 4);
        ctx.strokeRect(-24, -1, 10, 4);
      } else if (weapon === 'gun_blade') {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-20, -14, 3, 16);
      }
      break;
    }

    case 'magic_staff':
    case 'spear':
    case 'bo_staff':
    case 'mic_stand': {
      ctx.rotate(-0.2);
      ctx.strokeStyle = weapon === 'bo_staff' ? '#facc15' : '#475569';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.lineTo(0, -20);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      if (weapon === 'spear') {
        ctx.beginPath();
        ctx.moveTo(0, -27);
        ctx.lineTo(3.5, -18);
        ctx.lineTo(-3.5, -18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, -21, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'spirit_orb':
    case 'spirit_beads': {
      const og = ctx.createRadialGradient(2, -4, 1, 2, -4, 7.5);
      og.addColorStop(0, '#ffffff');
      og.addColorStop(0.5, color);
      og.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.arc(2, -4, 7.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'ring_blade': {
      // Qiyana's giant elemental Ohmlatl ring blade!
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(4, -2, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(4, -2, 10, -0.5, 1.2);
      ctx.stroke();
      break;
    }

    case 'guitar_blade': {
      ctx.rotate(-0.5);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-5, 6);
      ctx.lineTo(6, 4);
      ctx.lineTo(3, -18);
      ctx.lineTo(-2, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0.5, -17);
      ctx.lineTo(0.5, 4);
      ctx.stroke();
      break;
    }

    case 'etwahl': {
      // Sona's glowing holographic keyboard deck in front of her!
      ctx.rotate(-swing); // keep horizontal
      ctx.translate(-10, 4);
      const eg = ctx.createLinearGradient(-15, -3, 15, 3);
      eg.addColorStop(0, '#38bdf8');
      eg.addColorStop(0.5, '#e879f9');
      eg.addColorStop(1, '#38bdf8');
      ctx.fillStyle = eg;
      roundRectPath(ctx, -16, -3, 32, 6, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      for (let k = -12; k <= 10; k += 4) ctx.fillRect(k, -1.5, 2, 3);
      break;
    }

    case 'cards': {
      const cardCols = ['#facc15', '#ef4444', '#38bdf8'];
      cardCols.forEach((cc, i) => {
        ctx.save();
        ctx.rotate(-0.4 + i * 0.35);
        ctx.fillStyle = cc;
        roundRectPath(ctx, -2, -10, 5.5, 8, 1);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
      break;
    }

    case 'feathers': {
      for (let i = -1; i <= 1; i++) {
        ctx.save();
        ctx.rotate(i * 0.35);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(12, -2.5);
        ctx.lineTo(15, 0);
        ctx.lineTo(12, 2.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'bombs': {
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.arc(3, -1, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(6, -7, 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'blowgun': {
      ctx.fillStyle = '#a16207';
      ctx.fillRect(-2, -2, 16, 3.5);
      ctx.strokeRect(-2, -2, 16, 3.5);
      break;
    }

    case 'saxophone':
    case 'horn_instrument': {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(2, 4);
      ctx.quadraticCurveTo(8, 8, 10, -2);
      ctx.lineTo(6, -2);
      ctx.quadraticCurveTo(5, 3, 3, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'boomerang': {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-2, -10);
      ctx.quadraticCurveTo(10, -6, 6, 8);
      ctx.lineTo(2, 6);
      ctx.quadraticCurveTo(5, -3, -4, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'idol_totem': {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(3, -2, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(3, -2, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'tonfas':
    case 'syringe_cleaver': {
      ctx.fillStyle = color;
      roundRectPath(ctx, -2, -14, 6, 18, 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'claws':
    case 'blade_legs': {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(-1, i * 3);
        ctx.lineTo(10, i * 4 - 2);
        ctx.stroke();
      }
      break;
    }
  }

  ctx.restore();
}

function drawSpecialCreatureBody(
  ctx: CanvasRenderingContext2D,
  spec: ChampVisualSpec,
  time: number,
  attackAnim: number,
  castAnim: number
): boolean {
  const pulse = Math.sin(time * 4.5);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;

  switch (spec.body) {
    case 'void_boss': {
      // BARON NASHOR — Colossal multi-eyed purple Void Serpent emerging from cosmic rift!
      const sway = Math.sin(time * 3.5) * 3;
      // Void portal pool
      const pg = ctx.createRadialGradient(0, 10, 2, 0, 10, 24);
      pg.addColorStop(0, '#e879f9');
      pg.addColorStop(0.55, '#4c1d95');
      pg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.ellipse(0, 10, 23, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Thick serpentine neck & torso
      const bodyGrad = ctx.createLinearGradient(-12, -26, 12, 10);
      bodyGrad.addColorStop(0, '#9333ea');
      bodyGrad.addColorStop(0.5, '#581c87');
      bodyGrad.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(-12, 10);
      ctx.quadraticCurveTo(-15 + sway, -6, -9 + sway, -22);
      ctx.lineTo(11 + sway, -22);
      ctx.quadraticCurveTo(15 + sway, -6, 12, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crown horns / side mandibles
      ctx.fillStyle = '#312e81';
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * 7 + sway, -22);
        ctx.lineTo(dir * 18 + sway, -34);
        ctx.lineTo(dir * 11 + sway, -18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Menacing Void Head
      ctx.fillStyle = '#7e22ce';
      ctx.beginPath();
      ctx.ellipse(sway, -22, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glowing open Void maw
      ctx.fillStyle = castAnim > 0 || attackAnim > 0 ? '#22d3ee' : '#f43f5e';
      ctx.beginPath();
      ctx.ellipse(sway + 2, -17, 7, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // 6 Iconic Glowing Emerald-Neon Baron Eyes!
      ctx.fillStyle = '#4ade80';
      for (const [ex, ey, er] of [
        [-5, -25, 2.2], [5, -25, 2.2],
        [-8, -21, 1.7], [8, -21, 1.7],
        [-2.5, -28, 1.5], [2.5, -28, 1.5],
      ]) {
        ctx.beginPath();
        ctx.arc(sway + ex, ey, er, 0, Math.PI * 2);
        ctx.fill();
      }
      return true;
    }

    case 'slime_blob': {
      // ZAC — Glossy bouncy translucent neon-emerald slime bruiser!
      const squishX = 1 + Math.sin(time * 5.2) * 0.08;
      const squishY = 1 - Math.sin(time * 5.2) * 0.08;
      ctx.save();
      ctx.scale(squishX, squishY);
      const sg = ctx.createRadialGradient(-4, -18, 2, 0, -10, 22);
      sg.addColorStop(0, '#86efac');
      sg.addColorStop(0.55, '#22c55e');
      sg.addColorStop(1, '#15803d');
      ctx.fillStyle = sg;

      // Muscular blobby body & legs
      ctx.beginPath();
      ctx.moveTo(-12, 10);
      ctx.quadraticCurveTo(-16, -4, -12, -16);
      ctx.quadraticCurveTo(-4, -28, 2, -26);
      ctx.quadraticCurveTo(10, -33, 14, -22); // iconic head antennae blob!
      ctx.quadraticCurveTo(16, -6, 12, 10);
      ctx.lineTo(4, 10);
      ctx.lineTo(2, 3);
      ctx.lineTo(-2, 3);
      ctx.lineTo(-4, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glossy jelly highlight
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(-5, -18, 3.5, 6, -0.3, 0, Math.PI * 2);
      ctx.fill();

      // Glowing yellow eyes
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.ellipse(2, -17, 2.2, 1.6, 0, 0, Math.PI * 2);
      ctx.ellipse(7.5, -17, 2.2, 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return true;
    }

    case 'cat_book': {
      // YUUMI — Cute floating magic cat riding open golden spellbook!
      const floatY = pulse * 2.5;
      ctx.save();
      ctx.translate(0, floatY);
      // Floating Golden Spellbook
      ctx.fillStyle = '#1e3a8a';
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.quadraticCurveTo(-8, -4, 0, 1);
      ctx.quadraticCurveTo(8, -4, 16, 0);
      ctx.lineTo(13, 8);
      ctx.quadraticCurveTo(6, 5, 0, 9);
      ctx.quadraticCurveTo(-6, 5, -13, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.moveTo(-13, 0);
      ctx.quadraticCurveTo(-6, -3, 0, 1);
      ctx.quadraticCurveTo(6, -3, 13, 0);
      ctx.lineTo(11, 5);
      ctx.quadraticCurveTo(5, 3, 0, 6);
      ctx.quadraticCurveTo(-5, 3, -11, 5);
      ctx.closePath();
      ctx.fill();

      // Cute blue-white cat body
      ctx.fillStyle = '#60a5fa';
      ctx.beginPath();
      ctx.ellipse(0, -6, 8, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cat Head + perky ears
      ctx.beginPath();
      ctx.arc(0, -16, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (const dir of [-1, 1]) {
        ctx.fillStyle = '#3b82f6';
        ctx.beginPath();
        ctx.moveTo(dir * 3, -22);
        ctx.lineTo(dir * 9, -28);
        ctx.lineTo(dir * 8, -19);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // White muzzle + big bright golden eyes + glowing forehead lantern
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(1, -13.5, 5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(-2.5, -16.5, 2.2, 0, Math.PI * 2);
      ctx.arc(3.5, -16.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      // Forehead glowing lantern antenna
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(2, -30);
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(2, -31, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return true;
    }

    case 'yeti_rider': {
      // NUNU & WILLUMP — Big fluffy blue-white Yeti with little boy Nunu riding on top!
      // Yeti body
      const yg = ctx.createRadialGradient(-4, -10, 2, 0, -6, 20);
      yg.addColorStop(0, '#f0f9ff');
      yg.addColorStop(0.6, '#7dd3fc');
      yg.addColorStop(1, '#0284c7');
      ctx.fillStyle = yg;
      ctx.beginPath();
      ctx.ellipse(0, -5, 16, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Yeti legs
      roundRectPath(ctx, -11, 5, 7, 7, 3);
      ctx.fill();
      ctx.stroke();
      roundRectPath(ctx, 4, 5, 7, 7, 3);
      ctx.fill();
      ctx.stroke();
      // Yeti happy face
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(-4, -9, 1.8, 0, Math.PI * 2);
      ctx.arc(4, -9, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, -6, 4, 0.1, Math.PI - 0.1);
      ctx.stroke();

      // Little boy Nunu sitting on top!
      ctx.fillStyle = '#1d4ed8';
      roundRectPath(ctx, -6, -24, 12, 9, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde2cf';
      ctx.beginPath();
      ctx.arc(0, -28, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Nunu Disco beanie
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(0, -30, 6.5, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      return true;
    }

    case 'bear_beast': {
      // TIBBERS — Massive flaming shadow bear with Ionic Spark glowing collar!
      const bg = ctx.createRadialGradient(0, -14, 3, 0, -8, 22);
      bg.addColorStop(0, '#9a3412');
      bg.addColorStop(0.6, '#431407');
      bg.addColorStop(1, '#1c1917');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(0, -6, 15, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Bear legs
      roundRectPath(ctx, -11, 4, 7, 8, 3);
      ctx.fill();
      ctx.stroke();
      roundRectPath(ctx, 4, 4, 7, 8, 3);
      ctx.fill();
      ctx.stroke();
      // Ionic Spark glowing cyan collar
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -14, 10, 0.25, Math.PI - 0.25);
      ctx.stroke();
      // Bear head + round ears
      ctx.fillStyle = '#7c2d12';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(-8, -26, 4.2, 0, Math.PI * 2);
      ctx.arc(8, -26, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -21, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Glowing blazing eyes
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(-3.5, -22, 2.2, 0, Math.PI * 2);
      ctx.arc(3.5, -22, 2.2, 0, Math.PI * 2);
      ctx.fill();
      // Fiery paws
      drawIconicWeapon(ctx, 'claws', '#f97316', '#38bdf8', attackAnim, castAnim, time);
      return true;
    }

    case 'mummy': {
      // AMUMU — Adorable wrapped teal-emerald mummy boy with glowing melancholic eyes!
      // Trailing bandage ribbons
      ctx.strokeStyle = '#6ee7b7';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-6, -8);
      ctx.quadraticCurveTo(-16, -2 + pulse * 3, -18, 6);
      ctx.stroke();
      // Small wrapped body
      ctx.fillStyle = '#34d399';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      roundRectPath(ctx, -7, -10, 14, 15, 5);
      ctx.fill();
      ctx.stroke();
      // Legs
      roundRectPath(ctx, -6, 4, 4.5, 7, 2);
      ctx.fill();
      ctx.stroke();
      roundRectPath(ctx, 1.5, 4, 4.5, 7, 2);
      ctx.fill();
      ctx.stroke();
      // Big wrapped mummy head
      ctx.fillStyle = '#6ee7b7';
      ctx.beginPath();
      ctx.arc(0, -19, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Bandage wrap lines
      ctx.strokeStyle = '#047857';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-10, -23);
      ctx.lineTo(10, -21);
      ctx.moveTo(-11, -15);
      ctx.lineTo(10, -14);
      ctx.stroke();
      // Big sad glowing yellow eyes + tear drop
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-7, -21, 14, 5.5);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(-3.5, -18.2, 2.3, 0, Math.PI * 2);
      ctx.arc(3.5, -18.2, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(4, -14.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
      return true;
    }

    default:
      return false;
  }
}

export interface DrawChampionCharOpts {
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
  showName?: boolean;
  compactBench?: boolean;
  isMoving?: boolean;
  isCelebrating?: boolean;
  hexRadius: number;
}

/**
 * Renders signature iconic traits of individual League/TFT Set 19 champions on the face & head
 * (Ahri's fox whiskers, Yasuo's nose scar, Viego's floating crown, Braum/Draven's mustache,
 * Zoe's heterochromia & rainbow hair, Ekko's hourglass face paint, Samira's eyepatch, etc.)!
 */
function drawChampionSignatureHead(
  ctx: CanvasRenderingContext2D,
  champId: string,
  headY: number,
  headR: number,
  time: number
) {
  const eyeY = headY + 0.6;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (champId) {
    case 'ahri': {
      // Ahri's iconic 3 fox whisker marks on both cheeks!
      ctx.strokeStyle = '#9d174d';
      ctx.lineWidth = 0.9;
      for (let i = 0; i < 3; i++) {
        const yOff = eyeY + 2.2 + i * 1.15;
        ctx.beginPath();
        ctx.moveTo(-6.2, yOff);
        ctx.lineTo(-3.4, yOff + 0.25);
        ctx.moveTo(6.6, yOff + 0.25);
        ctx.lineTo(9.0, yOff);
        ctx.stroke();
      }
      break;
    }

    case 'ezreal': {
      // Ezreal's 3 cute cheek marks + glowing cyan aviator goggles on forehead!
      ctx.strokeStyle = '#9a3412';
      ctx.lineWidth = 0.85;
      for (let i = 0; i < 3; i++) {
        const yOff = eyeY + 2.4 + i * 1.05;
        ctx.beginPath();
        ctx.moveTo(-5.6, yOff);
        ctx.lineTo(-3.5, yOff);
        ctx.moveTo(6.6, yOff);
        ctx.lineTo(8.5, yOff);
        ctx.stroke();
      }
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(-2.0, headY - headR * 0.52, 2.8, 2.2, -0.1, 0, Math.PI * 2);
      ctx.ellipse(4.6, headY - headR * 0.52, 2.8, 2.2, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'jinx': {
      // Jinx's iconic red goggles on forehead!
      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(-1.8, headY - headR * 0.55, 2.8, 2.1, -0.08, 0, Math.PI * 2);
      ctx.ellipse(4.4, headY - headR * 0.55, 2.8, 2.1, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(-2.2, headY - headR * 0.58, 0.8, 0, Math.PI * 2);
      ctx.arc(4.0, headY - headR * 0.58, 0.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'yasuo': {
      // Yasuo's signature diagonal scar across nose bridge!
      ctx.strokeStyle = '#b91c1c';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(0.2, eyeY + 0.6);
      ctx.lineTo(3.8, eyeY + 2.2);
      ctx.stroke();
      break;
    }

    case 'katarina': {
      // Katarina's vertical crimson scar over left eye!
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(5.1, eyeY - 3.2);
      ctx.lineTo(4.7, eyeY + 3.4);
      ctx.stroke();
      break;
    }

    case 'kayn': {
      // Kayn's sweeping bang covering one eye + blazing crimson Darkin eye!
      ctx.fillStyle = '#1e1b4b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-4, headY - headR + 1);
      ctx.quadraticCurveTo(1, eyeY - 1, -2.5, eyeY + 4.2);
      ctx.quadraticCurveTo(-6.5, eyeY + 1, -6, headY - headR + 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 5;
      ctx.beginPath();
      ctx.arc(5.1, eyeY + 0.2, 1.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'samira': {
      // Samira's badass black eyepatch over right eye!
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-headR + 1, headY - 4);
      ctx.lineTo(headR - 1, headY + 2);
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(-1.5, eyeY, 2.7, 2.5, 0.1, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'viego': {
      // Viego's floating glowing emerald Ruined King 3-point crown!
      const hover = Math.sin(time * 4.5) * 1.4;
      ctx.save();
      ctx.shadowColor = '#10b981';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#34d399';
      ctx.strokeStyle = '#064e3b';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-5.5, headY - headR - 2 + hover);
      ctx.lineTo(-4.5, headY - headR - 8 + hover);
      ctx.lineTo(-1.2, headY - headR - 4.5 + hover);
      ctx.lineTo(0.8, headY - headR - 10.5 + hover);
      ctx.lineTo(2.8, headY - headR - 4.5 + hover);
      ctx.lineTo(6.0, headY - headR - 8 + hover);
      ctx.lineTo(6.5, headY - headR - 2 + hover);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'ekko': {
      // Ekko's white hourglass face paint!
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(-0.5, eyeY - 2.6);
      ctx.lineTo(4.2, eyeY - 2.6);
      ctx.lineTo(1.8, eyeY + 0.6);
      ctx.lineTo(4.2, eyeY + 3.8);
      ctx.lineTo(-0.5, eyeY + 3.8);
      ctx.lineTo(1.8, eyeY + 0.6);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'draven': {
      // Draven's glorious curved handlebar mustache!
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(2.2, eyeY + 3.5);
      ctx.quadraticCurveTo(-2.5, eyeY + 3.2, -5.2, eyeY + 6.5);
      ctx.quadraticCurveTo(-1.8, eyeY + 6.2, 2.2, eyeY + 4.8);
      ctx.quadraticCurveTo(6.2, eyeY + 6.2, 9.2, eyeY + 6.5);
      ctx.quadraticCurveTo(6.8, eyeY + 3.2, 2.2, eyeY + 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'braum': {
      // Braum's massive iconic bushy mustache!
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(2, eyeY + 2.8);
      ctx.bezierCurveTo(-4, eyeY + 2.5, -10.5, eyeY + 5.5, -10, eyeY + 8.5);
      ctx.bezierCurveTo(-5, eyeY + 8.2, -1, eyeY + 5.6, 2, eyeY + 5.2);
      ctx.bezierCurveTo(5, eyeY + 5.6, 9, eyeY + 8.2, 13.5, eyeY + 8.5);
      ctx.bezierCurveTo(14, eyeY + 5.5, 8, eyeY + 2.5, 2, eyeY + 2.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'seraphine': {
      // Seraphine's sparkling star under her eye!
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(6.6, eyeY + 3.1, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(6.6, eyeY + 3.1, 0.7, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'zoe': {
      // Zoe's iconic heterochromia (right eye cyan, left eye golden!)
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.ellipse(5.35, eyeY + 0.2, 1.75, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.ellipse(5.4, eyeY + 0.3, 0.9, 1.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(4.65, eyeY - 0.9, 0.85, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'lillia': {
      // Lillia's blooming dream lotus blossom on top of her head!
      ctx.fillStyle = '#f472b6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.ellipse(i * 3.2, headY - headR - 1.5, 2.6, 4.2, i * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, headY - headR - 1, 1.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'ashe': {
      // Ashe's glowing ice Avarosan circlet on forehead!
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-6, headY - 4);
      ctx.lineTo(1.5, headY - 1.8);
      ctx.lineTo(7, headY - 4);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(1.5, headY - 2, 1.6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'aphelios':
    case 'alune': {
      // Lunari glowing crescent moon behind head!
      ctx.save();
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 7;
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, headY - headR - 5, 5.5, 0.3, Math.PI - 0.3);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'lee_sin': {
      // Lee Sin's fluttering crimson blindfold ribbons behind head!
      const sway = Math.sin(time * 6) * 2.5;
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-headR, eyeY);
      ctx.quadraticCurveTo(-headR - 8, eyeY + 1 + sway, -headR - 13, eyeY + 6 + sway);
      ctx.moveTo(-headR, eyeY + 1);
      ctx.quadraticCurveTo(-headR - 7, eyeY + 5 - sway * 0.5, -headR - 11, eyeY + 10);
      ctx.stroke();
      break;
    }

    case 'gwen': {
      // Gwen's cute white Victorian lace headband!
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, headY - 1, headR + 0.8, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

/**
 * Renders signature iconic torso/aura details (Kai'Sa shoulder pods, Viego Ruined chest heart,
 * Twisted Fate floating poker cards, Sett fluffy fur collar, Lux chest prism, Swain demon hand)!
 */
function drawChampionSignatureBody(
  ctx: CanvasRenderingContext2D,
  champId: string,
  torsoTop: number,
  bodyW: number,
  bodyH: number,
  time: number
) {
  ctx.save();
  switch (champId) {
    case 'kaisa': {
      // Kai'Sa's iconic twin floating K/DA crystal shoulder cannons!
      const bob = Math.sin(time * 4.5) * 1.5;
      for (const dir of [-1, 1]) {
        ctx.fillStyle = '#312e81';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(dir * (bodyW * 0.55), torsoTop - 1 + bob);
        ctx.lineTo(dir * (bodyW * 0.55 + 9), torsoTop - 10 + bob);
        ctx.lineTo(dir * (bodyW * 0.55 + 11), torsoTop - 3 + bob);
        ctx.lineTo(dir * (bodyW * 0.55 + 3), torsoTop + 3 + bob);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e879f9';
        ctx.beginPath();
        ctx.arc(dir * (bodyW * 0.55 + 9.5), torsoTop - 6.5 + bob, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'viego': {
      // Viego's glowing emerald Ruination triangle in chest!
      ctx.save();
      ctx.shadowColor = '#10b981';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.moveTo(0.5, torsoTop + 3);
      ctx.lineTo(4.2, torsoTop + 9.5);
      ctx.lineTo(-3.2, torsoTop + 9.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'twisted_fate': {
      // Twisted Fate's orbiting Gold / Red / Blue poker cards!
      const colors = ['#facc15', '#ef4444', '#38bdf8'];
      for (let i = 0; i < 3; i++) {
        const a = time * 3.4 + (i * Math.PI * 2) / 3;
        const cx = Math.cos(a) * 15;
        const cy = torsoTop + 6 + Math.sin(a) * 5;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a * 0.5);
        ctx.fillStyle = colors[i];
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1;
        roundRectPath(ctx, -2.5, -3.5, 5, 7, 1);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'lux': {
      // Lux's radiant chest star prism!
      ctx.save();
      ctx.shadowColor = '#fef08a';
      ctx.shadowBlur = 7;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0.5, torsoTop + 6, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'swain': {
      // Swain's glowing crimson demon hand!
      ctx.save();
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(-bodyW / 2 - 2.5, torsoTop + 10, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'annie': {
      // Annie's dancing flame floating by her palm!
      const f = Math.sin(time * 10) * 1.5;
      ctx.save();
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(-bodyW / 2 - 6, torsoTop + 10);
      ctx.quadraticCurveTo(-bodyW / 2 - 10, torsoTop + 2 + f, -bodyW / 2 - 5, torsoTop - 1 + f);
      ctx.quadraticCurveTo(-bodyW / 2 - 1, torsoTop + 3, -bodyW / 2 - 6, torsoTop + 10);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(-bodyW / 2 - 5.5, torsoTop + 6.5, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'ahri': {
      // Ahri's floating luminous K/DA Spirit Orb!
      const oy = torsoTop + 5 + Math.sin(time * 5.2) * 2.2;
      const og = ctx.createRadialGradient(-bodyW / 2 - 7, oy, 1, -bodyW / 2 - 7, oy, 5.2);
      og.addColorStop(0, '#ffffff');
      og.addColorStop(0.45, '#38bdf8');
      og.addColorStop(1, '#e879f9');
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.arc(-bodyW / 2 - 7, oy, 4.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'sett': {
      // Sett's iconic fluffy white beast-fur collar framing his broad shoulders!
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.arc(i * 4.4, torsoTop + 0.5 + Math.abs(i) * 0.7, 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'neeko': {
      // Neeko's curled chameleon tail behind!
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4, torsoTop + bodyH);
      ctx.quadraticCurveTo(-15, torsoTop + bodyH + 4, -14, torsoTop + bodyH - 5);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

/**
 * Renders a sculpted, expressive 2.5D Chibi-Heroic champion head, face, anime eyes,
 * beast muzzle (when applicable), and all 24 signature hairstyles/helmets/masks!
 */
function drawSculptedChampionHead(
  ctx: CanvasRenderingContext2D,
  champId: string,
  spec: ChampVisualSpec,
  headY: number,
  headR: number,
  time: number
) {
  const hs = spec.hairStyle;
  const ha = spec.headAcc || 'none';
  const isHelmFull = hs === 'knight_helm' || hs === 'horned_helm' || hs === 'flaming_skull';
  const isBeastFace =
    hs === 'beast_head' ||
    spec.body === 'croc_beast' ||
    spec.body === 'jackal' ||
    spec.body === 'minotaur';

  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.45;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // === A. BACK HAIR LAYER (behind face & ears) ===
  if (hs === 'long_flowing') {
    const sway = Math.sin(time * 3.8) * 2.2;
    const hGrad = ctx.createLinearGradient(0, headY - headR, 0, headY + headR + 14);
    hGrad.addColorStop(0, spec.hair);
    hGrad.addColorStop(1, spec.outfitSecondary);
    ctx.fillStyle = hGrad;
    ctx.beginPath();
    ctx.moveTo(-headR - 1.5, headY - 3);
    ctx.quadraticCurveTo(-headR - 5 + sway * 0.5, headY + 9, -headR - 2 + sway, headY + 18);
    ctx.quadraticCurveTo(-2 + sway * 0.6, headY + 15, 2 + sway * 0.4, headY + 18);
    ctx.quadraticCurveTo(headR + 3 + sway * 0.3, headY + 10, headR + 1.5, headY - 3);
    ctx.arc(0, headY - 2, headR + 1.6, 0, Math.PI, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hs === 'twin_braids' || hs === 'twin_drills') {
    const bSway = Math.sin(time * 4.5) * 2.4;
    ctx.fillStyle = spec.hair;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * (headR - 1), headY - 3);
      ctx.quadraticCurveTo(
        dir * (headR + 7) + bSway,
        headY + 7,
        dir * (headR + 4.5) + bSway,
        headY + 19
      );
      ctx.quadraticCurveTo(
        dir * (headR - 1.5) + bSway * 0.5,
        headY + 13,
        dir * (headR - 3),
        headY + 1
      );
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Cute ribbon tie
      ctx.fillStyle = spec.trim;
      ctx.beginPath();
      ctx.arc(dir * (headR + 1.5), headY - 2, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = spec.hair;
    }
  } else if (hs === 'ponytail') {
    const pSway = Math.sin(time * 5.2) * 2.5;
    ctx.fillStyle = spec.hair;
    ctx.beginPath();
    ctx.moveTo(-headR + 1, headY - 5);
    ctx.quadraticCurveTo(-headR - 11, headY - 4 + pSway, -headR - 10, headY + 11 + pSway);
    ctx.quadraticCurveTo(-headR - 3, headY + 7 + pSway * 0.5, -headR + 1, headY - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hs === 'bob') {
    ctx.fillStyle = spec.hair;
    ctx.beginPath();
    ctx.arc(0, headY - 1, headR + 2.2, Math.PI * 0.78, Math.PI * 2.22);
    ctx.quadraticCurveTo(headR + 2, headY + 8, headR - 3, headY + 8);
    ctx.lineTo(-headR + 3, headY + 8);
    ctx.quadraticCurveTo(-headR - 2, headY + 8, -headR - 1.8, headY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hs === 'hood') {
    ctx.fillStyle = spec.outfitPrimary;
    ctx.beginPath();
    ctx.arc(0, headY - 1, headR + 3.2, Math.PI * 0.72, Math.PI * 2.28);
    ctx.lineTo(headR + 1, headY + 9);
    ctx.lineTo(-headR - 1, headY + 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // === B. EARS / HORNS / ANTLERS BEHIND TOP OF HEAD ===
  if (ha === 'fox_ears' || ha === 'cat_ears' || ha === 'bunny_ears' || ha === 'yordle_ears') {
    const earH = ha === 'bunny_ears' ? 12 : ha === 'yordle_ears' ? 7 : 8.5;
    for (const dir of [-1, 1]) {
      ctx.fillStyle = ha === 'yordle_ears' ? spec.skin : spec.hair;
      ctx.beginPath();
      if (ha === 'yordle_ears') {
        ctx.moveTo(dir * (headR - 2), headY - 2);
        ctx.lineTo(dir * (headR + 8.5), headY - 6);
        ctx.lineTo(dir * (headR - 1), headY + 3.5);
      } else {
        ctx.moveTo(dir * 2.2, headY - headR + 2);
        ctx.lineTo(dir * (ha === 'bunny_ears' ? 5.8 : 8.5), headY - headR - earH);
        ctx.lineTo(dir * 8.5, headY - headR + 4.5);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Soft pink inner ear
      if (ha !== 'yordle_ears') {
        ctx.fillStyle = '#f9a8d4';
        ctx.beginPath();
        ctx.moveTo(dir * 3.8, headY - headR + 2);
        ctx.lineTo(dir * (ha === 'bunny_ears' ? 5.6 : 7.5), headY - headR - earH * 0.65);
        ctx.lineTo(dir * 7.2, headY - headR + 3.2);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else if (ha === 'horns' || spec.body === 'minotaur') {
    ctx.fillStyle = spec.body === 'minotaur' ? '#f8fafc' : spec.trim;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * (headR - 2), headY - headR * 0.55);
      ctx.quadraticCurveTo(dir * (headR + 8), headY - headR * 0.9, dir * (headR + 5), headY - headR - 8);
      ctx.quadraticCurveTo(dir * (headR + 2), headY - headR * 0.5, dir * (headR - 4), headY - headR * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (ha === 'deer_antlers') {
    ctx.strokeStyle = '#f9a8d4';
    ctx.lineWidth = 2.2;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 4, headY - headR + 1);
      ctx.lineTo(dir * 9.5, headY - headR - 9);
      ctx.moveTo(dir * 7, headY - headR - 4.5);
      ctx.lineTo(dir * 12.5, headY - headR - 6.5);
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;
  }

  // === C. SCULPTED HEAD SHAPE & FACE ===
  if (isHelmFull) {
    // Full Armored Knight / Horned Warlord Helm or Flaming Skull
    const helmG = ctx.createRadialGradient(-2, headY - 4, 1.5, 0, headY, headR + 1.5);
    if (hs === 'flaming_skull') {
      helmG.addColorStop(0, '#fef08a');
      helmG.addColorStop(0.5, spec.skin || '#2dd4bf');
      helmG.addColorStop(1, '#0f172a');
    } else {
      helmG.addColorStop(0, '#f8fafc');
      helmG.addColorStop(0.35, spec.outfitPrimary);
      helmG.addColorStop(1, spec.outfitSecondary);
    }
    ctx.fillStyle = helmG;
    ctx.beginPath();
    ctx.moveTo(-headR * 0.92, headY - 2);
    ctx.quadraticCurveTo(-headR, headY - headR - 1, 0, headY - headR - 1.5);
    ctx.quadraticCurveTo(headR, headY - headR - 1, headR * 0.95, headY - 2);
    ctx.lineTo(headR * 0.72, headY + headR * 0.82);
    ctx.lineTo(0, headY + headR * 1.02);
    ctx.lineTo(-headR * 0.72, headY + headR * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing Visor Slit + Fierce Glowing Eyes
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.moveTo(-headR * 0.62, headY - 2);
    ctx.lineTo(headR * 0.75, headY - 2);
    ctx.lineTo(headR * 0.6, headY + 3.2);
    ctx.lineTo(-headR * 0.5, headY + 3.2);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.shadowColor = spec.eyeColor;
    ctx.shadowBlur = 6;
    ctx.fillStyle = spec.eyeColor;
    ctx.beginPath();
    ctx.ellipse(-1.4, headY + 0.5, 2.2, 1.4, 0.15, 0, Math.PI * 2);
    ctx.ellipse(4.4, headY + 0.5, 2.2, 1.4, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Crest / Horns on Helmet
    if (hs === 'knight_helm') {
      ctx.fillStyle = spec.trim;
      ctx.beginPath();
      ctx.moveTo(-2, headY - headR);
      ctx.quadraticCurveTo(-5, headY - headR - 9, 3, headY - headR - 7);
      ctx.quadraticCurveTo(6, headY - headR - 3, 2, headY - headR);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (hs === 'horned_helm') {
      ctx.fillStyle = spec.trim;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * 5.5, headY - headR + 2);
        ctx.quadraticCurveTo(dir * 14, headY - headR - 3, dir * 12, headY - headR - 11);
        ctx.quadraticCurveTo(dir * 9, headY - headR - 2, dir * 3, headY - headR + 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (hs === 'flaming_skull') {
      // Flickering flame crown above skull
      const fl = Math.sin(time * 12) * 2;
      ctx.fillStyle = spec.eyeColor;
      ctx.beginPath();
      ctx.moveTo(-6, headY - headR + 2);
      ctx.quadraticCurveTo(-3, headY - headR - 10 + fl, 0, headY - headR - 4);
      ctx.quadraticCurveTo(3, headY - headR - 12 - fl, 6, headY - headR + 2);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Sculpted Chibi-Anime / Beast Head (with soft cheek-to-chin taper!)
    const faceG = ctx.createRadialGradient(2.5, headY - 3, 1.5, 0, headY + 1, headR + 1.5);
    faceG.addColorStop(0, spec.skin);
    faceG.addColorStop(0.75, spec.skin);
    faceG.addColorStop(1, 'rgba(15, 23, 42, 0.24)');

    ctx.fillStyle = spec.skin;
    ctx.beginPath();
    ctx.moveTo(-headR * 0.94, headY - 1);
    ctx.bezierCurveTo(-headR * 0.98, headY - headR * 1.05, headR * 0.98, headY - headR * 1.05, headR * 0.96, headY - 1);
    ctx.bezierCurveTo(headR * 0.92, headY + headR * 0.72, headR * 0.36, headY + headR * 1.02, 0.8, headY + headR * 1.0);
    ctx.bezierCurveTo(-headR * 0.45, headY + headR * 1.0, -headR * 0.92, headY + headR * 0.68, -headR * 0.94, headY - 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = faceG;
    ctx.fill();
    ctx.stroke();

    // Cute side ear (on back side of 3/4 face)
    if (!isBeastFace) {
      ctx.fillStyle = spec.skin;
      ctx.beginPath();
      ctx.ellipse(-headR + 0.5, headY + 0.5, 2.2, 2.8, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Beast Snout / Muzzle for Renekton, Nasus, Alistar, Wukong...
    if (spec.body === 'croc_beast' || spec.body === 'jackal') {
      ctx.fillStyle = spec.skin;
      ctx.beginPath();
      ctx.ellipse(headR * 0.68, headY + 2.2, 5.5, 3.6, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // White fangs for Renekton
      if (spec.body === 'croc_beast') {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(headR * 0.5, headY + 4.5);
        ctx.lineTo(headR * 0.65, headY + 6.5);
        ctx.lineTo(headR * 0.8, headY + 4.5);
        ctx.fill();
      }
      // Tall Anubis ears for Nasus
      if (spec.body === 'jackal') {
        ctx.fillStyle = spec.outfitPrimary;
        for (const dir of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(dir * 3, headY - headR + 2);
          ctx.lineTo(dir * 6, headY - headR - 11);
          ctx.lineTo(dir * 8, headY - headR + 3);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
    } else if (spec.body === 'minotaur') {
      // Bull nose & gold nose ring!
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.ellipse(2.5, headY + 4.2, 5.2, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(2.5, headY + 6.8, 2.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.45;
    }

    // Dark shadow under hood if hooded
    if (hs === 'hood') {
      ctx.fillStyle = 'rgba(7, 11, 22, 0.68)';
      ctx.beginPath();
      ctx.arc(0, headY - 2, headR - 0.5, Math.PI * 0.92, Math.PI * 2.08);
      ctx.closePath();
      ctx.fill();
    }

    // === D. EXPRESSIVE ANIME / CHIBI EYES, BROWS & MOUTH (3/4 Heroic View!) ===
    const eyeY = headY + 0.6;
    if (hs === 'blindfold') {
      // Lee Sin crimson/gold blindfold wrap + trailing ribbon
      ctx.fillStyle = spec.trim || '#ef4444';
      roundRectPath(ctx, -headR + 0.5, eyeY - 2.6, headR * 2 - 1, 4.8, 2);
      ctx.fill();
      ctx.stroke();
    } else if (hs === 'jhin_mask') {
      // Jhin iconic asymmetrical ivory opera mask
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(1.5, headY + 0.5, headR * 0.84, headR * 0.92, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(4.8, eyeY, 2.2, 1.5, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = spec.eyeColor;
      ctx.beginPath();
      ctx.arc(4.8, eyeY, 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(1.5, headY - headR * 0.7);
      ctx.lineTo(1.5, headY + headR * 0.75);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.45;
    } else if (hs === 'visor_shades' || ha === 'sunglasses') {
      // Cool neon cyber visor / sunglasses
      const vg = ctx.createLinearGradient(-5, eyeY - 2.5, 9, eyeY + 2.5);
      vg.addColorStop(0, '#0f172a');
      vg.addColorStop(0.5, spec.eyeColor);
      vg.addColorStop(1, '#ffffff');
      ctx.fillStyle = vg;
      roundRectPath(ctx, -4.5, eyeY - 2.5, 13.5, 4.6, 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // Glossy Cel-Shaded Anime Chibi Eyes with expressive eyebrows & dual sparkle highlights!
      const isFierce =
        spec.body === 'bruiser' ||
        spec.body === 'athletic' ||
        spec.body === 'croc_beast' ||
        spec.body === 'jackal' ||
        spec.body === 'minotaur' ||
        spec.body === 'colossus';
      const eyes = [
        { ex: -1.6, rx: 2.15, ry: 2.65, dir: -1 },
        { ex: 5.0, rx: 2.3, ry: 2.8, dir: 1 },
      ];
      for (const e of eyes) {
        // White sclera
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(e.ex, eyeY, e.rx, e.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        // Rich gradient iris (darker top shadow -> vibrant lower glow)
        const irisG = ctx.createLinearGradient(e.ex, eyeY - e.ry, e.ex, eyeY + e.ry);
        irisG.addColorStop(0, '#0f172a');
        irisG.addColorStop(0.35, spec.eyeColor);
        irisG.addColorStop(1, '#ffffff');
        ctx.fillStyle = irisG;
        ctx.beginPath();
        ctx.ellipse(e.ex + 0.35, eyeY + 0.25, e.rx * 0.8, e.ry * 0.84, 0, 0, Math.PI * 2);
        ctx.fill();
        // Deep pupil
        ctx.fillStyle = '#090d16';
        ctx.beginPath();
        ctx.ellipse(e.ex + 0.4, eyeY + 0.3, e.rx * 0.4, e.ry * 0.46, 0, 0, Math.PI * 2);
        ctx.fill();
        // Dual anime specular sparkles (big top-left + tiny bottom-right!)
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(e.ex - 0.35, eyeY - 0.95, 0.95, 0, Math.PI * 2);
        ctx.arc(e.ex + 0.95, eyeY + 1.0, 0.48, 0, Math.PI * 2);
        ctx.fill();
        // Crisp curved upper eyelash line
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.arc(e.ex, eyeY - 0.15, e.rx + 0.35, Math.PI * 1.1, Math.PI * 1.92);
        ctx.stroke();

        // Expressive Eyebrow (angled fierce for fighters/tanks, graceful arch for mages/performers!)
        ctx.strokeStyle = spec.hair === '#ffffff' || spec.hair === '#f8fafc' ? '#64748b' : INK;
        ctx.lineWidth = isFierce ? 1.4 : 1.05;
        ctx.beginPath();
        if (isFierce) {
          ctx.moveTo(e.ex - e.rx, eyeY - e.ry - (e.dir < 0 ? 1.5 : 0.4));
          ctx.lineTo(e.ex + e.rx, eyeY - e.ry - (e.dir < 0 ? 0.4 : 1.5));
        } else {
          ctx.moveTo(e.ex - e.rx * 0.85, eyeY - e.ry - 0.8);
          ctx.quadraticCurveTo(e.ex, eyeY - e.ry - 1.9, e.ex + e.rx * 0.85, eyeY - e.ry - 0.8);
        }
        ctx.stroke();
      }

      // Soft warm blush for slender / yordle champs
      if (spec.body === 'slender' || spec.body === 'yordle' || spec.body === 'floating') {
        ctx.fillStyle = 'rgba(251, 113, 133, 0.36)';
        ctx.beginPath();
        ctx.ellipse(-4.3, eyeY + 3.0, 2.0, 1.0, 0, 0, Math.PI * 2);
        ctx.ellipse(7.3, eyeY + 3.0, 2.0, 1.0, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Lower Face: Akali Ninja Mask OR Beard OR Crisp Mouth
    if (hs === 'akali_mask') {
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.moveTo(-headR * 0.75, eyeY + 2.8);
      ctx.lineTo(headR * 0.82, eyeY + 2.8);
      ctx.quadraticCurveTo(headR * 0.6, headY + headR, 0.8, headY + headR);
      ctx.quadraticCurveTo(-headR * 0.5, headY + headR, -headR * 0.75, eyeY + 2.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Neon K/DA tooth/stripe on mask
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-2, eyeY + 5.2);
      ctx.lineTo(5.5, eyeY + 5.2);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.45;
    } else if (hs === 'bald_beard') {
      ctx.fillStyle = spec.hair;
      ctx.beginPath();
      ctx.moveTo(-headR * 0.6, eyeY + 3.2);
      ctx.quadraticCurveTo(2, headY + headR + 5.5, headR * 0.75, eyeY + 3.2);
      ctx.quadraticCurveTo(2, eyeY + 5.5, -headR * 0.6, eyeY + 3.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (hs !== 'jhin_mask' && !isBeastFace) {
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(2.0, eyeY + 4.2, 2.0, 0.15, Math.PI - 0.2);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.45;
    }

    // === E. FRONT HAIR BANGS / HEADGEAR SILHOUETTE ===
    if (hs === 'spiky') {
      ctx.fillStyle = spec.hair;
      ctx.beginPath();
      ctx.moveTo(-headR - 1, headY - 1);
      ctx.lineTo(-headR - 3, headY - 8);
      ctx.lineTo(-headR * 0.55, headY - headR - 5);
      ctx.lineTo(-1, headY - headR - 2);
      ctx.lineTo(3, headY - headR - 6.5);
      ctx.lineTo(headR * 0.65, headY - headR - 1);
      ctx.lineTo(headR + 3, headY - 5);
      ctx.lineTo(headR - 1, headY - 1.5);
      ctx.lineTo(5, headY - 5);
      ctx.lineTo(2, headY - 1);
      ctx.lineTo(-2, headY - 5.5);
      ctx.lineTo(-6, headY - 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (hs === 'mohawk') {
      ctx.fillStyle = spec.hair;
      ctx.beginPath();
      ctx.moveTo(-3.5, headY - headR + 2);
      ctx.lineTo(-4.5, headY - headR - 8);
      ctx.lineTo(0, headY - headR - 5.5);
      ctx.lineTo(4, headY - headR - 9.5);
      ctx.lineTo(6, headY - headR + 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (hs === 'wizard_hat') {
      // Hair fringe + Wide-brimmed pointed wizard hat
      ctx.fillStyle = spec.hair;
      ctx.beginPath();
      ctx.arc(0, headY - 2, headR + 0.4, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = spec.outfitPrimary;
      ctx.beginPath();
      ctx.ellipse(0, headY - headR + 2.5, headR + 5.5, 3.6, -0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-headR * 0.9, headY - headR + 2);
      ctx.quadraticCurveTo(-5, headY - headR - 13, 4, headY - headR - 14);
      ctx.quadraticCurveTo(3, headY - headR - 7, headR * 0.85, headY - headR + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = spec.trim;
      ctx.fillRect(-headR * 0.72, headY - headR - 0.8, headR * 1.44, 2.5);
    } else if (hs === 'fedora') {
      ctx.fillStyle = spec.outfitPrimary;
      ctx.beginPath();
      ctx.ellipse(0, headY - headR + 2.5, headR + 4.8, 3.2, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      roundRectPath(ctx, -headR * 0.75, headY - headR - 6.5, headR * 1.5, 8.5, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = spec.trim;
      ctx.fillRect(-headR * 0.75, headY - headR - 0.5, headR * 1.5, 2.4);
    } else if (hs === 'scout_hat') {
      ctx.fillStyle = spec.outfitPrimary;
      ctx.beginPath();
      ctx.arc(0, headY - headR * 0.45, headR + 0.8, Math.PI * 0.95, Math.PI * 2.05);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Aviator goggles on forehead!
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(-2.5, headY - headR * 0.65, 3.1, 0, Math.PI * 2);
      ctx.arc(4.2, headY - headR * 0.65, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (hs !== 'bald_beard' && hs !== 'hood' && !isBeastFace) {
      // Classic sculpted Anime Bangs + Cheek-Framing Side Locks + Glossy Crown Shine!
      const hairGrad = ctx.createLinearGradient(0, headY - headR - 2, 0, headY + 4);
      if (champId === 'zoe') {
        // Zoe's gorgeous rainbow gradient hair!
        hairGrad.addColorStop(0, '#fb923c');
        hairGrad.addColorStop(0.5, '#f472b6');
        hairGrad.addColorStop(1, '#a855f7');
      } else {
        hairGrad.addColorStop(0, spec.hair);
        hairGrad.addColorStop(1, spec.hair);
      }

      // Soft cast shadow of bangs on forehead
      ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.beginPath();
      ctx.ellipse(0.5, headY - 2.2, headR * 0.85, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = hairGrad;
      ctx.beginPath();
      ctx.arc(0, headY - 1.5, headR + 1.25, Math.PI * 0.94, Math.PI * 2.06);
      // Right framing side-lock
      ctx.quadraticCurveTo(headR + 1.5, headY + 3.5, headR * 0.82, headY + 5.2);
      ctx.lineTo(headR * 0.62, headY - 3.6);
      // Tasseled anime bangs
      ctx.lineTo(headR * 0.25, headY - 0.6);
      ctx.lineTo(-headR * 0.12, headY - 4.4);
      ctx.lineTo(-headR * 0.52, headY - 0.5);
      // Left framing side-lock
      ctx.lineTo(-headR * 0.78, headY + 5.6);
      ctx.quadraticCurveTo(-headR - 1.6, headY + 3.0, -headR - 1.1, headY - 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glossy anime halo hair highlight!
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, headY - 2.4, headR * 0.72, Math.PI * 1.16, Math.PI * 1.74);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.35;
    }

    // Champion-specific iconic face/head signature marks!
    drawChampionSignatureHead(ctx, champId, headY, headR, time);

    // Top Crown / Headphones / Star Clip overlays
    if (hs === 'crown' || ha === 'crown_gem') {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(-6, headY - headR + 1);
      ctx.lineTo(-5, headY - headR - 6.5);
      ctx.lineTo(-1.5, headY - headR - 2.5);
      ctx.lineTo(0.5, headY - headR - 8);
      ctx.lineTo(2.5, headY - headR - 2.5);
      ctx.lineTo(6, headY - headR - 6.5);
      ctx.lineTo(6.5, headY - headR + 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    if (hs === 'headphones' || ha === 'headphones') {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, headY - 1, headR + 2.2, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
      ctx.fillStyle = '#e879f9';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(-headR - 1.2, headY, 2.5, 4.2, 0, 0, Math.PI * 2);
      ctx.ellipse(headR + 1.2, headY, 2.5, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (ha === 'star_clip') {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(-5, headY - headR * 0.55, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Renders a gorgeous, unmistakable, full-body smooth 2.5D sculpted champion character on the hex board!
 */
export function drawChampionCharacter(ctx: CanvasRenderingContext2D, opts: DrawChampionCharOpts) {
  const def = CHAMPIONS[opts.champId];
  if (!def) return;
  // Always preserve each champion's handcrafted vibrant signature palette from CHAMPION_VISUALS!
  const spec: ChampVisualSpec = getSpec(opts.champId);

  const costColor = COST_COLORS[def.cost] || '#94a3b8';
  const teamColor = opts.team === 'player' ? '#22c55e' : '#ef4444';
  const teamRgb = opts.team === 'player' ? '34, 197, 94' : '239, 68, 68';

  const starScale = opts.stars === 1 ? 1.12 : opts.stars === 2 ? 1.22 : 1.34;
  const hexScale = Math.max(0.95, Math.min(1.26, opts.hexRadius / 29));
  const isEpicBoss =
    opts.champId === 'pve_elder_dragon' ||
    opts.champId === 'pve_rift_herald' ||
    opts.champId === 'pve_baron_boss';
  const monsterScale = isEpicBoss
    ? 1.45
    : opts.champId === 'pve_krug' && opts.stars >= 2
    ? 1.14
    : opts.champId === 'pve_minion' || opts.champId === 'pve_minion_caster'
    ? 0.9
    : 1;
  const totalScale = starScale * hexScale * (spec.scale || 1) * monsterScale;

  const phaseOffset = (opts.champId.charCodeAt(0) % 9) * 0.7;
  const isScuttle = opts.champId === 'pve_scuttle';
  const isFloating = spec.body === 'floating' || spec.body === 'cat_book' || opts.champId === 'pve_elder_dragon';
  const moveHop = opts.isMoving ? -Math.abs(Math.sin(opts.time * 16 + phaseOffset)) * 5.8 : 0;
  const celebrateHop = opts.isCelebrating ? -Math.abs(Math.sin(opts.time * 10 + phaseOffset)) * 9.5 : 0;
  const idleBob = isScuttle
    ? -Math.abs(Math.sin(opts.time * 8.5 + phaseOffset)) * 6.5
    : opts.isMoving
    ? moveHop
    : opts.isCelebrating
    ? celebrateHop
    : Math.sin(opts.time * (isFloating ? 4.2 : 5.2) + phaseOffset) * (isFloating ? 3.2 : 1.5);
  // Crisp 3-phase attack motion: brief anticipation wind-up -> explosive lunge -> smooth recovery!
  const atkWave = opts.attackAnim > 0 ? Math.sin(opts.attackAnim * Math.PI * 4.5) : 0;
  const lungeX = opts.attackAnim > 0 ? atkWave * 14 * opts.facing : 0;
  const recoilX = opts.hitFlash > 0 ? -opts.facing * opts.hitFlash * 24 : 0;
  const castLift = opts.castAnim > 0 ? -Math.sin(opts.castAnim * Math.PI * 2.2) * 11 : 0;

  const baseX = opts.x + lungeX + recoilX;
  const baseY = opts.y + 9;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 1. Grounded Team Ring Pedestal & Contact Shadow
  const pedR = 19 * totalScale;
  const pedGrad = ctx.createRadialGradient(opts.x, baseY + 2, 2, opts.x, baseY + 2, pedR * 1.25);
  pedGrad.addColorStop(0, `rgba(${teamRgb}, 0.42)`);
  pedGrad.addColorStop(0.65, `rgba(${teamRgb}, 0.14)`);
  pedGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = pedGrad;
  ctx.beginPath();
  ctx.ellipse(opts.x, baseY + 2, pedR * 1.25, pedR * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(2, 6, 16, 0.6)';
  ctx.beginPath();
  ctx.ellipse(baseX, baseY + 2, pedR * 0.85, pedR * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp metallic team ring (gold when selected, prismatic for 7-cost!)
  ctx.strokeStyle = opts.isSelected ? '#fde047' : teamColor;
  ctx.lineWidth = opts.isSelected ? 2.4 : 1.6;
  ctx.beginPath();
  ctx.ellipse(opts.x, baseY + 2, pedR * 0.95, pedR * 0.36, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Cast / 3★ Radiant Aura Circle & Rotating Elemental Spell Rune Ring on Ground
  if (opts.castAnim > 0 || opts.stars === 3 || def.cost === 7) {
    const auraColor = opts.castAnim > 0 ? def.accentColor : def.cost === 7 ? '#e879f9' : '#facc15';
    ctx.strokeStyle = auraColor;
    ctx.lineWidth = opts.castAnim > 0 ? 2.6 : 1.5;
    ctx.beginPath();
    ctx.ellipse(
      baseX,
      baseY + 2,
      pedR * (opts.castAnim > 0 ? 1.38 : 1.1),
      pedR * (opts.castAnim > 0 ? 0.56 : 0.42),
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();

    // Orbiting elemental rune motes during active Spell Cast!
    if (opts.castAnim > 0) {
      ctx.save();
      ctx.fillStyle = auraColor;
      ctx.shadowColor = auraColor;
      ctx.shadowBlur = 10;
      for (let m = 0; m < 4; m++) {
        const ma = opts.time * 9 + (m * Math.PI * 2) / 4;
        ctx.beginPath();
        ctx.arc(
          baseX + Math.cos(ma) * pedR * 1.25,
          baseY - 14 * totalScale + Math.sin(ma) * 9 + castLift,
          3.2,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Footstep dust puff when a champion dashes/walks across hexes in combat!
  if (opts.isMoving) {
    ctx.save();
    ctx.globalAlpha = 0.48;
    ctx.fillStyle = '#e2e8f0';
    const dOff = (opts.time * 24) % 8;
    ctx.beginPath();
    ctx.arc(baseX - opts.facing * (8 + dOff), baseY + 3, 3.2, 0, Math.PI * 2);
    ctx.arc(baseX - opts.facing * (14 + dOff * 0.7), baseY + 1, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // === 2. AI 2D CHIBI GAME SPRITE (WITH LIVE2D BREATHING, WALKING, LUNGE, SLASH & CAST MOTION!) ===
  const chibiSprite = getLoadedChibiSprite(opts.champId);

  type CastMotionKind =
    | 'spin'
    | 'leap_slam'
    | 'dash_slash'
    | 'beam_channel'
    | 'volley'
    | 'music_aura'
    | 'sky_call'
    | 'shield_fortress';

  const getCastMotion = (): CastMotionKind => {
    const id = opts.champId;
    if (['garen', 'katarina', 'samira', 'smeech', 'lillia', 'wukong', 'olaf', 'darius', 'kayn', 'riven', 'briar'].includes(id)) return 'spin';
    if (['sett', 'mordekaiser', 'gnar', 'leesin', 'ksante', 'vi', 'jax', 'braum', 'zac', 'poppy', 'amumu', 'nunu', 'rell', 'sejuani', 'illaoi', 'kobuko', 'renekton', 'aatrox', 'yorick', 'baron_nashor', 'tibbers'].includes(id)) return 'leap_slam';
    if (['yasuo', 'yone', 'akali', 'akali_kda', 'akali_td', 'zed', 'viego', 'qiyana', 'ekko', 'fiora', 'irelia', 'talon', 'kassadin', 'pyke', 'khazix', 'evelynn'].includes(id)) return 'dash_slash';
    if (['lux', 'jhin', 'ezreal', 'lulu', 'lucian', 'velkoz', 'viktor', 'mel', 'malzahar', 'syndra', 'cassiopeia', 'brand', 'heimerdinger', 'twisted_fate', 'annie'].includes(id)) return 'beam_channel';
    if (['jinx', 'ashe', 'vayne', 'xayah', 'ziggs', 'kaisa', 'aphelios', 'caitlyn', 'miss_fortune', 'varus', 'tristana', 'twitch', 'zeri', 'draven', 'sivir', 'corki', 'smolder', 'yunara'].includes(id)) return 'volley';
    if (['sona', 'seraphine', 'ahri', 'bard', 'neeko', 'rakan', 'yuumi', 'milio', 'nami', 'janna', 'soraka', 'zoe', 'aurora', 'hwei', 'teemo'].includes(id)) return 'music_aura';
    if (['leona', 'karthus', 'aurelion', 'morgana', 'swain', 'thresh', 'lissandra', 'orianna', 'elise', 'taliyah', 'kayle', 'belveth', 'azir', 'veigar', 'sylas'].includes(id)) return 'sky_call';
    if (def.role.includes('Tank')) return 'shield_fortress';
    if (def.range >= 3) return def.skillDamageType === 'physical' ? 'volley' : 'beam_channel';
    return 'dash_slash';
  };

  ctx.save();
  if (chibiSprite && (chibiSprite.naturalWidth || chibiSprite.width) > 0) {
    // Anchor at the feet so squash-and-stretch breathing, walking hop & SKILL-SPECIFIC cast animations look alive!
    const breath = Math.sin(opts.time * 4.4 + phaseOffset);
    const atkTilt = opts.attackAnim > 0 ? atkWave * 0.28 : 0;
    const hitTilt = opts.hitFlash > 0 ? -opts.hitFlash * 0.32 : 0;
    const moveTilt = opts.isMoving ? 0.13 + Math.sin(opts.time * 16 + phaseOffset) * 0.08 : 0;
    const danceTilt = isScuttle || opts.isCelebrating ? Math.sin(opts.time * 9.5 + phaseOffset) * 0.16 : 0;
    const moveSquash = opts.isMoving ? Math.sin(opts.time * 16 + phaseOffset) * 0.05 : 0;
    const atkStretchX = opts.attackAnim > 0 ? 0.1 : 0;
    const atkSquashY = opts.attackAnim > 0 ? -0.06 : 0;

    // Skill-specific motion offsets when casting!
    const castProg = opts.castAnim > 0 ? Math.max(0, Math.min(1, 1 - opts.castAnim / 0.62)) : 0;
    const castKind = opts.castAnim > 0 ? getCastMotion() : null;
    const faceSign = opts.facing >= 0 ? 1 : -1;
    let castOffsetX = 0;
    let castOffsetY = 0;
    let castRot = 0;
    let castScaleX = 0;
    let castScaleY = 0;

    if (castKind === 'spin') {
      castRot = castProg * Math.PI * 4;
      castOffsetY = -Math.sin(castProg * Math.PI) * 10;
      castScaleX = 0.1;
      castScaleY = -0.04;
    } else if (castKind === 'leap_slam') {
      castOffsetY = -Math.sin(castProg * Math.PI) * 28;
      castOffsetX = Math.sin(castProg * Math.PI) * 10 * faceSign;
      castRot = (castProg < 0.5 ? -0.25 : 0.38) * Math.sin(castProg * Math.PI);
      castScaleX = castProg > 0.72 ? 0.22 : -0.06;
      castScaleY = castProg > 0.72 ? -0.16 : 0.14;
    } else if (castKind === 'dash_slash') {
      castOffsetX = Math.sin(castProg * Math.PI) * 22 * faceSign;
      castOffsetY = -Math.sin(castProg * Math.PI) * 6;
      castRot = Math.sin(castProg * Math.PI) * 0.34;
      castScaleX = 0.16;
      castScaleY = -0.08;
    } else if (castKind === 'beam_channel') {
      castOffsetX = -Math.sin(castProg * Math.PI) * 7 * faceSign;
      castOffsetY = -Math.sin(castProg * Math.PI) * 8;
      castRot = -Math.sin(castProg * Math.PI) * 0.18;
      castScaleX = -0.05;
      castScaleY = 0.12;
    } else if (castKind === 'volley') {
      const kick = Math.sin(castProg * Math.PI * 6);
      castOffsetX = -Math.abs(kick) * 7 * faceSign;
      castRot = -kick * 0.16;
      castScaleX = 0.08;
      castScaleY = -0.05;
    } else if (castKind === 'music_aura' || castKind === 'sky_call') {
      castOffsetY = -Math.sin(castProg * Math.PI) * 16;
      castRot = Math.sin(castProg * Math.PI * 3) * 0.1;
      castScaleX = 0.08;
      castScaleY = 0.12;
    } else if (castKind === 'shield_fortress') {
      const puff = Math.sin(castProg * Math.PI);
      castOffsetY = -puff * 5;
      castScaleX = puff * 0.2;
      castScaleY = puff * 0.18;
    }

    const scaleX = (1 - breath * 0.022 + atkStretchX - moveSquash + castScaleX) * faceSign;
    const scaleY = 1 + breath * 0.03 + atkSquashY + moveSquash + castScaleY;
    const drawSz = Math.round(58 * totalScale);

    // Ground summoning rune / impact shockwave / musical aura matching skill type!
    if (castKind) {
      ctx.save();
      const fxAlpha = Math.sin(castProg * Math.PI);
      ctx.globalAlpha = fxAlpha * 0.85;
      ctx.strokeStyle = def.accentColor;
      ctx.shadowColor = def.accentColor;
      ctx.shadowBlur = 14;
      if (castKind === 'spin') {
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(baseX, baseY - 12, drawSz * 0.65, drawSz * 0.26, 0, castRot, castRot + Math.PI * 1.4);
        ctx.stroke();
      } else if (castKind === 'sky_call' || castKind === 'music_aura') {
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(baseX, baseY + 3, drawSz * (0.42 + castProg * 0.35), drawSz * (0.16 + castProg * 0.14), 0, 0, Math.PI * 2);
        ctx.stroke();
        if (castKind === 'music_aura') {
          ctx.font = '800 13px "Be Vietnam Pro", sans-serif';
          ctx.fillStyle = '#fef08a';
          ctx.textAlign = 'center';
          for (let n = 0; n < 3; n++) {
            const na = opts.time * 6 + (n * Math.PI * 2) / 3;
            ctx.fillText(n === 1 ? '♫' : '♪', baseX + Math.cos(na) * 26, baseY - 26 - castProg * 14 + Math.sin(na) * 7);
          }
        }
      } else if (castKind === 'shield_fortress') {
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#67e8f9';
        ctx.beginPath();
        ctx.arc(baseX, baseY - 22, drawSz * (0.42 + castProg * 0.22), 0, Math.PI * 2);
        ctx.stroke();
      } else if (castKind === 'leap_slam' && castProg > 0.65) {
        const landT = (castProg - 0.65) / 0.35;
        ctx.lineWidth = 3.5 * (1 - landT);
        ctx.beginPath();
        ctx.ellipse(baseX, baseY + 4, 14 + landT * 36, 6 + landT * 14, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Neon afterimage ghost for dash_slash assassins/duelists!
    if (castKind === 'dash_slash' && castProg > 0.1 && castProg < 0.9) {
      ctx.save();
      ctx.globalAlpha = 0.38 * Math.sin(castProg * Math.PI);
      ctx.translate(baseX - 14 * faceSign, baseY + 5 + castOffsetY * 0.5);
      ctx.scale(scaleX, scaleY);
      ctx.drawImage(chibiSprite, -drawSz / 2, -drawSz, drawSz, drawSz);
      ctx.restore();
    }

    ctx.translate(
      baseX + castOffsetX,
      baseY + 5 + (isFloating || isScuttle || opts.isMoving || opts.isCelebrating ? idleBob : 0) + (castKind ? castOffsetY : castLift)
    );
    ctx.rotate((atkTilt + hitTilt + moveTilt + danceTilt + castRot) * faceSign);
    ctx.scale(scaleX, scaleY);

    if (opts.castAnim > 0 || opts.stars === 3 || def.cost === 7 || isEpicBoss) {
      ctx.shadowColor = opts.castAnim > 0 ? def.accentColor : isEpicBoss ? def.accentColor : def.cost === 7 ? '#e879f9' : '#facc15';
      ctx.shadowBlur = opts.castAnim > 0 ? 20 : isEpicBoss ? 14 : 10;
    }

    ctx.drawImage(chibiSprite, -drawSz / 2, -drawSz, drawSz, drawSz);

    // Forward muzzle / spell charge orb for beam_channel & volley casters!
    if (castKind === 'beam_channel' || castKind === 'volley') {
      ctx.save();
      const flashR = castKind === 'beam_channel' ? 11 + Math.sin(castProg * Math.PI) * 9 : 8 + Math.abs(Math.sin(castProg * Math.PI * 6)) * 7;
      const fg = ctx.createRadialGradient(drawSz * 0.34, -drawSz * 0.45, 1, drawSz * 0.34, -drawSz * 0.45, flashR);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.45, def.accentColor);
      fg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(drawSz * 0.34, -drawSz * 0.45, flashR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Crisp weapon slash arc flash on attack swings!
    if (opts.attackAnim > 0.05) {
      ctx.save();
      ctx.shadowColor = spec.weaponColor;
      ctx.shadowBlur = 12;
      ctx.globalAlpha = Math.min(0.88, opts.attackAnim * 2.4);
      ctx.strokeStyle = spec.weaponColor;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(drawSz * 0.22, -drawSz * 0.44, drawSz * 0.36, -1.1, 0.9);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(drawSz * 0.26, -drawSz * 0.44, drawSz * 0.36, -0.85, 0.65);
      ctx.stroke();
      ctx.restore();
    }

    // Impact flash glow when struck
    if (opts.hitFlash > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.6, opts.hitFlash * 2.4);
      const hg = ctx.createRadialGradient(0, -drawSz * 0.48, 2, 0, -drawSz * 0.48, drawSz * 0.42);
      hg.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
      hg.addColorStop(0.55, 'rgba(254, 240, 138, 0.42)');
      hg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(0, -drawSz * 0.48, drawSz * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else {
  // === FALLBACK: FULL-BODY SCULPTED CHIBI-HEROIC CHARACTER RIG (for summons or while PNG loads) ===
  ctx.translate(baseX, baseY - 6 + idleBob + castLift);
  ctx.scale(opts.facing * totalScale, totalScale);

  const drewSpecial = drawSpecialCreatureBody(ctx, spec, opts.time, opts.attackAnim, opts.castAnim);

  if (!drewSpecial) {
    // 2A. Back Accessories (Wings, 9 Fox Tails, Capes, Spider Legs, Etwahl, Orbs...)
    drawBackLayer(ctx, spec, opts.time, opts.castAnim);

    const isYordle = spec.body === 'yordle';
    const isBruiser =
      spec.body === 'bruiser' ||
      spec.body === 'croc_beast' ||
      spec.body === 'jackal' ||
      spec.body === 'minotaur' ||
      spec.body === 'colossus';
    const isSlender = spec.body === 'slender' || spec.body === 'floating' || spec.body === 'spider_queen';

    const bodyW = isBruiser ? 18.5 : isYordle ? 12.5 : isSlender ? 12.2 : 14.5;
    const bodyH = isYordle ? 11.5 : isBruiser ? 17 : 15.5;
    const headR = isYordle ? 10.2 : isBruiser ? 8.8 : 9.2;
    const torsoTop = isYordle ? -13.5 : -18.5;
    const headY = torsoTop - headR - 0.4;

    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 2B. Heroic Combat Stance Legs & Armored Boots (or flowing gown/robe)
    const stride = opts.attackAnim > 0 ? 3.5 : Math.sin(opts.time * 6 + phaseOffset) * 1.4;
    if (spec.body === 'floating') {
      const robeG = ctx.createLinearGradient(0, torsoTop + 5, 0, 10);
      robeG.addColorStop(0, spec.outfitPrimary);
      robeG.addColorStop(1, spec.outfitSecondary);
      ctx.fillStyle = robeG;
      ctx.beginPath();
      ctx.moveTo(-bodyW * 0.52, torsoTop + bodyH - 4);
      ctx.lineTo(bodyW * 0.52, torsoTop + bodyH - 4);
      ctx.quadraticCurveTo(bodyW * 0.85, 5, bodyW * 0.52, 9.5);
      ctx.quadraticCurveTo(0, 6.5, -bodyW * 0.52, 9.5);
      ctx.quadraticCurveTo(-bodyW * 0.85, 5, -bodyW * 0.52, torsoTop + bodyH - 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = spec.trim;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-bodyW * 0.45, 7.5);
      ctx.quadraticCurveTo(0, 5.2, bodyW * 0.45, 7.5);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.45;
    } else {
      const legW = isBruiser ? 5.6 : 4.2;
      const legH = isYordle ? 7.4 : 10.2;
      const hipY = torsoTop + bodyH - 2.5;
      // Sculpted Tapered Combat Stance Legs (thigh -> armored knee -> tapered boot!)
      const drawSculptedLeg = (lx: number, primary: boolean) => {
        ctx.fillStyle = primary ? spec.outfitPrimary : spec.outfitSecondary;
        ctx.beginPath();
        ctx.moveTo(lx - legW * 0.52, hipY);
        ctx.lineTo(lx + legW * 0.52, hipY);
        ctx.lineTo(lx + legW * 0.44, hipY + legH * 0.85);
        ctx.lineTo(lx + legW * 0.62, hipY + legH);
        ctx.lineTo(lx - legW * 0.46, hipY + legH);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Metallic boot cuff / knee guard
        ctx.fillStyle = spec.trim;
        ctx.fillRect(lx - legW * 0.45, hipY + legH * 0.48, legW * 0.92, 2.0);
      };
      drawSculptedLeg(-bodyW * 0.34 - stride * 0.45, false);
      drawSculptedLeg(bodyW * 0.34 + stride * 0.45, true);
    }

    // 2C. Back Arm + Gauntlet
    ctx.fillStyle = spec.outfitSecondary;
    roundRectPath(ctx, -bodyW / 2 - 4.2, torsoTop + 1.5, 4.6, 10, 2.2);
    ctx.fill();
    ctx.stroke();

    // 2D. Sculpted Tapered Torso / Concert Dress / Heroic Chestplate
    const tg = ctx.createLinearGradient(-bodyW / 2, torsoTop, bodyW / 2, torsoTop + bodyH);
    tg.addColorStop(0, spec.outfitPrimary);
    tg.addColorStop(0.7, spec.outfitSecondary);
    tg.addColorStop(1, '#0f172a');
    ctx.fillStyle = tg;

    if (isSlender) {
      // Sleek flared battle dress / popstar jacket silhouette
      ctx.beginPath();
      ctx.moveTo(-bodyW * 0.52, torsoTop + 1);
      ctx.lineTo(bodyW * 0.52, torsoTop + 1);
      ctx.quadraticCurveTo(bodyW * 0.42, torsoTop + bodyH * 0.52, bodyW * 0.72, torsoTop + bodyH + 1);
      ctx.quadraticCurveTo(0, torsoTop + bodyH + 3, -bodyW * 0.72, torsoTop + bodyH + 1);
      ctx.quadraticCurveTo(-bodyW * 0.42, torsoTop + bodyH * 0.52, -bodyW * 0.52, torsoTop + 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (isBruiser) {
      // Broad heroic V-taper armored torso
      ctx.beginPath();
      ctx.moveTo(-bodyW * 0.6, torsoTop + 1);
      ctx.lineTo(bodyW * 0.6, torsoTop + 1);
      ctx.lineTo(bodyW * 0.44, torsoTop + bodyH);
      ctx.lineTo(-bodyW * 0.44, torsoTop + bodyH);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Athletic sculpted tunic / jacket
      ctx.beginPath();
      ctx.moveTo(-bodyW * 0.54, torsoTop + 1);
      ctx.lineTo(bodyW * 0.54, torsoTop + 1);
      ctx.lineTo(bodyW * 0.48, torsoTop + bodyH);
      ctx.lineTo(-bodyW * 0.48, torsoTop + bodyH);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Center Chest Crest / Belt Buckle / Collar Accent
    ctx.fillStyle = spec.trim;
    ctx.fillRect(-bodyW * 0.44, torsoTop + bodyH - 4.2, bodyW * 0.88, 2.4);
    ctx.beginPath();
    ctx.moveTo(0.5, torsoTop + 2.5);
    ctx.lineTo(3.8, torsoTop + 6.2);
    ctx.lineTo(0.5, torsoTop + 10);
    ctx.lineTo(-2.8, torsoTop + 6.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Broad Bruiser Pauldrons (Garen, Sett, Braum, Mordekaiser, Olaf, Leona...)
    if (isBruiser) {
      for (const dir of [-1, 1]) {
        const pg = ctx.createRadialGradient(dir * (bodyW / 2), torsoTop + 1, 1, dir * (bodyW / 2 + 1), torsoTop + 3, 6.5);
        pg.addColorStop(0, '#f8fafc');
        pg.addColorStop(0.4, spec.outfitPrimary);
        pg.addColorStop(1, spec.outfitSecondary);
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.ellipse(dir * (bodyW / 2 + 1.5), torsoTop + 3, 6.2, 5.2, dir * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = spec.trim;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(dir * (bodyW / 2 + 1.5), torsoTop + 2.5, 3.4, -2.5, -0.5);
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.45;
      }
    }

    // Crisp rim-light highlight along torso shoulder & chest edge
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-bodyW * 0.44, torsoTop + 2.2);
    ctx.lineTo(bodyW * 0.44, torsoTop + 2.2);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;

    // Champion-specific iconic body/shoulder/aura signature details!
    drawChampionSignatureBody(ctx, opts.champId, torsoTop, bodyW, bodyH, opts.time);

    // Neck with soft chin cast shadow connecting torso to sculpted head
    ctx.fillStyle = spec.skin;
    ctx.fillRect(-2.4, torsoTop - 2.6, 4.8, 4.4);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.fillRect(-2.4, torsoTop - 2.6, 4.8, 1.8);

    // 2E-2I. SCULPTED CHIBI-HEROIC HEAD, ANIME EYES, 24 HAIRSTYLES & SIGNATURE TRAITS!
    drawSculptedChampionHead(ctx, opts.champId, spec, headY, headR, opts.time);

    // 2J. Front Arm & Iconic Held Weapon!
    ctx.fillStyle = spec.outfitPrimary;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    roundRectPath(ctx, bodyW / 2 - 1.2, torsoTop + 2, 5, 9.5, 2.2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.scale(1.12, 1.12);
    drawIconicWeapon(ctx, spec.weapon, spec.weaponColor, spec.trim, opts.attackAnim, opts.castAnim, opts.time);
    ctx.restore();

    // Crisp animated slash arc flash on attack swings!
    if (opts.attackAnim > 0.05) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.85, opts.attackAnim * 2.2);
      ctx.strokeStyle = spec.weaponColor;
      ctx.shadowColor = spec.weaponColor;
      ctx.shadowBlur = 10;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(9, -10, 18, -1.1, 0.9);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(11, -10, 18, -0.85, 0.65);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Crisp hit impact glow without bleeding onto arena floor
  if (opts.hitFlash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.65, opts.hitFlash * 2.5);
    const hg = ctx.createRadialGradient(0, -16, 2, 0, -16, 24);
    hg.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
    hg.addColorStop(0.55, 'rgba(254, 240, 138, 0.45)');
    hg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(0, -16, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  } // End AI Chibi Sprite vs Procedural Fallback

  ctx.restore(); // End Character Rig transform

  // === 3. SHIELD DOME, STAR SPARKLES, STUN STARS ===
  const charCenterY = baseY - 22 * totalScale + idleBob + castLift;

  if (opts.shield > 0) {
    const sr = 23 * totalScale;
    const dg = ctx.createRadialGradient(baseX, charCenterY, sr * 0.4, baseX, charCenterY, sr);
    dg.addColorStop(0, 'rgba(186, 230, 253, 0.04)');
    dg.addColorStop(1, 'rgba(186, 230, 253, 0.36)');
    ctx.fillStyle = dg;
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(baseX, charCenterY, sr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (opts.stars >= 2) {
    const cnt = opts.stars === 3 ? 3 : 2;
    ctx.fillStyle = opts.stars === 3 ? '#fef08a' : '#e2e8f0';
    for (let s = 0; s < cnt; s++) {
      const ang = opts.time * 2.8 + (s * Math.PI * 2) / cnt;
      ctx.beginPath();
      ctx.arc(
        baseX + Math.cos(ang) * (22 * totalScale),
        charCenterY + Math.sin(ang) * 8,
        opts.stars === 3 ? 2.2 : 1.5,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  if (opts.stunned) {
    ctx.fillStyle = '#fde047';
    const topY = baseY - 52 * totalScale;
    for (let i = 0; i < 3; i++) {
      const a = opts.time * 6.5 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(baseX + Math.cos(a) * 14, topY + Math.sin(a) * 3.5, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // === 4. AUTHENTIC SEGMENTED TFT HP + SHIELD + MANA BAR (or compact bench star/items) ===
  const starColor = opts.stars === 3 ? '#facc15' : opts.stars === 2 ? '#e2e8f0' : '#d97706';

  if (opts.compactBench) {
    // Bench standing Chibi: crisp star pill + equipped items above head, zero HP bar clutter!
    const badgeY = Math.round(baseY - 56 * totalScale + idleBob * 0.35);
    const hasItems = opts.items.length > 0;
    const isz = 12;
    const gap = 2;
    const itemsW = hasItems ? opts.items.length * isz + (opts.items.length - 1) * gap + 4 : 0;
    const pillW = 20;
    const startX = baseX - (pillW + itemsW) / 2;

    roundRectPath(ctx, startX, badgeY, pillW, 12, 3.5);
    ctx.fillStyle = 'rgba(7, 11, 20, 0.92)';
    ctx.fill();
    ctx.strokeStyle = starColor;
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.fillStyle = starColor;
    ctx.font = '800 8.5px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${opts.stars}★`, startX + pillW / 2, badgeY + 6.2);

    if (hasItems) {
      opts.items.forEach((it, idx) => {
        const itDef = ITEMS[it];
        const ix = Math.round(startX + pillW + 4 + idx * (isz + gap));
        ctx.save();
        roundRectPath(ctx, ix, badgeY, isz, isz, 2.5);
        ctx.fillStyle = '#090d16';
        ctx.fill();
        const itImg = getLoadedItemImage(it);
        if (itImg) {
          ctx.save();
          roundRectPath(ctx, ix + 1, badgeY + 1, isz - 2, isz - 2, 2);
          ctx.clip();
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(itImg, ix + 1, badgeY + 1, isz - 2, isz - 2);
          ctx.restore();
        } else {
          ctx.fillStyle = itDef ? itDef.color : '#cbd5e1';
          ctx.fillRect(ix + 2, badgeY + 2, isz - 4, isz - 4);
        }
        roundRectPath(ctx, ix, badgeY, isz, isz, 2.5);
        ctx.strokeStyle = itDef ? itDef.color : '#94a3b8';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      });
    }
  } else {
  const barW = Math.round(48 * Math.max(0.95, Math.min(1.2, totalScale)));
  const barX = Math.round(baseX - barW / 2);
  // Lift HP/Mana bar cleanly above chibi head/ears/hat + equipped items!
  const itemRowGap = opts.items.length > 0 ? 16 : 0;
  const barY = Math.round(baseY - 59 * totalScale - itemRowGap + idleBob * 0.4);

  // Star Badge
  roundRectPath(ctx, barX - 14, barY - 1.5, 13, 12, 3);
  ctx.fillStyle = '#090d16';
  ctx.fill();
  ctx.strokeStyle = starColor;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = starColor;
  ctx.font = '700 9px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${opts.stars}★`, barX - 7.5, barY + 4.8);

  // Bar Housing
  roundRectPath(ctx, barX - 1, barY - 1, barW + 2, 11, 2.5);
  ctx.fillStyle = 'rgba(7, 11, 20, 0.94)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.38)';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  const totalPool = Math.max(opts.maxHp, opts.hp + opts.shield);
  const hpW = Math.max(0, Math.round((opts.hp / totalPool) * barW));
  const shieldW = Math.max(0, Math.round((opts.shield / totalPool) * barW));

  const hpGrad = ctx.createLinearGradient(barX, barY, barX, barY + 6);
  if (opts.team === 'player') {
    hpGrad.addColorStop(0, '#4ade80');
    hpGrad.addColorStop(1, '#16a34a');
  } else {
    hpGrad.addColorStop(0, '#f87171');
    hpGrad.addColorStop(1, '#dc2626');
  }
  ctx.fillStyle = hpGrad;
  ctx.fillRect(barX, barY, hpW, 5.5);

  if (shieldW > 0) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(barX + hpW, barY, Math.min(barW - hpW, shieldW), 5.5);
  }

  // TFT 250-HP tick marks
  const tickStep = Math.max(250, Math.ceil(totalPool / 8 / 100) * 100);
  ctx.fillStyle = 'rgba(7, 11, 20, 0.55)';
  for (let v = tickStep; v < totalPool; v += tickStep) {
    const tx = barX + Math.round((v / totalPool) * barW);
    ctx.fillRect(tx, barY, 1, 5.5);
  }

  // Mana Bar
  const manaPct = opts.maxMana > 0 ? Math.min(1, opts.mana / opts.maxMana) : 0;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(barX, barY + 6.2, barW, 3);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(barX, barY + 6.2, Math.round(manaPct * barW), 3);

  // Equipped Items with OFFICIAL RIOT ICONS positioned RIGHT BELOW HP & Mana Bar and ABOVE Champion's Head!
  if (opts.items.length > 0) {
    const isz = 13.5;
    const gap = 2;
    const tw = opts.items.length * isz + (opts.items.length - 1) * gap;
    const ix0 = baseX - tw / 2;
    const iy = barY + 11.5;
    opts.items.forEach((it, idx) => {
      const itDef = ITEMS[it];
      const ix = Math.round(ix0 + idx * (isz + gap));
      ctx.save();
      roundRectPath(ctx, ix, iy, isz, isz, 2.5);
      ctx.fillStyle = '#090d16';
      ctx.fill();
      const itImg = getLoadedItemImage(it);
      if (itImg) {
        ctx.save();
        roundRectPath(ctx, ix + 1, iy + 1, isz - 2, isz - 2, 2);
        ctx.clip();
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(itImg, ix + 1, iy + 1, isz - 2, isz - 2);
        ctx.restore();
      } else {
        ctx.fillStyle = itDef ? itDef.color : '#cbd5e1';
        ctx.fillRect(ix + 2.5, iy + 2.5, isz - 5, isz - 5);
      }
      roundRectPath(ctx, ix, iy, isz, isz, 2.5);
      ctx.strokeStyle = itDef ? itDef.color : '#94a3b8';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    });
  }
  } // End compactBench vs combat HP/Mana bar

  // Sleek Name Plate under pedestal during Prep
  if (opts.showName) {
    const ny = opts.compactBench ? baseY + 9 : baseY + 14;
    const shortName = def.name.length > 10 ? def.name.slice(0, 9) + '.' : def.name;
    ctx.font = '700 9.5px "Be Vietnam Pro", sans-serif';
    const nw = Math.max(46, ctx.measureText(shortName).width + 12);
    roundRectPath(ctx, baseX - nw / 2, ny - 6.5, nw, 13, 6);
    ctx.fillStyle = 'rgba(7, 11, 22, 0.88)';
    ctx.fill();
    ctx.strokeStyle = costColor + '99';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(shortName, baseX, ny + 0.5);
  }

  ctx.restore();
}

/**
 * Renders a cute, expressive, full-body 2.5D Little Legend (Pengu, Choncc, Ao Shin, K/DA Chibi Ahri)
 * with smooth walking cycle, flapping wings/tails, directional facing, and celebration bounces!
 */
export function drawTacticianCharacter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  tacticianId: TacticianId,
  label: string,
  hp: number | undefined,
  isPlayer: boolean,
  isCelebrating = false,
  facing = 1,
  isMoving = false
) {
  const walkPhase = time * 12.5;
  const walkHop = isMoving ? -Math.abs(Math.sin(walkPhase)) * 5.8 : 0;
  const walkTilt = isMoving ? Math.sin(walkPhase) * 0.09 : 0;
  const idleBob = isCelebrating
    ? -Math.abs(Math.sin(time * 9)) * 8
    : isMoving
    ? 0
    : Math.sin(time * 3.8) * 2.4;
  const bob = idleBob + walkHop;
  const stride = isMoving ? Math.sin(walkPhase) * 4.5 : 0;
  const themeColor = isPlayer ? '#4ade80' : '#f87171';

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Soft glowing arena ground aura + contact shadow
  const auraGrad = ctx.createRadialGradient(x, y + 15, 2, x, y + 15, 22);
  auraGrad.addColorStop(0, isPlayer ? 'rgba(74, 222, 128, 0.34)' : 'rgba(248, 113, 113, 0.32)');
  auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = auraGrad;
  ctx.beginPath();
  ctx.ellipse(x, y + 15, 22, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const shadowScale = Math.max(0.7, 1 + bob * 0.025);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
  ctx.beginPath();
  ctx.ellipse(x, y + 15.5, 17 * shadowScale, 6.2 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // === TRANSPARENT 2D CHIBI LITTLE LEGEND SPRITE WITH LIVELY WALKING, SQUASH-STRETCH & CELEBRATION! ===
  const tactSprite = getLoadedTacticianImage(tacticianId);
  if (tactSprite && (tactSprite.naturalWidth || tactSprite.width) > 0) {
    const breath = Math.sin(time * 4.2);
    const runSquash = isMoving ? Math.sin(walkPhase) * 0.07 : 0;
    const celTilt = isCelebrating ? Math.sin(time * 10) * 0.16 : 0;
    const sx = (1 - breath * 0.025 - runSquash) * (facing >= 0 ? 1 : -1);
    const sy = 1 + breath * 0.032 + runSquash + (isCelebrating ? 0.06 : 0);
    const sz = 62;

    ctx.save();
    ctx.translate(x, y + 17 + bob);
    ctx.rotate((walkTilt + celTilt) * (facing >= 0 ? 1 : -1));
    ctx.scale(sx, sy);
    if (isCelebrating) {
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 14;
    }
    ctx.drawImage(tactSprite, -sz / 2, -sz, sz, sz);
    ctx.restore();

    // Floating celebration musical notes & stars during round victory!
    if (isCelebrating) {
      ctx.save();
      ctx.font = '800 13px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      const symbols = ['♪', '★', '♫'];
      symbols.forEach((sym, idx) => {
        const p = (time * 1.4 + idx * 0.33) % 1;
        ctx.globalAlpha = 1 - p;
        ctx.fillStyle = idx === 1 ? '#fde047' : '#38bdf8';
        ctx.fillText(sym, x + (idx - 1) * 18 + Math.sin(time * 6 + idx) * 4, y - 22 - p * 26);
      });
      ctx.restore();
    }

    // Floating Name + HP Pill above Chibi Tactician
    const plateText = hp !== undefined ? `${label.slice(0, 10)} · ${hp}❤` : label.slice(0, 11);
    ctx.font = '700 10px "Be Vietnam Pro", sans-serif';
    const tw = Math.max(58, Math.min(116, ctx.measureText(plateText).width + 14));
    const px = x - tw / 2;
    const py = y - 54 + bob * 0.4;

    roundRectPath(ctx, px, py, tw, 16, 8);
    ctx.fillStyle = 'rgba(7, 11, 22, 0.9)';
    ctx.fill();
    ctx.strokeStyle = themeColor;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(plateText, x, py + 8.5);

    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(x, y + 8 + bob);
  ctx.scale(facing >= 0 ? 1 : -1, 1);
  ctx.rotate(walkTilt);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.45;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (tacticianId === 'pengu') {
    // === FEATHERKNIGHT PENGU ===
    const wingFlap = Math.sin(time * (isMoving ? 14 : 5)) * 0.28;
    const capeSway = Math.sin(time * 6) * 2.5 + (isMoving ? -4 : 0);

    // Flowing royal-blue knight cape behind
    const capeGrad = ctx.createLinearGradient(-14, -18, -6, 6);
    capeGrad.addColorStop(0, '#2563eb');
    capeGrad.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = capeGrad;
    ctx.beginPath();
    ctx.moveTo(-4, -16);
    ctx.quadraticCurveTo(-17 + capeSway, -6, -15 + capeSway, 7);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cute alternating orange webbed feet
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.ellipse(-5 - stride * 0.7, 6.5, 4.8, 2.7, -0.1, 0, Math.PI * 2);
    ctx.ellipse(5 + stride * 0.7, 6.5, 4.8, 2.7, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Plump gradient penguin body
    const bodyGrad = ctx.createRadialGradient(-2, -16, 2, 0, -9, 15);
    bodyGrad.addColorStop(0, '#7dd3fc');
    bodyGrad.addColorStop(0.55, '#0ea5e9');
    bodyGrad.addColorStop(1, '#0369a1');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, -9, 12.5, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Fluffy snowy-white belly & face mask
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(1.5, -6.5, 8.8, 10.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Back & front flapping flipper wings
    ctx.save();
    ctx.translate(-9.5, -10);
    ctx.rotate(0.45 + wingFlap);
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.ellipse(-2, 4, 3.6, 7.2, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(9.5, -10);
    ctx.rotate(-0.45 - wingFlap);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(2, 4, 3.6, 7.2, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Golden Knight Breastplate Collar
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.ellipse(0.5, -10.5, 9.5, 2.6, 0, 0, Math.PI);
    ctx.fill();
    ctx.stroke();

    // Expressive glossy chibi eyes + rosy cheeks + cute orange beak
    for (const ex of [-2.4, 5.2]) {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(ex, -15.2, 2.2, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 0.6, -16.1, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(251, 113, 133, 0.62)';
    ctx.beginPath();
    ctx.ellipse(-5.2, -13, 2.3, 1.3, 0, 0, Math.PI * 2);
    ctx.ellipse(7.6, -13, 2.3, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(0.2, -14.2);
    ctx.lineTo(6.2, -12.8);
    ctx.lineTo(0.2, -11.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gleaming Golden Knight Helmet + Ruby Feather Plume
    const helmGrad = ctx.createLinearGradient(-10, -28, 10, -18);
    helmGrad.addColorStop(0, '#fef08a');
    helmGrad.addColorStop(0.55, '#facc15');
    helmGrad.addColorStop(1, '#b45309');
    ctx.fillStyle = helmGrad;
    ctx.beginPath();
    ctx.arc(0, -18.5, 11.2, Math.PI * 1.04, -0.04);
    ctx.quadraticCurveTo(0, -16.5, -11, -18.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Red knight plume
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(-1, -29);
    ctx.quadraticCurveTo(-7, -38, 2, -37);
    ctx.quadraticCurveTo(7, -35, 3, -29);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Miniature gleaming knight sword in flipper
    drawIconicWeapon(ctx, 'katana', '#fde047', '#facc15', isCelebrating ? 0.5 : 0, 0, time);
  } else if (tacticianId === 'choncc') {
    // === CHONCC (CUTE CHUBBY BABY DJ DRAGON) ===
    const tailWag = Math.sin(time * (isMoving ? 15 : 6)) * 3.5;

    // Wagging chunky dragon tail behind
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.moveTo(-9, 1);
    ctx.quadraticCurveTo(-20, 2 + tailWag, -22, -6 + tailWag);
    ctx.quadraticCurveTo(-15, -4 + tailWag * 0.5, -9, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tiny cute fluttering baby dragon wings
    const wFlap = Math.sin(time * 10) * 0.22;
    ctx.save();
    ctx.translate(-9, -12);
    ctx.rotate(-0.2 + wFlap);
    ctx.fillStyle = '#6ee7b7';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-10, -7);
    ctx.lineTo(-7, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Stubby alternating dragon feet
    ctx.fillStyle = '#059669';
    roundRectPath(ctx, -10 - stride * 0.6, 2, 7, 6.5, 3);
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, 3 + stride * 0.6, 2, 7, 6.5, 3);
    ctx.fill();
    ctx.stroke();

    // Chubby round mint-green gradient body
    const chGrad = ctx.createRadialGradient(-2, -14, 3, 0, -7, 17);
    chGrad.addColorStop(0, '#6ee7b7');
    chGrad.addColorStop(0.6, '#10b981');
    chGrad.addColorStop(1, '#047857');
    ctx.fillStyle = chGrad;
    ctx.beginPath();
    ctx.ellipse(0, -8, 15.5, 13.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cream-gold ribbed chubby belly
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.ellipse(1.5, -4.5, 10.5, 8.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1;
    for (const ry of [-7, -3.5, 0]) {
      ctx.beginPath();
      ctx.moveTo(-6, ry);
      ctx.quadraticCurveTo(1.5, ry + 1.5, 9, ry);
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;

    // Cute curved golden dragon horns
    ctx.fillStyle = '#facc15';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 5, -20);
      ctx.quadraticCurveTo(dir * 12, -26, dir * 8.5, -29.5);
      ctx.quadraticCurveTo(dir * 5, -24, dir * 1.5, -21);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Happy blushing cheeks & cute wide smile
    ctx.fillStyle = 'rgba(251, 113, 133, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-6.5, -11.5, 2.6, 1.5, 0, 0, Math.PI * 2);
    ctx.ellipse(8.5, -11.5, 2.6, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#064e3b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(1.5, -11.5, 4.2, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;

    // Gleaming DJ Visor with cyan neon glint
    const visorGrad = ctx.createLinearGradient(-10, -18, 12, -13);
    visorGrad.addColorStop(0, '#facc15');
    visorGrad.addColorStop(0.5, '#38bdf8');
    visorGrad.addColorStop(1, '#f472b6');
    ctx.fillStyle = visorGrad;
    roundRectPath(ctx, -9, -18.5, 19.5, 5.8, 2.8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(-5, -17.3, 7, 1.5);

    // Golden drumsticks tapping happily!
    const tap = Math.sin(time * 11) * 0.25;
    ctx.save();
    ctx.translate(10, -7);
    ctx.rotate(tap);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(8, -6);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(8.5, -6.5, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (tacticianId === 'aoshin') {
    // === AO SHIN (FLOATING CELESTIAL STORM DRAGON) ===
    const wave = Math.sin(time * 5.2) * 3.5;

    // Sinuous glowing sapphire tail curving gracefully
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(-6, -2);
    ctx.bezierCurveTo(-18, 4 + wave, -23, -10 - wave * 0.6, -15, -22 + wave * 0.4);
    ctx.stroke();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;

    // Orbiting mini lightning storm orb
    const orbA = time * 4;
    const ox = Math.cos(orbA) * 16;
    const oy = -15 + Math.sin(orbA) * 6;
    const og = ctx.createRadialGradient(ox, oy, 1, ox, oy, 5.5);
    og.addColorStop(0, '#ffffff');
    og.addColorStop(0.5, '#38bdf8');
    og.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = og;
    ctx.beginPath();
    ctx.arc(ox, oy, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Sleek celestial sapphire dragon body
    const aoGrad = ctx.createRadialGradient(0, -16, 2, 0, -11, 14);
    aoGrad.addColorStop(0, '#60a5fa');
    aoGrad.addColorStop(0.6, '#2563eb');
    aoGrad.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = aoGrad;
    ctx.beginPath();
    ctx.ellipse(0, -12, 11.5, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Fluffy golden-cream celestial cloud mane collar
    ctx.fillStyle = '#fef9c3';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(i * 4.4, -7 + Math.abs(i) * 0.9, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Majestic branched golden dragon antlers
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.4;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 4, -22);
      ctx.lineTo(dir * 10, -32);
      ctx.moveTo(dir * 7.5, -27.5);
      ctx.lineTo(dir * 13, -29);
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.45;

    // Glowing cyan storm eyes & electric whiskers
    for (const ex of [-3.2, 4.4]) {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(ex, -16.5, 2.4, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#67e8f9';
      ctx.beginPath();
      ctx.arc(ex, -16.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(6, -13);
    ctx.quadraticCurveTo(13, -15 + wave * 0.4, 16, -11);
    ctx.moveTo(-6, -13);
    ctx.quadraticCurveTo(-13, -15 - wave * 0.4, -16, -11);
    ctx.stroke();
  } else {
    // === K/DA CHIBI AHRI ===
    // 5 lush swaying crystal fox tails fanning behind!
    for (let i = -2; i <= 2; i++) {
      const ang = -Math.PI / 2 + i * 0.36 + Math.sin(time * 4 + i) * 0.1;
      ctx.save();
      ctx.translate(-3, -6);
      ctx.rotate(ang);
      const tg = ctx.createLinearGradient(0, 0, 0, -23);
      tg.addColorStop(0, '#f8fafc');
      tg.addColorStop(0.55, '#bae6fd');
      tg.addColorStop(1, '#f472b6');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-5.2, -12, 0, -22);
      ctx.quadraticCurveTo(5.2, -12, 0, 0);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Cute alternating boots
    ctx.fillStyle = '#1e1b4b';
    roundRectPath(ctx, -5.5 - stride * 0.6, 0, 4.4, 6.5, 2);
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, 1.2 + stride * 0.6, 0, 4.4, 6.5, 2);
    ctx.fill();
    ctx.stroke();

    // Stylish K/DA purple-gold popstar dress
    const drGrad = ctx.createLinearGradient(0, -14, 0, 2);
    drGrad.addColorStop(0, '#4f46e5');
    drGrad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = drGrad;
    ctx.beginPath();
    ctx.moveTo(-5.5, -13);
    ctx.lineTo(5.5, -13);
    ctx.lineTo(8.5, 1.5);
    ctx.lineTo(-8.5, 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-6, -4.5, 12, 2);

    // Flowing back hair
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.ellipse(-1, -18, 10.5, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute warm peach chibi face
    ctx.fillStyle = '#fde2cf';
    ctx.beginPath();
    ctx.arc(0.5, -21, 9.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Fluffy white fox ears with soft pink inner ear
    for (const dir of [-1, 1]) {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(dir * 2.5, -28.5);
      ctx.lineTo(dir * 8.5, -37.5);
      ctx.lineTo(dir * 8.5, -25.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f9a8d4';
      ctx.beginPath();
      ctx.moveTo(dir * 4.2, -28.5);
      ctx.lineTo(dir * 7.6, -34.2);
      ctx.lineTo(dir * 7.6, -27);
      ctx.closePath();
      ctx.fill();
    }

    // Snowy bangs
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0.5, -22.2, 9.6, Math.PI * 0.96, 0.04);
    ctx.lineTo(5, -20);
    ctx.lineTo(1, -23);
    ctx.lineTo(-4, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glossy sapphire chibi eyes + rosy blush + cute smile
    for (const ex of [-2.4, 4.4]) {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(ex, -20.2, 2.0, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.ellipse(ex, -19.8, 1.4, 1.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 0.6, -21, 0.85, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(244, 114, 182, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-5.2, -18, 2.1, 1.2, 0, 0, Math.PI * 2);
    ctx.ellipse(6.8, -18, 2.1, 1.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Floating K/DA Crystal Spirit Orb
    const orbY = -12 + Math.sin(time * 5.5) * 2.5;
    const og = ctx.createRadialGradient(13, orbY, 1, 13, orbY, 5.5);
    og.addColorStop(0, '#ffffff');
    og.addColorStop(0.45, '#38bdf8');
    og.addColorStop(1, '#e879f9');
    ctx.fillStyle = og;
    ctx.beginPath();
    ctx.arc(13, orbY, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Floating Name + HP Pill above Tactician
  const plateText = hp !== undefined ? `${label.slice(0, 10)} · ${hp}❤` : label.slice(0, 11);
  ctx.font = '700 10px "Be Vietnam Pro", sans-serif';
  const tw = Math.max(58, Math.min(116, ctx.measureText(plateText).width + 14));
  const px = x - tw / 2;
  const py = y - 38 + bob * 0.4;

  roundRectPath(ctx, px, py, tw, 16, 8);
  ctx.fillStyle = 'rgba(7, 11, 22, 0.9)';
  ctx.fill();
  ctx.strokeStyle = themeColor;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(plateText, x, py + 8.5);

  ctx.restore();
}
