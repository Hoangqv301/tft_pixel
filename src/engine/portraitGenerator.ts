import { getRiotItemIconUrl } from '../data/items';
import riotArtMapJson from '../data/riotArtMap.json';
import set19ArtMapJson from '../data/set19ArtMap.json';
import { ChampionDef, ItemId, TacticianId } from '../types/game';

interface Set19ArtEntry {
  ddId: string;
  name: string;
  splashFile: string;
  url: string;
}

interface RiotArtEntry {
  key: string;
  skin: number;
  skinName: string;
}

const DDRAGON_VER = '16.23.1';
const SET19_ART_MAP = set19ArtMapJson as Record<string, Set19ArtEntry>;
const RIOT_ART_MAP = riotArtMapJson as Record<string, RiotArtEntry>;

const LOCAL_HD_FALLBACKS = new Set([
  'kobuko',
  'tibbers',
  'alune',
  'locke',
  'baron_nashor',
  'smeech',
]);

/**
 * Returns the 100% OFFICIAL Riot TFT Set 19 Shop Splash URL (256x152) for all 94 champions!
 * Example: https://ddragon.leagueoflegends.com/cdn/16.23.1/img/tft-champion/DA_19_Ahri_Splash.png
 */
export function getChampionSplashSrc(champ: ChampionDef | string): string {
  const id = typeof champ === 'string' ? champ : champ.id;
  const s19 = SET19_ART_MAP[id];
  if (s19?.url) return s19.url;
  return getChampionFallbackSrc(id);
}

/**
 * Returns the official TFT Set 19 champion artwork URL (crop biased right-center 72% 24% on faces).
 */
export function getChampionPortraitSrc(champ: ChampionDef | string): string {
  return getChampionSplashSrc(champ);
}

/**
 * Fallback URL if a Set 19 CDN splash ever fails to load.
 */
export function getChampionFallbackSrc(champ: ChampionDef | string): string {
  const id = typeof champ === 'string' ? champ : champ.id;
  if (LOCAL_HD_FALLBACKS.has(id)) {
    return `/assets/hd/${id}.jpg`;
  }
  const entry = RIOT_ART_MAP[id];
  if (entry) {
    return `https://ddragon.leagueoflegends.com/cdn/${DDRAGON_VER}/img/champion/${entry.key}.png`;
  }
  return `/assets/hd/baron_nashor.jpg`;
}

export function getTacticianPortraitSrc(tacticianId: TacticianId): string {
  return `/assets/chibi/tactician_${tacticianId}.png`;
}

// === OFFICIAL SET 19 IMAGE CACHE + AUTOMATIC PIXEL-ART HEAD & PALETTE EXTRACTOR ===
export interface ExtractedPixelChampionArt {
  pixelHead: HTMLCanvasElement; // 18x18 crisp quantized pixel-art bust/head with dark 1px outline
  outfitPrimary: string;
  outfitSecondary: string;
  trimColor: string;
  hairColor: string;
}

const imageCache = new Map<string, HTMLImageElement>();
const pixelArtCache = new Map<string, ExtractedPixelChampionArt>();
const loadingSet = new Set<string>();

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function colorSaturation(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max === 0 ? 0 : (max - min) / max;
}

/**
 * Samples the champion's REAL official Set 19 Splash (256x152) to produce:
 * 1. A razor-sharp 18x18 16-bit Pixel-Art Head/Face sprite (quantized palette + contrast boost + 1px ink outline)
 * 2. Exact Set 19 outfitPrimary, outfitSecondary, hairColor, and vibrant trimColor for the full-body pixel rig!
 */
