import React, { useEffect, useRef } from 'react';
import { getTacticianPortraitSrc } from '../engine/portraitGenerator';
import { FinisherEvent } from '../types/game';

interface FinisherOverlayProps {
  event: FinisherEvent;
}

function drawStar(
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

function drawHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.45);
  ctx.bezierCurveTo(cx - size, cy - size * 0.1, cx - size * 0.75, cy - size * 0.95, cx, cy - size * 0.35);
  ctx.bezierCurveTo(cx + size * 0.75, cy - size * 0.95, cx + size, cy - size * 0.1, cx, cy + size * 0.45);
  ctx.closePath();
}

/**
 * Full-screen 60 FPS cinematic Canvas Finisher Cutscene uniquely choreographed
 * to match ALL 9 Chibi Tacticians' Vietnamese Finisher Names!
 */
export const FinisherOverlay: React.FC<FinisherOverlayProps> = ({ event }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let rafId = 0;
    const startMs = performance.now();
    const durationMs = 2600;
    const style = event.tactician.finisherStyle;
    const primary = event.tactician.primaryColor;
    const accent = event.tactician.accentColor;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(320, parent.clientWidth);
      const h = Math.max(240, parent.clientHeight);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const draw = (nowMs: number) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const w = canvas.clientWidth || 900;
      const h = canvas.clientHeight || 540;
      const cx = w / 2;
      const cy = h / 2;
      const elapsed = nowMs - startMs;
      const t = Math.min(1, elapsed / durationMs);
      const time = elapsed / 1000;

      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Cinematic vignette backdrop
      const bg = ctx.createRadialGradient(cx, cy, 30, cx, cy, Math.max(w, h) * 0.65);
      bg.addColorStop(0, `${accent}44`);
      bg.addColorStop(0.45, `${primary}28`);
      bg.addColorStop(1, 'rgba(4, 7, 16, 0.94)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Dramatic anime speedlines radiating from center
      ctx.save();
      ctx.globalAlpha = 0.24 * Math.sin(Math.min(1, t * 1.4) * Math.PI);
      for (let i = 0; i < 36; i++) {
        const a = (i * Math.PI * 2) / 36 + time * 0.45;
        ctx.strokeStyle = i % 2 === 0 ? accent : '#ffffff';
        ctx.lineWidth = i % 3 === 0 ? 2.5 : 1.2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 110, cy + Math.sin(a) * 110);
        ctx.lineTo(cx + Math.cos(a) * Math.max(w, h), cy + Math.sin(a) * Math.max(w, h));
        ctx.stroke();
      }
      ctx.restore();

      switch (style) {
        case 'gold_slash': {
          // PENGU — TRẢM KIẾM HOÀNG KIM: Twin giant golden knight X-slashes + sparkling royal feathers!
          const s1 = Math.min(1, t / 0.34);
          const s2 = Math.max(0, Math.min(1, (t - 0.22) / 0.34));
          const flash = t > 0.32 && t < 0.56 ? Math.sin(((t - 0.32) / 0.24) * Math.PI) : 0;

          const drawBladeSlash = (x1: number, y1: number, x2: number, y2: number, prog: number) => {
            if (prog <= 0) return;
            const ex = x1 + (x2 - x1) * prog;
            const ey = y1 + (y2 - y1) * prog;
            const fade = Math.max(0, 1 - Math.max(0, t - 0.55) / 0.45);
            ctx.save();
            ctx.globalAlpha = fade;
            ctx.shadowColor = '#facc15';
            ctx.shadowBlur = 30;
            for (const [lw, col] of [
              [34, 'rgba(250, 204, 21, 0.45)'],
              [18, '#facc15'],
              [7, '#ffffff'],
            ] as const) {
              ctx.strokeStyle = col;
              ctx.lineWidth = lw * (1 - (1 - fade) * 0.5);
              ctx.beginPath();
              ctx.moveTo(x1, y1);
              ctx.lineTo(ex, ey);
              ctx.stroke();
            }
            ctx.restore();
          };

          drawBladeSlash(cx - w * 0.44, cy - h * 0.38, cx + w * 0.44, cy + h * 0.38, s1);
          drawBladeSlash(cx + w * 0.44, cy - h * 0.38, cx - w * 0.44, cy + h * 0.38, s2);

          // Golden shockwave ring + royal snow/gold feathers!
          if (t > 0.25) {
            const rt = (t - 0.25) / 0.75;
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - rt);
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 6 * (1 - rt);
            ctx.beginPath();
            ctx.arc(cx, cy, 40 + rt * 320, 0, Math.PI * 2);
            ctx.stroke();
            for (let i = 0; i < 20; i++) {
              const a = (i * Math.PI * 2) / 20 + rt * 1.4;
              const d = 50 + rt * (240 + (i % 4) * 45);
              ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#38bdf8';
              drawStar(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d, 10 * (1 - rt * 0.4), 4 * (1 - rt * 0.4), 4, a);
              ctx.fill();
            }
            ctx.restore();
          }
          if (flash > 0) {
            ctx.fillStyle = `rgba(254, 249, 195, ${flash * 0.38})`;
            ctx.fillRect(0, 0, w, h);
          }
          break;
        }

        case 'drum_quake': {
          // CHONCC — DẬM TRỐNG CHẤN ĐỘNG: 3 colossal bass Taiko shockwaves + jagged ground cracks + golden notes!
          const beat1 = Math.min(1, t / 0.4);
          const beat2 = Math.max(0, Math.min(1, (t - 0.24) / 0.45));
          const beat3 = Math.max(0, Math.min(1, (t - 0.48) / 0.5));
          for (const [bp, col] of [
            [beat1, '#ec4899'],
            [beat2, '#fde047'],
            [beat3, '#38bdf8'],
          ] as const) {
            if (bp <= 0) continue;
            ctx.save();
            ctx.globalAlpha = 1 - bp;
            ctx.strokeStyle = col;
            ctx.shadowColor = col;
            ctx.shadowBlur = 24;
            ctx.lineWidth = 10 * (1 - bp * 0.6);
            ctx.beginPath();
            ctx.ellipse(cx, cy + 30, 50 + bp * 380, 26 + bp * 165, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
          // Jagged golden seismic fissure lines
          if (t > 0.18) {
            const ft = Math.min(1, (t - 0.18) / 0.4);
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - Math.max(0, t - 0.6) / 0.4);
            ctx.strokeStyle = '#fde047';
            ctx.shadowColor = '#f59e0b';
            ctx.shadowBlur = 16;
            ctx.lineWidth = 3.5;
            for (let i = 0; i < 8; i++) {
              const a = (i * Math.PI * 2) / 8 + 0.25;
              ctx.beginPath();
              ctx.moveTo(cx, cy + 25);
              for (let s = 1; s <= 4; s++) {
                const r = s * 68 * ft;
                const j = (s % 2 === 0 ? 1 : -1) * 14;
                ctx.lineTo(cx + Math.cos(a) * r + Math.sin(a) * j, cy + 25 + Math.sin(a) * r * 0.52);
              }
              ctx.stroke();
            }
            ctx.restore();
          }
          // Bouncing music notes
          ctx.save();
          ctx.font = '800 24px "Be Vietnam Pro", sans-serif';
          ctx.textAlign = 'center';
          for (let i = 0; i < 12; i++) {
            const a = (i * Math.PI * 2) / 12 + time * 1.4;
            const r = 90 + t * 240;
            ctx.globalAlpha = Math.max(0, 1 - t * 0.85);
            ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#f472b6';
            ctx.fillText(i % 2 === 0 ? '♫' : '♪', cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.68);
          }
          ctx.restore();
          break;
        }

        case 'storm_bolt': {
          // AO SHIN — THIÊN LÔI HỦY DIỆT: Twin storm vortices + 6 descending celestial dragon lightning bolts!
          const boltAlpha = Math.max(0, 1 - Math.max(0, t - 0.65) / 0.35);
          ctx.save();
          ctx.globalAlpha = boltAlpha;
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 26;
          for (let b = 0; b < 6; b++) {
            const delay = b * 0.08;
            if (t < delay) continue;
            const prog = Math.min(1, (t - delay) / 0.22);
            const sx = cx + (b - 2.5) * 125;
            const sy = 0;
            const tx = cx + (b - 2.5) * 32;
            const ty = cy + 30;
            for (const [lw, col] of [
              [14, '#0284c7'],
              [7, '#38bdf8'],
              [3, '#ffffff'],
            ] as const) {
              ctx.strokeStyle = col;
              ctx.lineWidth = lw;
              ctx.beginPath();
              ctx.moveTo(sx, sy);
              const segs = 8;
              for (let s = 1; s <= segs; s++) {
                const f = (s / segs) * prog;
                const jx = Math.sin(nowMs * 0.045 + b * 5 + s * 3.7) * 26 * (1 - f * 0.5);
                ctx.lineTo(sx + (tx - sx) * f + jx, sy + (ty - sy) * f);
              }
              ctx.stroke();
            }
          }
          // Swirling electric storm ring
          ctx.strokeStyle = '#67e8f9';
          ctx.lineWidth = 4;
          for (let r = 0; r < 3; r++) {
            ctx.beginPath();
            ctx.arc(cx, cy, 85 + r * 55 + Math.sin(time * 12 + r) * 8, time * 5 + r, time * 5 + r + Math.PI * 1.3);
            ctx.stroke();
          }
          ctx.restore();
          break;
        }

        case 'fox_star': {
          // CHIBI AHRI — HỒ LY TINH QUANG: 9 crystal spirit fox orbs spiraling inward -> heart supernova!
          const convergeT = Math.min(1, t / 0.48);
          const burstT = t > 0.45 ? Math.min(1, (t - 0.45) / 0.55) : 0;
          for (let i = 0; i < 9; i++) {
            const baseA = (i * Math.PI * 2) / 9 + time * 4.2;
            const dist = burstT > 0 ? burstT * 310 : (1 - convergeT) * 260 + 28;
            const ox = cx + Math.cos(baseA) * dist;
            const oy = cy + Math.sin(baseA) * dist * 0.72;
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - burstT * 0.85);
            const og = ctx.createRadialGradient(ox, oy, 2, ox, oy, 22);
            og.addColorStop(0, '#ffffff');
            og.addColorStop(0.4, i % 2 === 0 ? '#f472b6' : '#38bdf8');
            og.addColorStop(1, 'rgba(168, 85, 247, 0)');
            ctx.fillStyle = og;
            ctx.beginPath();
            ctx.arc(ox, oy, 22, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          if (burstT > 0) {
            ctx.save();
            ctx.globalAlpha = 1 - burstT;
            ctx.strokeStyle = '#f472b6';
            ctx.shadowColor = '#f472b6';
            ctx.shadowBlur = 28;
            ctx.lineWidth = 6 * (1 - burstT);
            drawHeart(ctx, cx, cy, 45 + burstT * 190);
            ctx.stroke();
            for (let s = 0; s < 14; s++) {
              const a = (s * Math.PI * 2) / 14 + burstT * 1.2;
              ctx.fillStyle = s % 2 === 0 ? '#f9a8d4' : '#fde047';
              drawStar(ctx, cx + Math.cos(a) * (40 + burstT * 270), cy + Math.sin(a) * (40 + burstT * 210), 12 * (1 - burstT * 0.4), 5 * (1 - burstT * 0.4), 5, a);
              ctx.fill();
            }
            ctx.restore();
          }
          break;
        }

        case 'mochi_roll': {
          // DANGO — CÚ LĂN NGỌT NGÀO: Giant rainbow-pastel mochi comet bouncing & exploding into sweet confetti!
          const rollT = Math.min(1, t / 0.52);
          const popT = t > 0.48 ? Math.min(1, (t - 0.48) / 0.52) : 0;
          const colors = ['#f9a8d4', '#fde047', '#67e8f9', '#86efac', '#c4b5fd'];
          if (rollT < 1) {
            const mx = cx - w * 0.45 + w * 0.45 * rollT;
            const my = cy - Math.abs(Math.sin(rollT * Math.PI * 3)) * 120;
            for (let tr = 1; tr <= 6; tr++) {
              const f = Math.max(0, rollT - tr * 0.04);
              const tx = cx - w * 0.45 + w * 0.45 * f;
              const ty = cy - Math.abs(Math.sin(f * Math.PI * 3)) * 120;
              ctx.fillStyle = colors[tr % colors.length];
              ctx.globalAlpha = 0.55 - tr * 0.08;
              ctx.beginPath();
              ctx.arc(tx, ty, 34 - tr * 3.5, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.globalAlpha = 1;
            ctx.save();
            ctx.translate(mx, my);
            ctx.rotate(time * 16);
            ctx.fillStyle = '#fbcfe8';
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(0, 0, 36, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
          if (popT > 0) {
            ctx.save();
            ctx.globalAlpha = 1 - popT;
            for (let k = 0; k < 28; k++) {
              const a = (k * Math.PI * 2) / 28 + 0.2;
              const r = 30 + popT * (200 + (k % 5) * 42);
              ctx.fillStyle = colors[k % colors.length];
              drawStar(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.78, 12 * (1 - popT * 0.35), 5 * (1 - popT * 0.35), 5, a + popT * 3);
              ctx.fill();
            }
            ctx.restore();
          }
          break;
        }

        case 'sonic_bubbles': {
          // POGGLES — BONG BÓNG SIÊU THANH: Expanding supersonic equalizer waves + glowing neon bubbles!
          for (let r = 0; r < 5; r++) {
            const p = (t * 1.8 + r * 0.2) % 1;
            ctx.save();
            ctx.globalAlpha = (1 - p) * 0.85;
            ctx.strokeStyle = r % 2 === 0 ? '#2dd4bf' : '#c084fc';
            ctx.shadowColor = r % 2 === 0 ? '#2dd4bf' : '#c084fc';
            ctx.shadowBlur = 18;
            ctx.lineWidth = 5 * (1 - p * 0.5);
            ctx.beginPath();
            ctx.arc(cx, cy, 40 + p * 330, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
          for (let b = 0; b < 22; b++) {
            const a = (b * Math.PI * 2) / 22 + Math.sin(time * 2 + b) * 0.15;
            const d = 55 + t * (190 + (b % 4) * 55);
            const bx = cx + Math.cos(a) * d;
            const by = cy + Math.sin(a) * d * 0.74;
            const br = 10 + (b % 4) * 6;
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - t * 0.8);
            const bg2 = ctx.createRadialGradient(bx - br * 0.3, by - br * 0.3, 1, bx, by, br);
            bg2.addColorStop(0, '#ffffff');
            bg2.addColorStop(0.45, b % 2 === 0 ? 'rgba(45, 212, 191, 0.55)' : 'rgba(192, 132, 252, 0.55)');
            bg2.addColorStop(1, 'rgba(56, 189, 248, 0.1)');
            ctx.fillStyle = bg2;
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(bx, by, br, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
          break;
        }

        case 'poro_barrage': {
          // PORO — ĐẠI PHÁO PORO: Royal golden cannon blasts shooting giant fluffy star-poros & confetti!
          const cols = ['#fde047', '#f472b6', '#38bdf8', '#ffffff', '#fb923c'];
          for (let i = 0; i < 24; i++) {
            const a = (i * Math.PI * 2) / 24 + 0.12;
            const d = 30 + t * (260 + (i % 4) * 52);
            const px = cx + Math.cos(a) * d;
            const py = cy + Math.sin(a) * d * 0.72 - Math.sin(t * Math.PI) * 35;
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - Math.max(0, t - 0.55) / 0.45);
            if (i % 3 === 0) {
              // Cute glowing mini Poro cannonball!
              ctx.fillStyle = '#ffffff';
              ctx.shadowColor = '#facc15';
              ctx.shadowBlur = 16;
              ctx.beginPath();
              ctx.arc(px, py, 14, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#0f172a';
              ctx.beginPath();
              ctx.arc(px - 4, py - 2, 2, 0, Math.PI * 2);
              ctx.arc(px + 4, py - 2, 2, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#f472b6';
              ctx.beginPath();
              ctx.ellipse(px, py + 4, 3.5, 4.5, 0, 0, Math.PI * 2);
              ctx.fill();
            } else {
              ctx.fillStyle = cols[i % cols.length];
              drawStar(ctx, px, py, 11, 5, 5, a + time * 4);
              ctx.fill();
            }
            ctx.restore();
          }
          break;
        }

        case 'neon_tempest': {
          // CHIBI YASUO — TRĂN TRỐI NEON: Cyberpunk wind tornado + 5 rapid diagonal neon katana slashes!
          // Swirling cyan tornado rings
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - Math.max(0, t - 0.6) / 0.4);
          for (let i = 0; i < 6; i++) {
            const ry = cy + 95 - i * 36;
            const rx = 45 + i * 26;
            ctx.strokeStyle = i % 2 === 0 ? '#22d3ee' : '#e879f9';
            ctx.shadowColor = '#22d3ee';
            ctx.shadowBlur = 18;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.ellipse(cx + Math.sin(time * 14 + i) * 16, ry, rx, rx * 0.25, 0, time * 7 + i, time * 7 + i + Math.PI * 1.45);
            ctx.stroke();
          }
          // 5 rapid neon katana cuts across screen
          const cuts: Array<[number, number, number, number, number, string]> = [
            [cx - 320, cy - 160, cx + 320, cy + 120, 0.14, '#22d3ee'],
            [cx + 300, cy - 170, cx - 290, cy + 150, 0.24, '#e879f9'],
            [cx - 340, cy + 40, cx + 340, cy - 90, 0.34, '#38bdf8'],
            [cx - 210, cy - 220, cx + 220, cy + 220, 0.44, '#facc15'],
            [cx + 350, cy + 80, cx - 350, cy - 60, 0.54, '#22d3ee'],
          ];
          for (const [x1, y1, x2, y2, delay, col] of cuts) {
            if (t < delay) continue;
            const p = Math.min(1, (t - delay) / 0.14);
            const fade = Math.max(0, 1 - (t - delay) / 0.55);
            ctx.globalAlpha = fade;
            ctx.strokeStyle = col;
            ctx.shadowColor = col;
            ctx.shadowBlur = 24;
            ctx.lineWidth = 14 * fade;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x1 + (x2 - x1) * p, y1 + (y2 - y1) * p);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 4 * fade;
            ctx.stroke();
          }
          ctx.restore();
          break;
        }

        case 'mega_rocket': {
          // CHIBI JINX — TÊN LỬA ĐẠN ĐẠO SIÊU KHỦNG: Giant grinning shark rocket flying in -> neon mushroom BOOM!
          const flyT = Math.min(1, t / 0.42);
          const boomT = t > 0.38 ? Math.min(1, (t - 0.38) / 0.62) : 0;
          if (flyT < 1) {
            const rx = cx - w * 0.48 + w * 0.48 * flyT;
            const ry = cy - h * 0.36 + h * 0.36 * flyT;
            const ang = Math.atan2(h * 0.36, w * 0.48);
            ctx.save();
            ctx.translate(rx, ry);
            ctx.rotate(ang);
            // Exhaust fire trail
            const eg = ctx.createLinearGradient(-150, 0, -25, 0);
            eg.addColorStop(0, 'rgba(236, 72, 153, 0)');
            eg.addColorStop(0.5, '#f97316');
            eg.addColorStop(1, '#fef08a');
            ctx.strokeStyle = eg;
            ctx.lineWidth = 28;
            ctx.beginPath();
            ctx.moveTo(-150, 0);
            ctx.lineTo(-24, 0);
            ctx.stroke();
            // Shark Rocket body
            ctx.fillStyle = '#0ea5e9';
            ctx.strokeStyle = '#ec4899';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(6, 0, 38, 17, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            // Grinning shark teeth + neon eye
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(10, 4, 24, 6);
            ctx.fillStyle = '#ec4899';
            ctx.beginPath();
            ctx.arc(20, -5, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          if (boomT > 0) {
            const r = 30 + boomT * 310;
            const expG = ctx.createRadialGradient(cx, cy, 10, cx, cy, r);
            expG.addColorStop(0, `rgba(255, 255, 255, ${(1 - boomT) * 0.95})`);
            expG.addColorStop(0.32, `rgba(250, 204, 21, ${(1 - boomT) * 0.88})`);
            expG.addColorStop(0.62, `rgba(236, 72, 153, ${(1 - boomT) * 0.72})`);
            expG.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.fillStyle = expG;
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.fill();
            // Comic graffiti stars & "BOOM!" burst
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - boomT * 0.85);
            for (let s = 0; s < 16; s++) {
              const a = (s * Math.PI * 2) / 16 + boomT * 0.8;
              ctx.fillStyle = s % 2 === 0 ? '#ec4899' : '#38bdf8';
              drawStar(ctx, cx + Math.cos(a) * (r * 0.85), cy + Math.sin(a) * (r * 0.65), 14 * (1 - boomT * 0.4), 6 * (1 - boomT * 0.4), 5, a);
              ctx.fill();
            }
            ctx.restore();
          }
          break;
        }
      }

      ctx.restore();
      if (elapsed < durationMs + 200) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [event]);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 35,
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
        }}
      />

      {/* Foreground Tactician Chibi Portrait + Dramatic Finisher Title */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          animation: 'pulse 0.9s ease-in-out infinite alternate',
        }}
      >
        <div
          style={{
            width: 132,
            height: 132,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${event.tactician.accentColor}44 0%, rgba(7, 11, 22, 0.95) 75%)`,
            border: `4px solid ${event.tactician.accentColor}`,
            boxShadow: `0 0 42px ${event.tactician.accentColor}, 0 0 18px ${event.tactician.primaryColor}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 8,
            marginBottom: 12,
          }}
        >
          <img
            src={getTacticianPortraitSrc(event.tactician.id)}
            alt={event.tactician.name}
            style={{
              width: 112,
              height: 112,
              objectFit: 'contain',
              filter: 'drop-shadow(0 6px 14px rgba(0, 0, 0, 0.9))',
            }}
          />
        </div>

        <div
          style={{
            fontSize: 12.5,
            fontWeight: 800,
            color: '#f8fafc',
            letterSpacing: 3,
            textShadow: '0 2px 10px rgba(0, 0, 0, 0.95)',
            marginBottom: 5,
          }}
        >
          {event.tactician.icon} {event.tactician.name.toUpperCase()} · KẾT LIỄU!
        </div>

        <div
          className="pixel-font"
          style={{
            fontSize: 24,
            fontWeight: 900,
            color: event.tactician.accentColor,
            textShadow: `0 0 24px ${event.tactician.primaryColor}, 0 4px 16px rgba(0,0,0,0.95)`,
            marginBottom: 12,
            padding: '0 16px',
          }}
        >
          ⚡ {event.tactician.finisherName} ⚡
        </div>

        <div
          style={{
            padding: '8px 22px',
            background: 'rgba(8, 12, 26, 0.92)',
            border: `2px solid ${event.tactician.accentColor}`,
            borderRadius: 10,
            boxShadow: `0 0 24px ${event.tactician.accentColor}66`,
            fontSize: 14,
            fontWeight: 800,
            color: '#fef08a',
          }}
        >
          {event.isVictoryFinal
            ? '🏆 QUÉT SẠCH SÂN KHẤU — TOP #1 NHẠC HỘI MUÔN MÀU!'
            : `💥 ${event.victimName} ĐÃ BỊ LOẠI KHỎI CUỘC CHƠI!`}
        </div>
      </div>
    </div>
  );
};
