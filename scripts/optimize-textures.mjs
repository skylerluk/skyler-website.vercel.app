// Re-encode the desk's PBR textures + downsample the HDRI so the scene's
// first paint isn't gated on ~6 MB of assets. Idempotent-ish: run on the
// original CC0 sources (see public/assets/README.md) if quality ever drifts.
//   node scripts/optimize-textures.mjs
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { FloatType } from "three";

const root = path.resolve("public/assets");
// [file, max edge px, jpeg quality]. Normal maps keep higher quality (block
// artefacts read as bumps); roughness/metalness tolerate both size + quality.
const jobs = [
  ["wood/walnut_diff.jpg", 1024, 82],
  ["wood/walnut_nor.jpg", 1024, 86],
  ["metal/Metal009_1K-JPG_Color.jpg", 1024, 80],
  ["metal/Metal009_1K-JPG_NormalGL.jpg", 1024, 86],
  ["metal/Metal009_1K-JPG_Roughness.jpg", 512, 80],
  ["metal/Metal009_1K-JPG_Metalness.jpg", 512, 80],
  ["paper/Paper001_1K-JPG_Color.jpg", 1024, 80],
  ["paper/Paper001_1K-JPG_NormalGL.jpg", 1024, 86],
  ["paper/Paper001_1K-JPG_Roughness.jpg", 512, 80],
];

for (const [rel, edge, q] of jobs) {
  const p = path.join(root, rel);
  const before = fs.statSync(p).size;
  const buf = await sharp(p)
    .resize(edge, edge, { fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: q, mozjpeg: true })
    .toBuffer();
  if (buf.length < before) fs.writeFileSync(p, buf);
  console.log(`${rel}: ${(before / 1024) | 0}K -> ${(Math.min(buf.length, before) / 1024) | 0}K`);
}

// HDRI: lighting-only at low envMapIntensity, so 512x256 is plenty (PMREM
// blurs it anyway). Decode RGBE -> box-downsample -> re-encode flat RGBE.
const hdrPath = path.join(root, "hdri/artist_workshop_1k.hdr");
const hdrBefore = fs.statSync(hdrPath).size;
const src = fs.readFileSync(hdrPath);
const loader = new RGBELoader().setDataType(FloatType);
const { width: W, height: H, data } = loader.parse(src.buffer.slice(src.byteOffset, src.byteOffset + src.byteLength));
const f = Math.max(1, Math.round(W / 512));
if (f > 1) {
  const w = Math.floor(W / f), h = Math.floor(H / f);
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0;
      for (let dy = 0; dy < f; dy++)
        for (let dx = 0; dx < f; dx++) {
          const i = ((y * f + dy) * W + (x * f + dx)) * 4;
          r += data[i]; g += data[i + 1]; b += data[i + 2];
        }
      const n = f * f; r /= n; g /= n; b /= n;
      const m = Math.max(r, g, b), o = (y * w + x) * 4;
      if (m < 1e-32) continue;
      const e = Math.ceil(Math.log2(m) + 1e-9);
      const s = 256 / 2 ** e;
      out[o] = Math.min(255, r * s); out[o + 1] = Math.min(255, g * s); out[o + 2] = Math.min(255, b * s); out[o + 3] = e + 128;
    }
  // RGBELoader returns rows in file order, so write them back in that order
  // under the same "-Y H +X W" header (top row first) — orientation preserved.
  const rows = [];
  for (let y = 0; y < h; y++) rows.push(out.subarray(y * w * 4, (y + 1) * w * 4));
  const header = Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${h} +X ${w}\n`, "ascii");
  fs.writeFileSync(hdrPath, Buffer.concat([header, ...rows]));
  console.log(`hdri: ${W}x${H} ${(hdrBefore / 1024) | 0}K -> ${w}x${h} ${(fs.statSync(hdrPath).size / 1024) | 0}K`);
}
