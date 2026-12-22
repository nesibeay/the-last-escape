// Optional art overrides: drop a PNG at assets/override/<name>.png and list <name> in CONFIG.render.overrides.
// Nothing is requested for names that are not listed, so the default build makes no failing requests.
// Names: alex, warden, milo (drawn at the feet position, ~1.3 tiles tall), and the props crate, barrel, bunk,
// chest, chestOpen, key, sconceOn, sconceOff (stretched into one tile).
const loaded = new Map();

export function loadOverrides(names, onChange) {
  for (const name of names) {
    const img = new Image();
    img.onload = () => {
      loaded.set(name, img);
      onChange?.();
    };
    img.onerror = () => console.warn(`override "${name}" not found at assets/override/${name}.png`);
    img.src = `assets/override/${name}.png`;
  }
}

export const getOverride = (name) => loaded.get(name);

/** Draw a character override standing on (x, y); flip = -1 mirrors it (facing left). Returns true if drawn. */
export function drawCharacterOverride(ctx, name, x, y, s, flip = 1, alpha = 1) {
  const img = loaded.get(name);
  if (!img) return false;
  const h = s * 1.3;
  const w = h * (img.width / img.height);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.drawImage(img, -w / 2, -h, w, h);
  ctx.restore();
  return true;
}
