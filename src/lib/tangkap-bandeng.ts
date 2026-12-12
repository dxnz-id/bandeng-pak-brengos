// Aturan permainan "Tangkap Bandeng" yang tidak menyentuh DOM,
// supaya bisa diuji tanpa browser.

export type Fish = {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
};

export const CANVAS_WIDTH = 480;
export const CANVAS_HEIGHT = 520;
export const BASKET_WIDTH = 104;
export const BASKET_HEIGHT = 26;
export const BASKET_Y = CANVAS_HEIGHT - 52;
export const GAME_SECONDS = 30;

/** Jaga keranjang tetap di dalam papan. */
export function clampBasketX(
  x: number,
  width = BASKET_WIDTH,
  canvasWidth = CANVAS_WIDTH,
): number {
  const min = width / 2;
  const max = canvasWidth - width / 2;
  return Math.min(max, Math.max(min, x));
}

/** Bandeng dianggap tertangkap kalau badannya menyentuh bibir keranjang. */
export function isCaught(
  fish: Fish,
  basketX: number,
  basketY = BASKET_Y,
  basketWidth = BASKET_WIDTH,
  basketHeight = BASKET_HEIGHT,
): boolean {
  const withinX = Math.abs(fish.x - basketX) <= basketWidth / 2 + fish.r * 0.5;
  const withinY =
    fish.y + fish.r >= basketY && fish.y - fish.r <= basketY + basketHeight;
  return withinX && withinY;
}

/** Posisi horizontal bandeng baru, tidak menempel ke tepi papan. */
export function spawnFishX(
  random: () => number = Math.random,
  canvasWidth = CANVAS_WIDTH,
): number {
  const margin = 34;
  return margin + random() * (canvasWidth - margin * 2);
}

/** Jarak antar-bandeng mengecil seiring waktu: 720ms -> 360ms. */
export function spawnIntervalMs(
  elapsed: number,
  duration = GAME_SECONDS,
): number {
  const t = Math.min(1, Math.max(0, elapsed / duration));
  return 720 - 360 * t;
}

/** Kecepatan jatuh naik pelan-pelan, sedikit diacak tiap bandeng. */
export function fishSpeed(
  elapsed: number,
  random: () => number = Math.random,
  duration = GAME_SECONDS,
): number {
  const t = Math.min(1, Math.max(0, elapsed / duration));
  return 105 + 135 * t + random() * 35;
}

/** Sisa waktu dalam detik, tidak pernah negatif. */
export function remainingSeconds(
  elapsed: number,
  duration = GAME_SECONDS,
): number {
  return Math.max(0, duration - elapsed);
}
