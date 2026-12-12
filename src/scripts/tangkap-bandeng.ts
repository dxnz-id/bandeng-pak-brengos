import {
  BASKET_HEIGHT,
  BASKET_WIDTH,
  BASKET_Y,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  GAME_SECONDS,
  clampBasketX,
  fishSpeed,
  isCaught,
  remainingSeconds,
  spawnFishX,
  spawnIntervalMs,
  type Fish,
} from "../lib/tangkap-bandeng";

const BEST_KEY = "bandeng:rekor";
const MOVE_SPEED = 460;

type Game = {
  fish: Fish[];
  score: number;
  elapsed: number;
  basketX: number;
  targetX: number;
  spawnIn: number;
  last: number;
  raf: number;
  running: boolean;
};

function byId<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Elemen #${id} tidak ditemukan`);
  return node as T;
}

function readBest(): number {
  try {
    const value = Number.parseInt(localStorage.getItem(BEST_KEY) ?? "", 10);
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

function writeBest(score: number): void {
  try {
    localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // localStorage bisa diblokir; rekor cukup hilang, permainan tetap jalan.
  }
}

export function initTangkapBandeng(): void {
  const dialog = byId<HTMLDialogElement>("game");
  const canvas = byId<HTMLCanvasElement>("papan");
  const scoreOut = byId<HTMLElement>("skor");
  const timeOut = byId<HTMLElement>("waktu");
  const bestOut = byId<HTMLElement>("rekor");
  const startBtn = byId<HTMLButtonElement>("mulai");
  const closeBtn = byId<HTMLButtonElement>("tutup-game");
  // Kanvas 2D selalu tersedia di browser yang mendukung <dialog>.
  const ctx = canvas.getContext("2d")!;

  const keys = new Set<string>();
  let game: Game | null = null;

  function fitCanvas(): void {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(CANVAS_WIDTH * dpr);
    canvas.height = Math.round(CANVAS_HEIGHT * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawBackground(): void {
    const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    gradient.addColorStop(0, "#1d1a0e");
    gradient.addColorStop(1, "#141107");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.strokeStyle = "rgba(233,178,60,.08)";
    ctx.lineWidth = 1;
    for (let line = 0; line < 5; line += 1) {
      const base = 70 + line * 92;
      ctx.beginPath();
      for (let x = 0; x <= CANVAS_WIDTH; x += 16) {
        const y = base + Math.sin((x + line * 40) / 34) * 4;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  function drawBasket(x: number): void {
    ctx.save();
    ctx.translate(x, BASKET_Y);

    ctx.fillStyle = "#b3261e";
    ctx.beginPath();
    ctx.moveTo(-BASKET_WIDTH / 2, 0);
    ctx.lineTo(BASKET_WIDTH / 2, 0);
    ctx.lineTo(BASKET_WIDTH / 2 - 10, BASKET_HEIGHT);
    ctx.lineTo(-BASKET_WIDTH / 2 + 10, BASKET_HEIGHT);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(246,236,210,.45)";
    ctx.lineWidth = 1.5;
    for (let row = 1; row < 4; row += 1) {
      const y = (BASKET_HEIGHT / 4) * row;
      const inset = (10 / BASKET_HEIGHT) * y;
      ctx.beginPath();
      ctx.moveTo(-BASKET_WIDTH / 2 + inset, y);
      ctx.lineTo(BASKET_WIDTH / 2 - inset, y);
      ctx.stroke();
    }

    ctx.fillStyle = "#e9b23c";
    ctx.fillRect(-BASKET_WIDTH / 2 - 4, -6, BASKET_WIDTH + 8, 7);
    ctx.restore();
  }

  function drawFish(fish: Fish, time: number): void {
    const wag = Math.sin(time / 140 + fish.phase) * 0.22;
    ctx.save();
    ctx.translate(fish.x, fish.y);
    ctx.rotate(wag + Math.sin(time / 900 + fish.phase) * 0.06);

    ctx.fillStyle = "#e9b23c";
    ctx.beginPath();
    ctx.moveTo(-fish.r * 0.85, 0);
    ctx.lineTo(-fish.r * 1.5, -fish.r * 0.55);
    ctx.lineTo(-fish.r * 1.5, fish.r * 0.55);
    ctx.closePath();
    ctx.fill();

    const body = ctx.createLinearGradient(-fish.r, 0, fish.r, 0);
    body.addColorStop(0, "#f6ecd2");
    body.addColorStop(0.45, "#efc15b");
    body.addColorStop(1, "#b9771f");
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 0, fish.r, fish.r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(35,29,16,.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -fish.r * 0.55);
    ctx.quadraticCurveTo(fish.r * 0.15, -fish.r * 0.82, fish.r * 0.32, -fish.r * 0.5);
    ctx.stroke();

    ctx.fillStyle = "#231d10";
    ctx.beginPath();
    ctx.arc(fish.r * 0.42, -fish.r * 0.16, Math.max(2, fish.r * 0.09), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function render(current: Game, time: number): void {
    drawBackground();
    for (const fish of current.fish) drawFish(fish, time);
    drawBasket(current.basketX);
  }

  function drawOverlay(title: string, subtitle: string): void {
    ctx.fillStyle = "rgba(20,17,7,.8)";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.textAlign = "center";
    ctx.fillStyle = "#e9b23c";
    ctx.font = "700 42px Fraunces, Georgia, serif";
    ctx.fillText(title, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 6);
    ctx.fillStyle = "#f6ecd2";
    ctx.font = "400 18px Figtree, system-ui, sans-serif";
    ctx.fillText(subtitle, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 32);
    ctx.textAlign = "start";
  }

  function endGame(): void {
    if (!game) return;
    game.running = false;
    cancelAnimationFrame(game.raf);

    const finalScore = game.score;
    render(game, performance.now());
    drawOverlay("Waktu habis!", `${finalScore} bandeng tertangkap`);

    if (finalScore > readBest()) {
      writeBest(finalScore);
      bestOut.textContent = String(finalScore);
    }
    startBtn.disabled = false;
    startBtn.textContent = "Main lagi";
  }

  function update(current: Game, dt: number, time: number): void {
    current.elapsed += dt;
    if (current.elapsed >= GAME_SECONDS) {
      endGame();
      return;
    }

    timeOut.textContent = String(Math.ceil(remainingSeconds(current.elapsed)));

    const direction =
      (keys.has("arrowleft") || keys.has("a") ? -1 : 0) +
      (keys.has("arrowright") || keys.has("d") ? 1 : 0);
    if (direction !== 0) {
      current.targetX = clampBasketX(current.targetX + direction * MOVE_SPEED * dt);
    }
    current.basketX = clampBasketX(
      current.basketX + (current.targetX - current.basketX) * Math.min(1, dt * 18),
    );

    current.spawnIn -= dt * 1000;
    if (current.spawnIn <= 0) {
      current.spawnIn = spawnIntervalMs(current.elapsed);
      const radius = 15 + Math.random() * 9;
      current.fish.push({
        x: spawnFishX(),
        y: -radius * 2,
        r: radius,
        speed: fishSpeed(current.elapsed),
        phase: Math.random() * Math.PI * 2,
      });
    }

    for (let index = current.fish.length - 1; index >= 0; index -= 1) {
      const fish = current.fish[index];
      if (!fish) continue;
      fish.y += fish.speed * dt;

      if (isCaught(fish, current.basketX)) {
        current.fish.splice(index, 1);
        current.score += 1;
        scoreOut.textContent = String(current.score);
      } else if (fish.y - fish.r > CANVAS_HEIGHT + 20) {
        current.fish.splice(index, 1);
      }
    }

    render(current, time);
  }

  function frame(now: number): void {
    const current = game;
    if (!current || !current.running) return;
    const dt = Math.min(0.05, Math.max(0, (now - current.last) / 1000));
    current.last = now;
    update(current, dt, now);
    if (!current.running) return;
    current.raf = requestAnimationFrame(frame);
  }

  function startGame(): void {
    if (game) cancelAnimationFrame(game.raf);
    keys.clear();
    game = {
      fish: [],
      score: 0,
      elapsed: 0,
      basketX: CANVAS_WIDTH / 2,
      targetX: CANVAS_WIDTH / 2,
      spawnIn: 450,
      last: performance.now(),
      raf: 0,
      running: true,
    };
    scoreOut.textContent = "0";
    timeOut.textContent = String(GAME_SECONDS);
    bestOut.textContent = String(readBest());
    startBtn.disabled = true;
    startBtn.textContent = "Bermain...";
    fitCanvas();
    game.raf = requestAnimationFrame(frame);
  }

  function stopGame(): void {
    if (game) cancelAnimationFrame(game.raf);
    game = null;
    keys.clear();
    startBtn.disabled = false;
    startBtn.textContent = "Mulai";
  }

  startBtn.addEventListener("click", startGame);
  closeBtn.addEventListener("click", () => dialog.close());

  dialog.addEventListener("close", () => {
    stopGame();
    render({
      fish: [],
      score: 0,
      elapsed: 0,
      basketX: CANVAS_WIDTH / 2,
      targetX: CANVAS_WIDTH / 2,
      spawnIn: 0,
      last: 0,
      raf: 0,
      running: false,
    }, performance.now());
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  dialog.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (key === "arrowleft" || key === "arrowright" || key === "a" || key === "d") {
      event.preventDefault();
      keys.add(key);
    }
  });

  dialog.addEventListener("keyup", (event) => {
    keys.delete(event.key.toLowerCase());
  });

  canvas.addEventListener("pointermove", (event) => {
    if (!game?.running) return;
    const rect = canvas.getBoundingClientRect();
    game.targetX = clampBasketX(
      ((event.clientX - rect.left) / rect.width) * CANVAS_WIDTH,
    );
  });

  canvas.addEventListener("pointerdown", (event) => {
    if (!game?.running) return;
    const rect = canvas.getBoundingClientRect();
    game.targetX = clampBasketX(
      ((event.clientX - rect.left) / rect.width) * CANVAS_WIDTH,
    );
  });

  function openGame(): void {
    if (!dialog.open) dialog.showModal();
    startGame();
  }

  document
    .querySelectorAll<HTMLButtonElement>("[data-game]")
    .forEach((button) => button.addEventListener("click", openGame));

  bestOut.textContent = String(readBest());
  fitCanvas();
}
