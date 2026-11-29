// Developer preview page (preview.html): renders one pet in the browser with the
// same 2D / 3D engines the desktop app uses, so skins can be checked and
// screenshotted without launching Tauri. Not part of the app bundle.
//
// Query params:
//   ?pet=<skin id>   built-in id (defaults to the first built-in)
//   &mode=2d|3d      renderer (default 3d)
//   &bg=light|dark|transparent   page background (default light)
//
// window.kuroPreview exposes helpers for scripted captures:
//   typeBurst(count, gapMs) -> Promise<void>
//   setPrivacy(on)
//   mouseWiggle(ms, stepMs)
//   pressKey(vk)
//   pokeTail(n), drag(ms)
//   privacyType(count, gapMs) -> Promise<void>
import { KuroCatEngine } from './catEngine';
import { DEFAULT_BUILTIN_CATS, type CatSkinConfig } from './catSkins';

type Engine3D = import('./catEngine3d').KuroCatEngine3D;

const params = new URLSearchParams(window.location.search);
const petId = params.get('pet') || DEFAULT_BUILTIN_CATS[0].id;
const mode = params.get('mode') === '2d' ? '2d' : '3d';
if (params.get('bg') === 'dark') document.body.classList.add('dark');
if (params.get('bg') === 'transparent') {
  document.documentElement.classList.add('transparent');
  document.body.classList.add('transparent');
}

const skin: CatSkinConfig = DEFAULT_BUILTIN_CATS.find((c) => c.id === petId) ?? DEFAULT_BUILTIN_CATS[0];

const canvas2d = document.getElementById('pet-2d') as HTMLCanvasElement;
const canvas3d = document.getElementById('pet-3d') as HTMLCanvasElement;

const engine2d = new KuroCatEngine(canvas2d, { embedded: true });
let engine3d: Engine3D | null = null;

const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));
const KEYS = [65, 83, 68, 70, 74, 75, 76, 72, 71, 69, 82, 85, 73, 79, 32];

async function setup(): Promise<void> {
  engine2d.setCatAppearance(skin.id, skin);
  engine2d.setKeyboardConfig('65', 'cat');
  if (mode === '2d') {
    engine2d.resize();
    engine2d.start();
  } else {
    canvas2d.classList.add('hidden');
    canvas3d.classList.remove('hidden');
    const { KuroCatEngine3D } = await import('./catEngine3d');
    engine3d = new KuroCatEngine3D(canvas3d, { embedded: true });
    engine3d.setRenderStyle('3d');
    engine3d.setCatSkin(skin);
    engine3d.setKeyboardConfig('65', 'cat');
    engine3d.resize();
    engine3d.start();
  }
  (window as unknown as { kuroPreviewReady: boolean }).kuroPreviewReady = true;
}

const api = {
  async typeBurst(count = 12, gapMs = 70): Promise<void> {
    for (let i = 0; i < count; i++) {
      const vk = KEYS[i % KEYS.length];
      engine2d.onKeyDown(vk, false);
      engine3d?.onKeyDown(vk, false);
      await sleep(Math.max(16, gapMs * 0.45));
      engine2d.onKeyUp(vk);
      engine3d?.onKeyUp(vk);
      await sleep(Math.max(16, gapMs * 0.55));
    }
  },
  setPrivacy(on: boolean): void {
    engine2d.setPrivacyMode(on);
    engine3d?.setPrivacyMode(on);
  },
  /** Starts the treat in auto-demo mode (the pet tracks, reaches and eats it by itself). */
  treat(on = true): void {
    if (on) {
      engine3d?.startTreatMode();
      engine3d?.setTreatAutoDemo(true);
    } else {
      engine3d?.stopTreatMode();
    }
  },
  /** Pokes the tail n times (3 in a row makes a dog play-bow). */
  async pokeTail(n = 3, gapMs = 250): Promise<void> {
    for (let i = 0; i < n; i++) {
      engine3d?.triggerTailPokeDemo();
      await sleep(gapMs);
    }
  },
  /** Drags the window for ms, then lets go (a dog shakes off afterwards). */
  async drag(ms = 700): Promise<void> {
    engine3d?.setDragging(true, 0.6);
    const t0 = performance.now();
    let dir = 1;
    while (performance.now() - t0 < ms) {
      engine3d?.updateDragVelocity(0.8 * dir, 0);
      dir = -dir;
      await sleep(120);
    }
    engine3d?.setDragging(false);
  },
  /** One key press (Windows virtual-key code), e.g. 13 = Enter, 8 = Backspace. */
  async pressKey(vk = 13): Promise<void> {
    engine2d.onKeyDown(vk, false);
    engine3d?.onKeyDown(vk, false);
    await sleep(80);
    engine2d.onKeyUp(vk);
    engine3d?.onKeyUp(vk);
  },
  /** Sweeps the global cursor in a slow loop so the pet reaches for its desk mouse. */
  async mouseWiggle(ms = 1500, stepMs = 30): Promise<void> {
    const t0 = performance.now();
    for (let t = 0; performance.now() - t0 < ms; t += stepMs) {
      const a = t / 400;
      const nx = 0.5 + 0.25 * Math.cos(a);
      const ny = 0.5 + 0.18 * Math.sin(a * 1.3);
      engine2d.onGlobalMouseMove(nx, ny);
      engine3d?.onGlobalMouseMove(nx, ny);
      await sleep(stepMs);
    }
  },
  /** Runs one of the 3D engine's built-in demos by name, e.g. demo('Sleep') calls triggerSleepDemo(). */
  demo(name: string): boolean {
    const fn = (engine3d as unknown as Record<string, unknown> | null)?.[`trigger${name}Demo`];
    if (typeof fn !== 'function') return false;
    (fn as () => void).call(engine3d);
    return true;
  },
  /** Accessories: collar colour ('none' | 'red' | 'blue' | 'pink' | 'green') and the gaming headset. */
  collar(id: Parameters<Engine3D['setCollar']>[0]): void {
    engine3d?.setCollar(id);
  },
  headset(on: boolean): void {
    engine3d?.setHeadphones(on);
  },
  /** Debug access for scripted checks (preview page only). */
  engine(): Engine3D | null {
    return engine3d;
  },
  async privacyType(count = 8, gapMs = 90): Promise<void> {
    for (let i = 0; i < count; i++) {
      engine2d.onPrivacyTyping();
      engine3d?.onPrivacyTyping();
      await sleep(gapMs);
    }
  },
};

(window as unknown as { kuroPreview: typeof api }).kuroPreview = api;
void setup();
