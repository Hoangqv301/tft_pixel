import { BoomVfxEvent } from '../types/game';

function drawStarShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 5,
  rot = 0
) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rot + (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawHeartShape(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.45);
  ctx.bezierCurveTo(cx - size, cy - size * 0.1, cx - size * 0.75, cy - size * 0.95, cx, cy - size * 0.35);
  ctx.bezierCurveTo(cx + size * 0.75, cy - size * 0.95, cx + size, cy - size * 0.1, cx, cy + size * 0.45);
  ctx.closePath();
}

/**
 * Renders live animated TFT Boom (Chưởng Lực) flying from the winning Tactician
 * directly into the losing Tactician with rich multi-layered impact VFX!
 */
export function drawBoomVfx(ctx: CanvasRenderingContext2D, ev: BoomVfxEvent, nowMs: number) {
  const elapsed = nowMs - ev.createdAt;
  if (elapsed < 0 || elapsed > ev.durationMs) return;
  const t = elapsed / ev.durationMs;

  const travelT = Math.min(1, t / 0.5);
  const impactT = t > 0.46 ? Math.min(1, (t - 0.46) / 0.54) : 0;

  const curX = ev.fromX + (ev.toX - ev.fromX) * travelT;
  const curY =
    ev.fromY +
    (ev.toY - ev.fromY) * travelT -
    Math.sin(travelT * Math.PI) * 62;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Launch muzzle flash at winning Tactician during early travel!
  if (t < 0.26) {
    const lt = t / 0.26;
    ctx.save();
    ctx.globalAlpha = 1 - lt;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3 * (1 - lt);
    ctx.beginPath();
    ctx.arc(ev.fromX, ev.fromY, 10 + lt * 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  switch (ev.boomId) {
    case 'prism_laser': {
      const beamAlpha = t < 0.75 ? 1 : Math.max(0, 1 - (t - 0.75) / 0.25);
      ctx.globalAlpha = beamAlpha;
      const layers = [
        { w: 32, c: '#38bdf8' },
        { w: 22, c: '#e879f9' },
        { w: 14, c: '#facc15' },
        { w: 6, c: '#ffffff' },
      ];
      for (const l of layers) {
        ctx.strokeStyle = l.c;
        ctx.shadowColor = l.c;
        ctx.shadowBlur = 20;
        ctx.lineWidth = Math.max(2, l.w * (1 - impactT * 0.52));
        ctx.beginPath();
        ctx.moveTo(ev.fromX, ev.fromY);
        ctx.lineTo(curX, curY);
        ctx.stroke();
      }
      if (impactT > 0) {
        const r = 20 + impactT * 78;
        ctx.globalAlpha = 1 - impactT;
        for (const [mult, col] of [
          [1, '#fde047'],
          [0.72, '#e879f9'],
          [0.45, '#38bdf8'],
        ] as const) {
          ctx.strokeStyle = col;
          ctx.lineWidth = 4.2 * (1 - impactT);
          ctx.beginPath();
          ctx.arc(ev.toX, ev.toY, r * mult, 0, Math.PI * 2);
          ctx.stroke();
        }
        for (let s = 0; s < 8; s++) {
          const a = (s * Math.PI * 2) / 8 + impactT * 2;
          ctx.fillStyle = s % 2 === 0 ? '#ffffff' : '#fde047';
          drawStarShape(ctx, ev.toX + Math.cos(a) * r * 0.85, ev.toY + Math.sin(a) * r * 0.85, 8 * (1 - impactT), 3.5 * (1 - impactT), 4, a);
          ctx.fill();
        }
      }
      break;
    }

    case 'spirit_blossom_petals': {
      const petalCount = 18;
      for (let i = 0; i < petalCount; i++) {
        const pFrac = Math.max(0, Math.min(1, travelT - i * 0.026));
        const px =
          ev.fromX +
          (ev.toX - ev.fromX) * pFrac +
          Math.cos(t * 15 + i) * 18 * (1 - impactT * 0.55);
        const py =
          ev.fromY +
          (ev.toY - ev.fromY) * pFrac -
          Math.sin(pFrac * Math.PI) * 68 +
          Math.sin(t * 15 + i) * 14;
        ctx.save();
        ctx.globalAlpha = (1 - impactT * 0.75) * 0.95;
        ctx.translate(px, py);
        ctx.rotate(t * 9 + i);
        ctx.fillStyle = i % 3 === 0 ? '#fde047' : i % 3 === 1 ? '#f472b6' : '#fbcfe8';
        ctx.shadowColor = '#f472b6';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.ellipse(0, 0, 8, 3.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (impactT > 0) {
        ctx.globalAlpha = 1 - impactT;
        const r = 14 + impactT * 72;
        ctx.strokeStyle = '#f9a8d4';
        ctx.lineWidth = 3.5 * (1 - impactT);
        ctx.beginPath();
        ctx.arc(ev.toX, ev.toY, r, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 10; k++) {
          const a = (k * Math.PI * 2) / 10 + impactT * 1.6;
          ctx.fillStyle = k % 2 === 0 ? '#f9a8d4' : '#fde047';
          ctx.beginPath();
          ctx.ellipse(
            ev.toX + Math.cos(a) * r * 0.85,
            ev.toY + Math.sin(a) * r * 0.85,
            10 * (1 - impactT * 0.4),
            5,
            a,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }
      break;
    }

    case 'inferno_meteor': {
      if (travelT < 1) {
        const mx = ev.toX - (1 - travelT) * 200;
        const my = ev.toY - (1 - travelT) * 260;
        const grad = ctx.createLinearGradient(mx - 75, my - 98, mx, my);
        grad.addColorStop(0, 'rgba(239, 68, 68, 0)');
        grad.addColorStop(0.55, 'rgba(249, 115, 22, 0.88)');
        grad.addColorStop(1, '#fef08a');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 22;
        ctx.beginPath();
        ctx.moveTo(mx - 80, my - 105);
        ctx.lineTo(mx, my);
        ctx.stroke();

        ctx.fillStyle = '#fef08a';
        ctx.shadowColor = '#f97316';
        ctx.shadowBlur = 28;
        ctx.beginPath();
        ctx.arc(mx, my, 17, 0, Math.PI * 2);
        ctx.fill();
      }
      if (impactT > 0) {
        const r = 18 + impactT * 88;
        const eg = ctx.createRadialGradient(ev.toX, ev.toY, 4, ev.toX, ev.toY, r);
        eg.addColorStop(0, `rgba(255, 255, 255, ${1 - impactT})`);
        eg.addColorStop(0.35, `rgba(254, 240, 138, ${1 - impactT})`);
        eg.addColorStop(0.65, `rgba(249, 115, 22, ${(1 - impactT) * 0.88})`);
        eg.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = eg;
        ctx.beginPath();
        ctx.arc(ev.toX, ev.toY, r, 0, Math.PI * 2);
        ctx.fill();
        for (let k = 0; k < 12; k++) {
          const a = (k * Math.PI * 2) / 12 + 0.3;
          const dist = 12 + impactT * 82;
          ctx.fillStyle = k % 2 === 0 ? '#fde047' : '#ef4444';
          ctx.globalAlpha = 1 - impactT;
          ctx.beginPath();
          ctx.arc(ev.toX + Math.cos(a) * dist, ev.toY + Math.sin(a) * dist * 0.72, 4.5 * (1 - impactT), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'thunder_dragon': {
      ctx.globalAlpha = t < 0.74 ? 1 : Math.max(0, 1 - (t - 0.74) / 0.26);
      const segs = 10;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 22;
      for (const [lw, col, jitterAmp] of [
        [12, '#0284c7', 20],
        [6, '#38bdf8', 18],
        [3, '#ffffff', 16],
      ] as const) {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(ev.fromX, ev.fromY);
        for (let i = 1; i < segs; i++) {
          const frac = (i / segs) * travelT;
          const bx = ev.fromX + (ev.toX - ev.fromX) * frac;
          const by = ev.fromY + (ev.toY - ev.fromY) * frac;
          const jitter = Math.sin(nowMs * 0.05 + i * 3.1) * jitterAmp;
          ctx.lineTo(bx + jitter, by - jitter * 0.55);
        }
        ctx.lineTo(curX, curY);
        ctx.stroke();
      }
      if (impactT > 0) {
        ctx.globalAlpha = 1 - impactT;
        const r = 18 + impactT * 74;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 4 * (1 - impactT);
        ctx.beginPath();
        ctx.arc(ev.toX, ev.toY, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 2.5 * (1 - impactT);
        ctx.beginPath();
        ctx.arc(ev.toX, ev.toY, r * 0.65, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }

    case 'heartsteel_jackpot': {
      // Cascading golden/ruby crystal hearts + diamond burst!
      for (let i = 0; i < 10; i++) {
        const f = Math.max(0, Math.min(1, travelT - i * 0.04));
        const hx = ev.fromX + (ev.toX - ev.fromX) * f + Math.sin(t * 14 + i) * 14;
        const hy = ev.fromY + (ev.toY - ev.fromY) * f - Math.sin(f * Math.PI) * 68;
        ctx.save();
        ctx.globalAlpha = (1 - impactT * 0.7) * 0.95;
        ctx.fillStyle = i % 2 === 0 ? '#fb7185' : '#facc15';
        ctx.shadowColor = i % 2 === 0 ? '#f43f5e' : '#facc15';
        ctx.shadowBlur = 14;
        drawHeartShape(ctx, hx, hy, 9 + (i === 0 ? 4 : 0));
        ctx.fill();
        ctx.restore();
      }
      if (impactT > 0) {
        ctx.globalAlpha = 1 - impactT;
        const r = 18 + impactT * 82;
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 4 * (1 - impactT);
        ctx.beginPath();
        ctx.arc(ev.toX, ev.toY, r, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI * 2) / 8 + impactT * 1.1;
          ctx.fillStyle = k % 2 === 0 ? '#fb7185' : '#fde047';
          drawHeartShape(ctx, ev.toX + Math.cos(a) * r * 0.85, ev.toY + Math.sin(a) * r * 0.85, 11 * (1 - impactT * 0.4));
          ctx.fill();
        }
      }
      break;
    }

    case 'arcade_pixel_blast': {
      // Retro rainbow 8-bit pixel beam + giant pixel K.O. burst!
      const palette = ['#38bdf8', '#f472b6', '#facc15', '#4ade80', '#c084fc'];
      for (let i = 0; i < 14; i++) {
        const f = Math.max(0, Math.min(1, travelT - i * 0.032));
        const px = Math.round((ev.fromX + (ev.toX - ev.fromX) * f) / 4) * 4;
        const py = Math.round((ev.fromY + (ev.toY - ev.fromY) * f - Math.sin(f * Math.PI) * 56) / 4) * 4;
        const sz = i === 0 ? 16 : 10;
        ctx.save();
        ctx.globalAlpha = (1 - impactT * 0.75);
        ctx.fillStyle = palette[i % palette.length];
        ctx.shadowColor = palette[i % palette.length];
        ctx.shadowBlur = 12;
        ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz);
        ctx.restore();
      }
      if (impactT > 0) {
        const r = 16 + impactT * 78;
        ctx.globalAlpha = 1 - impactT;
        for (let k = 0; k < 12; k++) {
          const a = (k * Math.PI * 2) / 12;
          const bx = ev.toX + Math.cos(a) * r;
          const by = ev.toY + Math.sin(a) * r;
          ctx.fillStyle = palette[k % palette.length];
          ctx.fillRect(bx - 6, by - 6, 12 * (1 - impactT * 0.4), 12 * (1 - impactT * 0.4));
        }
        ctx.font = '800 18px "Be Vietnam Pro", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 4;
        ctx.strokeText('K.O.!', ev.toX, ev.toY - 12 - impactT * 18);
        ctx.fillText('K.O.!', ev.toX, ev.toY - 12 - impactT * 18);
      }
      break;
    }

    case 'ocean_tidal_wave': {
      // Surging turquoise ocean wave + glowing bubbles!
      for (let i = 0; i < 12; i++) {
        const f = Math.max(0, Math.min(1, travelT - i * 0.035));
        const wx = ev.fromX + (ev.toX - ev.fromX) * f + Math.cos(t * 12 + i) * 14;
        const wy = ev.fromY + (ev.toY - ev.fromY) * f - Math.sin(f * Math.PI) * 58;
        ctx.save();
        ctx.globalAlpha = (1 - impactT * 0.75) * 0.9;
        const r = i === 0 ? 18 : 8 + (i % 3) * 3;
        const wg = ctx.createRadialGradient(wx - 2, wy - 2, 1, wx, wy, r);
        wg.addColorStop(0, '#ffffff');
        wg.addColorStop(0.45, '#5eead4');
        wg.addColorStop(1, 'rgba(6, 182, 212, 0)');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.arc(wx, wy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (impactT > 0) {
        const r = 20 + impactT * 84;
        ctx.globalAlpha = 1 - impactT;
        ctx.strokeStyle = '#2dd4bf';
        ctx.lineWidth = 6 * (1 - impactT);
        ctx.beginPath();
        ctx.arc(ev.toX, ev.toY, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5 * (1 - impactT);
        ctx.beginPath();
        ctx.arc(ev.toX, ev.toY, r * 0.7, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }

    case 'gufeng_jade_dragon': {
      // Spiraling emerald jade dragon body + sculpted golden dragon head + whiskers + jade cloud rings!
      ctx.globalAlpha = t < 0.78 ? 1 : Math.max(0, 1 - (t - 0.78) / 0.22);
      for (let i = 16; i >= 0; i--) {
        const f = Math.max(0, Math.min(1, travelT - i * 0.028));
        const dx = ev.fromX + (ev.toX - ev.fromX) * f + Math.sin(f * 14 + t * 10) * 18;
        const dy = ev.fromY + (ev.toY - ev.fromY) * f - Math.sin(f * Math.PI) * 66;
        const sz = Math.max(4, 17 - i * 0.72);
        ctx.fillStyle = i === 0 ? '#fef08a' : i % 3 === 0 ? '#34d399' : '#059669';
        ctx.shadowColor = '#10b981';
        ctx.shadowBlur = i === 0 ? 24 : 14;
        ctx.beginPath();
        ctx.arc(dx, dy, sz, 0, Math.PI * 2);
        ctx.fill();
        if (i === 0 && travelT < 1) {
          // Glowing dragon eyes & golden antlers/whiskers
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(dx + 5, dy - 3, 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(dx - 4, dy - 10);
          ctx.lineTo(dx - 16, dy - 22);
          ctx.moveTo(dx + 6, dy + 2);
          ctx.quadraticCurveTo(dx + 18, dy + 8, dx + 26, dy - 2);
          ctx.stroke();
        }
      }
      if (impactT > 0) {
        const r = 20 + impactT * 88;
        ctx.globalAlpha = 1 - impactT;
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 6 * (1 - impactT);
        ctx.beginPath();
        ctx.arc(ev.toX, ev.toY, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3.5 * (1 - impactT);
        ctx.beginPath();
        ctx.arc(ev.toX, ev.toY, r * 0.65, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }

    case 'poro_cannon': {
      // Royal Poro Cannonball flying with rainbow star trail -> bursting into cute Poros & golden stars!
      if (travelT < 1) {
        // Rainbow comet trail
        const trailCols = ['#fde047', '#f472b6', '#38bdf8', '#4ade80'];
        for (let i = 1; i <= 8; i++) {
          const f = Math.max(0, travelT - i * 0.032);
          const tx = ev.fromX + (ev.toX - ev.fromX) * f;
          const ty = ev.fromY + (ev.toY - ev.fromY) * f - Math.sin(f * Math.PI) * 62;
          ctx.fillStyle = trailCols[i % trailCols.length];
          ctx.globalAlpha = 0.7 - i * 0.07;
          ctx.beginPath();
          ctx.arc(tx, ty, 12 - i, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        // Cute fluffy Poro cannonball!
        ctx.save();
        ctx.shadowColor = '#fde047';
        ctx.shadowBlur = 22;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(curX, curY, 16, 0, Math.PI * 2);
        ctx.fill();
        // Little Poro horns, eyes & pink tongue!
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.arc(curX - 9, curY - 12, 4, 0, Math.PI * 2);
        ctx.arc(curX + 9, curY - 12, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(curX - 5, curY - 2, 2.3, 0, Math.PI * 2);
        ctx.arc(curX + 5, curY - 2, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.ellipse(curX, curY + 5, 4, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (impactT > 0) {
        const r = 18 + impactT * 92;
        ctx.globalAlpha = 1 - impactT;
        const cols = ['#fde047', '#f472b6', '#38bdf8', '#4ade80', '#c084fc'];
        for (let k = 0; k < 14; k++) {
          const a = (k * Math.PI * 2) / 14 + impactT * 1.8;
          ctx.fillStyle = cols[k % cols.length];
          drawStarShape(ctx, ev.toX + Math.cos(a) * r, ev.toY + Math.sin(a) * r, 12 * (1 - impactT * 0.4), 5 * (1 - impactT * 0.4), 5, a);
          ctx.fill();
        }
      }
      break;
    }

    case 'kda_spotlight':
    default: {
      // Neon K/DA crystal soundwave pulses + diamond burst!
      for (let i = 0; i < 6; i++) {
        const f = Math.max(0, Math.min(1, travelT - i * 0.08));
        const rx = ev.fromX + (ev.toX - ev.fromX) * f;
        const ry = ev.fromY + (ev.toY - ev.fromY) * f - Math.sin(f * Math.PI) * 52;
        ctx.globalAlpha = (1 - impactT * 0.75) * (1 - i * 0.14);
        ctx.strokeStyle = i % 2 === 0 ? '#e879f9' : '#22d3ee';
        ctx.shadowColor = '#e879f9';
        ctx.shadowBlur = 16;
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.arc(rx, ry, 10 + i * 5.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (impactT > 0) {
        ctx.globalAlpha = 1 - impactT;
        const r = 18 + impactT * 78;
        ctx.strokeStyle = '#e879f9';
        ctx.lineWidth = 4.5 * (1 - impactT);
        ctx.beginPath();
        ctx.arc(ev.toX, ev.toY, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2.8 * (1 - impactT);
        ctx.beginPath();
        ctx.arc(ev.toX, ev.toY, r * 0.68, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
  }

  // Floating dramatic Tactician damage readout on impact!
  if (impactT > 0.05 && ev.damage > 0) {
    ctx.globalAlpha = Math.max(0, 1 - Math.max(0, impactT - 0.35) / 0.65);
    ctx.font = '800 22px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = 'rgba(7, 11, 20, 0.96)';
    const dy = ev.toY - 28 - impactT * 36;
    ctx.strokeText(`-${ev.damage} HP!`, ev.toX, dy);
    ctx.fillStyle = '#fef08a';
    ctx.fillText(`-${ev.damage} HP!`, ev.toX, dy);
  }

  ctx.restore();
}
