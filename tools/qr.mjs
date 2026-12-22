// Generates qr/the-last-escape-qr.png (1024 px, error correction H, quiet zone) and .svg for the live URL.
import QRCode from 'qrcode';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PALETTE } from '../src/render/palette.js';

export const LIVE_URL = process.env.LIVE_URL || 'https://nesibeay.github.io/the-last-escape/';
const out = fileURLToPath(new URL('../qr/', import.meta.url));
mkdirSync(out, { recursive: true });
const opts = { errorCorrectionLevel: 'H', margin: 4, color: { dark: PALETTE.void, light: PALETTE.cream } };

await QRCode.toFile(out + 'the-last-escape-qr.png', LIVE_URL, { ...opts, width: 1024 });
writeFileSync(out + 'the-last-escape-qr.svg', await QRCode.toString(LIVE_URL, { ...opts, type: 'svg' }));
console.log(`QR codes for ${LIVE_URL} written to qr/the-last-escape-qr.png (1024 px, EC level H) and .svg`);
