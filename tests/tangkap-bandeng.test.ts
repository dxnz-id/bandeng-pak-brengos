import assert from "node:assert/strict";
import test from "node:test";
import {
  BASKET_WIDTH,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  clampBasketX,
  fishSpeed,
  isCaught,
  remainingSeconds,
  spawnFishX,
  spawnIntervalMs,
  type Fish,
} from "../src/lib/tangkap-bandeng.ts";

function fish(overrides: Partial<Fish> = {}): Fish {
  return { x: 240, y: 400, r: 18, speed: 120, phase: 0, ...overrides };
}

test("keranjang tidak bisa keluar papan", () => {
  assert.equal(clampBasketX(-500), BASKET_WIDTH / 2);
  assert.equal(clampBasketX(9999), CANVAS_WIDTH - BASKET_WIDTH / 2);
  assert.equal(clampBasketX(240), 240);
});

test("bandeng tepat di atas keranjang tertangkap", () => {
  const basketY = CANVAS_HEIGHT - 52;
  assert.equal(isCaught(fish({ x: 240, y: basketY - 10 }), 240), true);
});

test("bandeng di sisi papan tidak tertangkap", () => {
  const basketY = CANVAS_HEIGHT - 52;
  assert.equal(isCaught(fish({ x: 40, y: basketY }), 240), false);
});

test("bandeng yang masih jauh di atas belum tertangkap", () => {
  assert.equal(isCaught(fish({ y: 100 }), 240), false);
});

test("posisi spawn selalu di dalam margin papan", () => {
  assert.equal(spawnFishX(() => 0), 34);
  assert.equal(spawnFishX(() => 1), CANVAS_WIDTH - 34);
  const x = spawnFishX(() => 0.5);
  assert.ok(x > 34 && x < CANVAS_WIDTH - 34);
});

test("jarak spawn mengecil dan berhenti di batas", () => {
  assert.equal(spawnIntervalMs(0), 720);
  assert.equal(spawnIntervalMs(30), 360);
  assert.equal(spawnIntervalMs(999), 360);
  assert.ok(spawnIntervalMs(15) < spawnIntervalMs(0));
});

test("kecepatan jatuh naik dan tetap dalam rentang", () => {
  assert.equal(fishSpeed(0, () => 0), 105);
  assert.equal(fishSpeed(30, () => 0), 240);
  assert.equal(fishSpeed(0, () => 0.5), 122.5);
  assert.ok(fishSpeed(20, () => 1) <= 275);
});

test("sisa waktu tidak pernah negatif", () => {
  assert.equal(remainingSeconds(0), 30);
  assert.equal(remainingSeconds(12.4), 17.6);
  assert.equal(remainingSeconds(45), 0);
});