function extractPixelArtFromSet19Splash(img: HTMLImageElement): ExtractedPixelChampionArt | null {
  try {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) return null;

    // 1. Sample 32x32 working buffer of the full splash for accurate Set 19 palette extraction
    const sampleC = document.createElement('canvas');
    sampleC.width = 40;
    sampleC.height = 24;
    const sctx = sampleC.getContext('2d', { willReadFrequently: true });
    if (!sctx) return null;
    sctx.drawImage(img, 0, 0, 40, 24);
    const sData = sctx.getImageData(0, 0, 40, 24).data;

    // Region helper: pick most vivid representative color in a normalized rectangle
    const sampleRegion = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      mode: 'vivid' | 'mid' | 'dark'
    ): [number, number, number] => {
      let bestScore = -1;
      let best: [number, number, number] = [96, 130, 190];
      let sumR = 0, sumG = 0, sumB = 0, cnt = 0;

      for (let y = Math.floor(y0 * 24); y < Math.ceil(y1 * 24); y++) {
        for (let x = Math.floor(x0 * 40); x < Math.ceil(x1 * 40); x++) {
          const idx = (y * 40 + x) * 4;
          const r = sData[idx];
          const g = sData[idx + 1];
          const b = sData[idx + 2];
          const luma = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
          const sat = colorSaturation(r, g, b);

          if (mode === 'mid' && luma > 0.18 && luma < 0.82) {
            sumR += r; sumG += g; sumB += b; cnt++;
          }
          let score = 0;
          if (mode === 'vivid') {
            score = sat * 1.8 + (luma > 0.35 && luma < 0.88 ? 0.8 : 0);
          } else if (mode === 'dark') {
            score = (1 - Math.abs(luma - 0.25)) + sat * 0.5;
          } else {
            score = sat * 1.1 + (1 - Math.abs(luma - 0.48));
          }
          if (score > bestScore) {
            bestScore = score;
            best = [r, g, b];
          }
        }
      }
      if (mode === 'mid' && cnt > 4) {
        // Blend average with vivid peak so outfit stays rich & readable
        return [
          (sumR / cnt) * 0.45 + best[0] * 0.55,
          (sumG / cnt) * 0.45 + best[1] * 0.55,
          (sumB / cnt) * 0.45 + best[2] * 0.55,
        ];
      }
      return best;
    };

    // Official Riot TFT Set 19 splashes place the champion's head at right-upper (x: 52..92%, y: 4..55%)
    // and their outfit/shoulders right below (x: 48..95%, y: 50..96%)!
    const hairRgb = sampleRegion(0.54, 0.04, 0.88, 0.34, 'mid');
    const outfitPrimRgb = sampleRegion(0.46, 0.48, 0.94, 0.96, 'mid');
    const outfitSecRgb = sampleRegion(0.46, 0.55, 0.94, 0.98, 'dark');
    const trimRgb = sampleRegion(0.35, 0.08, 0.96, 0.92, 'vivid');

    // 2. Build crisp 28x28 high-clarity Pixel-Art Head Sprite cropped right onto the Set 19 champion's face!
    const SIZE = 28;
    const headC = document.createElement('canvas');
    headC.width = SIZE;
    headC.height = SIZE;
    const hctx = headC.getContext('2d', { willReadFrequently: true });
    if (!hctx) return null;

    // Crop square centered on face (for 256x152 splash, x≈72%, y≈36%, size≈116px)
    const isWideSplash = iw > ih * 1.25;
    const cropSize = isWideSplash ? ih * 0.76 : Math.min(iw, ih) * 0.8;
    const srcX = isWideSplash
      ? Math.max(0, Math.min(iw - cropSize, iw * 0.72 - cropSize * 0.5))
      : (iw - cropSize) * 0.5;
    const srcY = isWideSplash
      ? Math.max(0, Math.min(ih - cropSize, ih * 0.35 - cropSize * 0.5))
      : Math.max(0, (ih - cropSize) * 0.2);

    // Draw into inner 26x26 area (leaving 1px margin for crisp dark ink outline)
    hctx.imageSmoothingEnabled = true;
    hctx.imageSmoothingQuality = 'high';
    hctx.drawImage(img, srcX, srcY, cropSize, cropSize, 1, 1, SIZE - 2, SIZE - 2);

    // Refine with crisp shading + vibrancy boost + clean chibi silhouette + 1.2px ink border!
    const imgData = hctx.getImageData(0, 0, SIZE, SIZE);
    const d = imgData.data;
    const cx = (SIZE - 1) / 2;
    const cy = (SIZE - 1) / 2;
    const innerR = 12.1;
    const outerR = 13.55;

    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const idx = (y * SIZE + x) * 4;
        const dist = Math.hypot(x - cx, y - cy);
        if (dist > outerR) {
          d[idx + 3] = 0; // transparent outside chibi head
        } else if (dist > innerR) {
          // Crisp dark RPG ink outline
          d[idx] = 11;
          d[idx + 1] = 15;
          d[idx + 2] = 28;
          d[idx + 3] = 255;
        } else {
          // Crisp 28x28 palette refinement + vibrancy pop so champion faces read unmistakably!
          let r = d[idx];
          let g = d[idx + 1];
          let b = d[idx + 2];
          const avg = (r + g + b) / 3;
          r = avg + (r - avg) * 1.2;
          g = avg + (g - avg) * 1.2;
          b = avg + (b - avg) * 1.2;
          r = Math.round(Math.max(0, Math.min(255, (r - 128) * 1.12 + 132)) / 14) * 14;
          g = Math.round(Math.max(0, Math.min(255, (g - 128) * 1.12 + 132)) / 14) * 14;
          b = Math.round(Math.max(0, Math.min(255, (b - 128) * 1.12 + 132)) / 14) * 14;
          d[idx] = Math.min(255, r);
          d[idx + 1] = Math.min(255, g);
          d[idx + 2] = Math.min(255, b);
          d[idx + 3] = 255;
        }
      }
    }
    hctx.putImageData(imgData, 0, 0);

    return {
      pixelHead: headC,
      hairColor: rgbToHex(hairRgb[0], hairRgb[1], hairRgb[2]),
      outfitPrimary: rgbToHex(outfitPrimRgb[0], outfitPrimRgb[1], outfitPrimRgb[2]),
      outfitSecondary: rgbToHex(outfitSecRgb[0] * 0.72, outfitSecRgb[1] * 0.72, outfitSecRgb[2] * 0.72),
      trimColor: rgbToHex(
        Math.min(255, trimRgb[0] * 1.15),
        Math.min(255, trimRgb[1] * 1.15),
        Math.min(255, trimRgb[2] * 1.15)
      ),
    };
  } catch {
    return null;
  }
}

