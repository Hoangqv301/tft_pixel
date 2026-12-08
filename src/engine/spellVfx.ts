import { Projectile, VisualEffect } from '../types/game';

// Smooth Glowing HD Projectile Renderer
export function drawPixelProjectile(ctx: CanvasRenderingContext2D, p: Projectile) {
  const angle = Math.atan2(p.targetY - p.startY, p.targetX - p.startX);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = p.color;
  ctx.shadowBlur = 10;
  ctx.translate(p.x, p.y);
  ctx.rotate(angle);

  // Smooth tapered luminous energy trail behind every projectile!
  const trailLen = Math.max(18, p.size * 3.4);
  const trailGrad = ctx.createLinearGradient(-trailLen, 0, 2, 0);
  trailGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
  trailGrad.addColorStop(0.55, p.color + '88');
  trailGrad.addColorStop(1, '#ffffffcc');
  ctx.fillStyle = trailGrad;
  ctx.beginPath();
  ctx.moveTo(2, -Math.max(2, p.size * 0.42));
  ctx.lineTo(-trailLen, 0);
  ctx.lineTo(2, Math.max(2, p.size * 0.42));
  ctx.closePath();
  ctx.fill();

  switch (p.style) {
    case 'frost_arrow': {
      // Giant Enchanted Crystal Arrow (Ashe)
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(-16, -2, 24, 4);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(6, -5, 6, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(10, -3, 6, 6);
      // Frost trailing sparkles
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(-22, -5, 4, 3);
      ctx.fillRect(-20, 3, 4, 3);
      break;
    }

    case 'arrow': {
      ctx.fillStyle = p.color;
      ctx.fillRect(-10, -1.5, 16, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(5, -3, 4, 6);
      break;
    }

    case 'rocket': {
      // Super Mega Death Rocket (Jinx)
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-16, -3, 8, 6); // flame exhaust
      ctx.fillStyle = '#f97316';
      ctx.fillRect(-20, -2, 5, 4);
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(-8, -4, 14, 8);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(4, -3, 6, 6); // warhead
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(1, -2, 3, 2); // eye
      break;
    }

    case 'bomb': {
      // Hyperpop Bomb (Ziggs)
      const spin = p.life * 14;
      ctx.rotate(spin);
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ec4899';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-2, -10, 4, 4); // lit fuse spark
      break;
    }

    case 'fox_orb': {
      // Ahri K/DA Spirit Orb
      ctx.fillStyle = '#f472b666';
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-2, -2, 4, 4);
      break;
    }

    case 'energy_wave': {
      // Ezreal Trueshot Barrage crescent wave
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(-6, 0, 16, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(-3, 0, 16, -Math.PI * 0.38, Math.PI * 0.38);
      ctx.stroke();
      break;
    }

    case 'feather': {
      // Xayah razor feather
      ctx.fillStyle = '#10b981';
      ctx.fillRect(-9, -2, 14, 4);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(4, -1.5, 6, 3);
      break;
    }

    case 'music_note': {
      // Sona / Hyperpop pixel music note
      ctx.rotate(-angle);
      ctx.fillStyle = p.color;
      ctx.fillRect(-4, 1, 6, 5);
      ctx.fillRect(0, -8, 2, 10);
      ctx.fillRect(0, -8, 6, 3);
      break;
    }

    case 'shuriken': {
      ctx.rotate(p.life * 20);
      ctx.fillStyle = p.color;
      ctx.fillRect(-7, -2, 14, 4);
      ctx.fillRect(-2, -7, 4, 14);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-2, -2, 4, 4);
      break;
    }

    default: {
      const r = Math.max(4, p.size * 0.65);
      const pg = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 1.4);
      pg.addColorStop(0, '#ffffff');
      pg.addColorStop(0.45, p.color);
      pg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

// Smooth Glowing HD Signature Spell VFX Renderer
export function drawPixelSpellVfx(ctx: CanvasRenderingContext2D, fx: VisualEffect) {
  const t = Math.min(1, fx.age / fx.duration);
  const alpha = Math.max(0, 1 - t * t);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = fx.color;
  ctx.shadowBlur = 14;
  ctx.globalAlpha = alpha;

  switch (fx.kind) {
    case 'whirlwind': {
      // Garen Golden Spinning Greatsword Whirlwind!
      const rot = t * Math.PI * 5;
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        const a = rot + (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, fx.radius * (0.65 + t * 0.35), a, a + 1.3);
        ctx.stroke();
      }
      // Pixel greatsword blades spinning around
      ctx.save();
      ctx.translate(fx.x, fx.y);
      ctx.rotate(rot);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(10, -3, fx.radius * 0.78, 6);
      ctx.fillRect(-fx.radius * 0.78 - 10, -3, fx.radius * 0.78, 6);
      ctx.restore();
      break;
    }

    case 'axe_cleave': {
      // Darius / Kayn / Olaf crimson giant sweeping cleave ring!
      const r = fx.radius * (0.55 + t * 0.5);
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 9 * (1 - t * 0.5);
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, r, t * 4, t * 4 + Math.PI * 1.55);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, r + 3, t * 4, t * 4 + Math.PI * 1.3);
      ctx.stroke();
      break;
    }

    case 'dagger_storm': {
      // Katarina Death Lotus flying pixel daggers!
      const blades = 10;
      for (let i = 0; i < blades; i++) {
        const a = (i * Math.PI * 2) / blades + t * 7;
        const dist = fx.radius * (0.25 + t * 0.85);
        const bx = fx.x + Math.cos(a) * dist;
        const by = fx.y + Math.sin(a) * dist;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(a);
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(-6, -2, 12, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(3, -1, 4, 2);
        ctx.restore();
      }
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, fx.radius * (0.3 + t * 0.7), 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'rainbow_laser': {
      // Lux Final Spark giant prismatic multi-layer laser beam!
      if (fx.x2 !== undefined && fx.y2 !== undefined) {
        const layers = [
          { w: 28, c: '#38bdf8' },
          { w: 20, c: '#f472b6' },
          { w: 13, c: '#facc15' },
          { w: 6, c: '#ffffff' },
        ];
        for (const l of layers) {
          ctx.strokeStyle = l.c;
          ctx.lineWidth = Math.max(2, l.w * (1 - t * 0.65));
          ctx.beginPath();
          ctx.moveTo(fx.x, fx.y);
          ctx.lineTo(fx.x2, fx.y2);
          ctx.stroke();
        }
        // Starburst sparkles along beam
        for (let i = 1; i <= 5; i++) {
          const frac = i / 6;
          const sx = fx.x + (fx.x2 - fx.x) * frac;
          const sy = fx.y + (fx.y2 - fx.y) * frac;
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(sx - 4, sy - 4, 8, 8);
        }
      }
      break;
    }

    case 'solar_pillar': {
      // Leona blazing sky-to-ground Solar Flare pillar!
      const beamW = fx.radius * 0.75 * (1 - t * 0.4);
      const grad = ctx.createLinearGradient(fx.x, fx.y - 220, fx.x, fx.y + 10);
      grad.addColorStop(0, 'rgba(254, 240, 138, 0.15)');
      grad.addColorStop(0.5, 'rgba(250, 204, 21, 0.78)');
      grad.addColorStop(1, 'rgba(249, 115, 22, 0.95)');
      ctx.fillStyle = grad;
      ctx.fillRect(fx.x - beamW / 2, fx.y - 220, beamW, 230);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(fx.x - beamW * 0.18, fx.y - 220, beamW * 0.36, 228);
      // Ground sunburst ring
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(fx.x, fx.y, fx.radius * (0.4 + t * 0.7), fx.radius * 0.38 * (0.4 + t * 0.7), 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'tornado': {
      // Yasuo swirling pixel wind funnel!
      const curX = fx.x2 !== undefined ? fx.x + (fx.x2 - fx.x) * t : fx.x;
      const curY = fx.y2 !== undefined ? fx.y + (fx.y2 - fx.y) * t : fx.y;
      for (let i = 0; i < 6; i++) {
        const yOff = -i * 8;
        const w = 10 + i * 5;
        const sway = Math.sin(t * 24 + i * 1.4) * 5;
        ctx.strokeStyle = i % 2 === 0 ? '#22d3ee' : '#e0f2fe';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(curX + sway, curY + yOff, w, 5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }

    case 'mace_slam': {
      // Mordekaiser giant spectral Nightfall Mace slam + underworld cracks!
      const slamDrop = Math.min(1, t * 2.5);
      const maceY = fx.y - 90 * (1 - slamDrop);
      // Mace handle + head
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(fx.x - 4, maceY - 46, 8, 42);
      ctx.fillStyle = '#2dd4bf';
      ctx.fillRect(fx.x - 16, maceY - 12, 32, 18);
      ctx.fillStyle = '#ccfbf1';
      ctx.fillRect(fx.x - 10, maceY - 8, 20, 8);
      // Cracked ground shockwaves after impact
      if (slamDrop >= 0.8) {
        const r = fx.radius * ((t - 0.2) * 1.25);
        ctx.strokeStyle = '#14b8a6';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, Math.max(8, r), 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(fx.x, fx.y);
          ctx.lineTo(fx.x + Math.cos(a) * r, fx.y + Math.sin(a) * r);
          ctx.stroke();
        }
      }
      break;
    }

    case 'galaxy_star': {
      // Aurelion Sol falling cosmic star + orbiting galaxy vortex!
      const dropY = fx.y - 110 * (1 - Math.min(1, t * 1.8));
      const r = fx.radius * (0.25 + t * 0.8);
      ctx.fillStyle = '#6d28d966';
      ctx.beginPath();
      ctx.arc(fx.x, dropY, r * 0.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(fx.x, dropY, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(fx.x - 6, dropY - 6, 12, 12);
      // Orbiting pixel stars
      for (let i = 0; i < 6; i++) {
        const a = t * 10 + (i * Math.PI) / 3;
        ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#38bdf8';
        ctx.fillRect(fx.x + Math.cos(a) * r * 0.7 - 3, dropY + Math.sin(a) * r * 0.7 - 3, 6, 6);
      }
      break;
    }

    case 'music_wave': {
      // Sona / Neeko / Kobuko Prismatic Tour neon soundwave equalizer rings + music notes!
      const colors = ['#38bdf8', '#f472b6', '#facc15'];
      colors.forEach((col, i) => {
        const r = fx.radius * Math.max(0.1, t * 1.15 - i * 0.14);
        ctx.strokeStyle = col;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
        ctx.stroke();
      });
      // Floating pixel eighth-notes ♪
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + t * 2.5;
        const nx = fx.x + Math.cos(a) * fx.radius * (0.3 + t * 0.6);
        const ny = fx.y + Math.sin(a) * fx.radius * (0.3 + t * 0.6) - t * 16;
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillRect(nx - 3, ny, 5, 4);
        ctx.fillRect(nx, ny - 8, 2, 9);
        ctx.fillRect(nx, ny - 8, 5, 2);
      }
      break;
    }

    case 'flame_cone': {
      // Annie / Ziggs fiery pixel bursts!
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12 + t * 3;
        const d = fx.radius * t * (0.5 + (i % 3) * 0.22);
        const px = fx.x + Math.cos(a) * d;
        const py = fx.y + Math.sin(a) * d;
        ctx.fillStyle = i % 2 === 0 ? '#f97316' : '#facc15';
        ctx.fillRect(px - 5, py - 5, 10, 10);
      }
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, fx.radius * (0.3 + t * 0.7), 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'frost_shatter': {
      // Ashe crystalline ice shatter!
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const d = fx.radius * (0.3 + t * 0.7);
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(fx.x, fx.y);
        ctx.lineTo(fx.x + Math.cos(a) * d, fx.y + Math.sin(a) * d);
        ctx.stroke();
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(fx.x + Math.cos(a) * d - 3, fx.y + Math.sin(a) * d - 3, 6, 6);
      }
      break;
    }

    case 'lightning_slam': {
      // Jax / Olaf electric thunderbolts!
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.5;
      for (let b = 0; b < 5; b++) {
        const a = (b * Math.PI * 2) / 5 + t * 2;
        ctx.beginPath();
        ctx.moveTo(fx.x, fx.y - 45);
        ctx.lineTo(fx.x + Math.cos(a) * 18, fx.y - 18);
        ctx.lineTo(fx.x + Math.cos(a) * fx.radius * t, fx.y + Math.sin(a) * fx.radius * t);
        ctx.stroke();
      }
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, fx.radius * t, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'haymaker': {
      // Sett golden-crimson true-damage punch shockwave cone!
      const angle = fx.x2 !== undefined && fx.y2 !== undefined ? Math.atan2(fx.y2 - fx.y, fx.x2 - fx.x) : 0;
      ctx.save();
      ctx.translate(fx.x, fx.y);
      ctx.rotate(angle);
      const len = fx.radius * (0.4 + t * 0.7);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.5)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, -len * 0.45);
      ctx.lineTo(len, len * 0.45);
      ctx.closePath();
      ctx.fill();
      // Center true-damage golden laser core
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(0, -5, len, 10);
      ctx.restore();
      break;
    }

    case 'feather_fan': {
      // Xayah fan of golden-jade razor feathers!
      const baseAngle = fx.x2 !== undefined && fx.y2 !== undefined ? Math.atan2(fx.y2 - fx.y, fx.x2 - fx.x) : 0;
      for (let i = -3; i <= 3; i++) {
        const a = baseAngle + i * 0.22;
        const d = fx.radius * (0.2 + t * 0.85);
        const px = fx.x + Math.cos(a) * d;
        const py = fx.y + Math.sin(a) * d;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(a);
        ctx.fillStyle = '#10b981';
        ctx.fillRect(-8, -2, 14, 4);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(4, -1.5, 5, 3);
        ctx.restore();
      }
      break;
    }

    case 'shadow_cross': {
      // Zed / Akali / Viego sharp neon X-cross slash + shadow smoke puffs!
      const r = fx.radius * (0.5 + t * 0.6);
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 6 * (1 - t * 0.5);
      ctx.beginPath();
      ctx.moveTo(fx.x - r, fx.y - r);
      ctx.lineTo(fx.x + r, fx.y + r);
      ctx.moveTo(fx.x + r, fx.y - r);
      ctx.lineTo(fx.x - r, fx.y + r);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      break;
    }

    case 'tactician_bolt': {
      // Glowing energy bolt fired by winning Tactician at losing Tactician!
      if (fx.x2 !== undefined && fx.y2 !== undefined) {
        const bx = fx.x + (fx.x2 - fx.x) * t;
        const by = fx.y + (fx.y2 - fx.y) * t - Math.sin(t * Math.PI) * 55;
        ctx.fillStyle = fx.color + '66';
        ctx.beginPath();
        ctx.arc(bx, by, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bx, by, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'hit_spark': {
      // Crisp directional impact flash + 6 flying sparks on combat hit!
      const r = fx.radius * (0.4 + t * 0.9);
      const flashG = ctx.createRadialGradient(fx.x, fx.y, 1, fx.x, fx.y, r * 0.85);
      flashG.addColorStop(0, '#ffffff');
      flashG.addColorStop(0.45, fx.color);
      flashG.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = flashG;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, r * 0.85, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8 * (1 - t);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6 + 0.35;
        const inner = r * 0.35;
        const outer = r * (0.95 + (i % 2) * 0.35);
        ctx.beginPath();
        ctx.moveTo(fx.x + Math.cos(a) * inner, fx.y + Math.sin(a) * inner);
        ctx.lineTo(fx.x + Math.cos(a) * outer, fx.y + Math.sin(a) * outer);
        ctx.stroke();
      }
      break;
    }

    case 'crit_burst': {
      // High-impact CRITICAL STRIKE shockwave: bright white star-core + 2.5D ground ring + 10 glowing rays!
      const r = fx.radius * (0.35 + t * 1.05);
      // 2.5D ground impact shockwave
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 3.2 * (1 - t * 0.6);
      ctx.beginPath();
      ctx.ellipse(fx.x, fx.y + 10, r * 1.15, r * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Blazing radial core
      const cg = ctx.createRadialGradient(fx.x, fx.y, 1, fx.x, fx.y, r * 0.9);
      cg.addColorStop(0, '#ffffff');
      cg.addColorStop(0.35, '#fef08a');
      cg.addColorStop(0.7, fx.color);
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, r * 0.9, 0, Math.PI * 2);
      ctx.fill();

      // Sharp sunburst rays
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI * 2) / 10 + t * 0.5;
        const len = r * (i % 2 === 0 ? 1.35 : 0.85);
        ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : fx.color;
        ctx.lineWidth = (i % 2 === 0 ? 2.6 : 1.6) * (1 - t * 0.7);
        ctx.beginPath();
        ctx.moveTo(fx.x + Math.cos(a) * (r * 0.25), fx.y + Math.sin(a) * (r * 0.25));
        ctx.lineTo(fx.x + Math.cos(a) * len, fx.y + Math.sin(a) * len);
        ctx.stroke();
      }
      break;
    }

    case 'ring':
    case 'shield':
    case 'heal': {
      const rr = fx.radius * (0.35 + t * 0.78);
      // 2.5D elliptical ground pulse + vertical rising aura
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = (fx.kind === 'shield' ? 4 : 3) * (1 - t * 0.45);
      ctx.beginPath();
      ctx.ellipse(fx.x, fx.y + 6, rr, rr * 0.44, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffffaa';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y - t * 14, rr * 0.75, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'explosion':
    case 'meteor': {
      const r = fx.radius * (0.32 + t * 0.88);
      // Volumetric radial fiery/energy explosion core
      const eg = ctx.createRadialGradient(fx.x, fx.y, 2, fx.x, fx.y, r);
      eg.addColorStop(0, '#ffffff');
      eg.addColorStop(0.35, fx.color);
      eg.addColorStop(0.75, fx.color + '55');
      eg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
      ctx.fill();

      // 2.5D perspective ground shockwave ring
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6 * (1 - t * 0.65);
      ctx.beginPath();
      ctx.ellipse(fx.x, fx.y + 6, r * 1.15, r * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Flying ember sparks
      ctx.fillStyle = '#fef08a';
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8 + t * 1.2;
        const d = r * (0.55 + t * 0.65);
        ctx.beginPath();
        ctx.arc(fx.x + Math.cos(a) * d, fx.y + Math.sin(a) * d * 0.7 - t * 10, Math.max(1, 3.2 * (1 - t)), 0, Math.PI * 2);
        ctx.fill();
      }
      if (fx.kind === 'meteor') {
        const mg = ctx.createLinearGradient(fx.x - 45 * (1 - t), fx.y - 130 * (1 - t), fx.x, fx.y);
        mg.addColorStop(0, 'rgba(255,255,255,0)');
        mg.addColorStop(0.7, fx.color);
        mg.addColorStop(1, '#ffffff');
        ctx.strokeStyle = mg;
        ctx.lineWidth = 8 * (1 - t * 0.5);
        ctx.beginPath();
        ctx.moveTo(fx.x - 45 * (1 - t), fx.y - 130 * (1 - t));
        ctx.lineTo(fx.x, fx.y);
        ctx.stroke();
      }
      break;
    }

    case 'beam': {
      if (fx.x2 !== undefined && fx.y2 !== undefined) {
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = Math.max(3, fx.radius * (1 - t * 0.6));
        ctx.beginPath();
        ctx.moveTo(fx.x, fx.y);
        ctx.lineTo(fx.x2, fx.y2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      break;
    }

    case 'slash': {
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 4;
      const r = fx.radius;
      ctx.beginPath();
      ctx.moveTo(fx.x - r, fx.y - r * 0.6);
      ctx.lineTo(fx.x + r, fx.y + r * 0.6);
      ctx.moveTo(fx.x + r, fx.y - r * 0.6);
      ctx.lineTo(fx.x - r, fx.y + r * 0.6);
      ctx.stroke();
      break;
    }

    case 'starup':
    case 'stun': {
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 3;
      ctx.strokeRect(
        fx.x - fx.radius * t,
        fx.y - fx.radius * t,
        fx.radius * 2 * t,
        fx.radius * 2 * t
      );
      break;
    }
  }

  ctx.restore();
}
