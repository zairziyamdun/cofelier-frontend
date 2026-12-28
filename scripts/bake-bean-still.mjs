// Снимает первый кадр зерна для телефона: src/views/home/images/bean-still-*.webp.
// Запускать после любых правок вида сцены (lib/bean-*, config/shots.ts), иначе
// подмена картинки на живое 3D станет заметной.
//
//   pnpm build && pnpm start
//   node scripts/bake-bean-still.mjs [http://localhost:3000] [путь к Chrome]
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const url = process.argv[2] ?? "http://localhost:3000";
const chrome =
  process.argv[3] ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9777;
const QUALITY = 0.86;

// Ширина с запасом: на экране картинка стоит по центру, лишнее обрезается.
// Вертикальный кадр не бывает шире своей высоты — дальше это уже «side».
const FRAMES = {
  center: { width: 843, height: 844 },
  side: { width: 1472, height: 640 },
};

// Кадр застывает на первом: без requestAnimationFrame сцена рисует его сама
// один раз (renderOnce) и дальше не идёт. Холст должен помнить нарисованное.
const FREEZE = `
  window.requestAnimationFrame = () => 0;
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, options) {
    return getContext.call(this, type, { ...options, preserveDrawingBuffer: true });
  };`;

const READ = `(async () => {
  const canvas = document.querySelector("[data-hero] canvas");
  if (!document.querySelector("[data-hero-scene-ready]") || !canvas) return "";
  const blob = await new Promise((done) => canvas.toBlob(done, "image/webp", ${QUALITY}));
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let text = "";
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text);
})()`;

async function connect() {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    await sleep(200);
    const pages = await fetch(`http://127.0.0.1:${PORT}/json`)
      .then((response) => response.json())
      .catch(() => []);
    const page = pages.find(({ type }) => type === "page");
    if (!page) continue;
    const socket = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((done) => (socket.onopen = done));
    const waiting = new Map();
    let last = 0;
    socket.onmessage = ({ data }) => {
      const { id, result } = JSON.parse(data);
      waiting.get(id)?.(result);
      waiting.delete(id);
    };
    return (method, params = {}) =>
      new Promise((done) => {
        last += 1;
        waiting.set(last, done);
        socket.send(JSON.stringify({ id: last, method, params }));
      });
  }
  throw new Error("Chrome не отвечает");
}

const browser = spawn(
  chrome,
  [
    "--headless=new",
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${mkdtempSync(join(tmpdir(), "bean-still-"))}`,
    "--no-first-run",
    "about:blank",
  ],
  { stdio: "ignore" },
);

try {
  const send = await connect();
  await send("Page.enable");
  await send("Page.addScriptToEvaluateOnNewDocument", { source: FREEZE });
  await send("Emulation.setTouchEmulationEnabled", { enabled: true });
  for (const [name, size] of Object.entries(FRAMES)) {
    await send("Emulation.setDeviceMetricsOverride", {
      ...size,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await send("Page.navigate", { url });
    let image = "";
    for (let attempt = 0; attempt < 60 && !image; attempt += 1) {
      await sleep(250);
      const { result } = await send("Runtime.evaluate", {
        expression: READ,
        awaitPromise: true,
        returnByValue: true,
      });
      image = result?.value ?? "";
    }
    if (!image) throw new Error(`Сцена не собралась: ${name}`);
    const file = `src/views/home/images/bean-still-${name}.webp`;
    writeFileSync(file, Buffer.from(image, "base64"));
    console.log(file);
  }
} finally {
  browser.kill();
}