function loadCachedImage(
  cacheKey: string,
  primaryUrl: string,
  fallbackUrl?: string,
  extractChampId?: string
): HTMLImageElement | null {
  const existing = imageCache.get(cacheKey);
  if (existing) return existing;
  if (loadingSet.has(cacheKey)) return null;

  loadingSet.add(cacheKey);
  const img = new Image();
  if (primaryUrl.startsWith('http')) {
    img.crossOrigin = 'anonymous';
  }
  img.onload = () => {
    imageCache.set(cacheKey, img);
    if (extractChampId && !pixelArtCache.has(extractChampId)) {
      const px = extractPixelArtFromSet19Splash(img);
      if (px) pixelArtCache.set(extractChampId, px);
    }
  };
  img.onerror = () => {
    if (fallbackUrl && fallbackUrl !== primaryUrl) {
      const fb = new Image();
      if (fallbackUrl.startsWith('http')) fb.crossOrigin = 'anonymous';
      fb.onload = () => {
        imageCache.set(cacheKey, fb);
        if (extractChampId && !pixelArtCache.has(extractChampId)) {
          const px = extractPixelArtFromSet19Splash(fb);
          if (px) pixelArtCache.set(extractChampId, px);
        }
      };
      fb.src = fallbackUrl;
    }
  };
  img.src = primaryUrl;
  return null;
}

export function getLoadedChampionImage(champ: ChampionDef): HTMLImageElement | null {
  return loadCachedImage(
    `champ:${champ.id}`,
    getChampionSplashSrc(champ),
    getChampionFallbackSrc(champ),
    champ.id
  );
}

export function getChampionPixelArt(champ: ChampionDef): ExtractedPixelChampionArt | null {
  const existing = pixelArtCache.get(champ.id);
  if (existing) return existing;
  // Trigger async load if not yet started
  getLoadedChampionImage(champ);
  return null;
}

export function getLoadedTacticianImage(tacticianId: TacticianId): HTMLImageElement | null {
  return loadCachedImage(
    `tact_chibi:${tacticianId}`,
    `/assets/chibi/tactician_${tacticianId}.png`,
    '/assets/chibi/tactician_pengu.png'
  );
}

export function getLoadedItemImage(itemId: ItemId): HTMLImageElement | null {
  const url = getRiotItemIconUrl(itemId);
  if (!url) return null;
  return loadCachedImage(`item:${itemId}`, url);
}

/**
 * Loads & caches the transparent AI-crafted 2D Chibi sprite (`/assets/chibi/<champId>.png`)
 * for all 94 Set 19 champions and 9 PvE monsters!
 */
export function getLoadedChibiSprite(champId: string): HTMLImageElement | null {
  if (!SET19_ART_MAP[champId] && !champId.startsWith('pve_')) return null;
  return loadCachedImage(`chibi:${champId}`, `/assets/chibi/${champId}.png`);
}

export function getChampionPortraitCanvas(champ: ChampionDef): HTMLImageElement | null {
  return getLoadedChampionImage(champ);
}
