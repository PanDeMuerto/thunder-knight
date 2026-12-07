// Builds the soldiers' game files from the CC0 KayKit Adventurers pack (Kay Lousberg) in C:\PROJECTS\ASSETS.
//   npm run assets:soldiers
// - knight.glb keeps the shared rig's animation clips the crowd uses (every KayKit character shares this rig).
// - The other characters keep only their meshes and the accessories the game uses.
// Writes public/assets/soldiers/. The vendor pack itself is never copied into the repo.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { dedup, mergeDocuments, prune, resample, simplify, weld } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';

const PACK = process.env.KAYKIT ?? 'C:/PROJECTS/ASSETS/3D/kaykit-adventurers/characters';
const OUT = fileURLToPath(new URL('../../public/assets/soldiers/', import.meta.url));
const FFMPEG = process.env.FFMPEG ?? 'C:/SOFT/Shotcut/ffmpeg.exe';
// 1.3.0: Binbun's CC0 RPG Weapons (itch.io, the owner's library) give the crowd more to carry: peasants' farm tools,
// footmen's maces and short swords, militia's hammers and clubs. Each soldier carries one (content/soldiers.ts
// `weapons`).
const RPG = process.env.RPG_WEAPONS ?? 'C:/PROJECTS/ASSETS/3D/binbun/RPGWeapons_Pro/Pro/GLTF';

/**
 * Extra weapons per character: the game's part name → the pack's folder. Each is the folder's simplest model,
 * simplified to about `WEAPON_TRIS` triangles (every soldier draws all his model's parts, hidden or not, so they stay
 * light), recoloured to the nearest colours of the character's own palette (one texture, KayKit's colours), and hung on
 * the right hand exactly where KayKit's own weapon hangs (both packs: blade up +Y, grip at the origin).
 */
const WEAPONS = {
  rogue: { like: 'Knife', add: { w_pitchfork: 'Pitchfork', w_shovel: 'Shovel', w_pickaxe: 'Pickaxe', w_club: 'Club', w_hoe: 'Hoe' } },
  knight: { like: '1H_Sword', add: { w_mace: 'Mace', w_shortSword: 'Short_Sword' } },
  barbarian: { like: '1H_Axe', add: { w_hammer: 'Hammer', w_club: 'Club' } },
};
const WEAPON_TRIS = 300;

/** Clips the crowd plays (src/crowd/soldierKit.ts names them). */
const CLIPS = [
  'Idle',
  'Walking_A',
  'Running_A',
  '1H_Melee_Attack_Chop',
  '1H_Melee_Attack_Slice_Diagonal',
  'Hit_A',
  'Death_A',
  'Cheer',
  '1H_Ranged_Shoot',
  '1H_Ranged_Reload',
  'Blocking',
];

/** Per character: the file, and the accessory nodes to keep (everything else rigid is dropped). */
const CHARACTERS = {
  knight: { file: 'Knight.glb', keep: ['Knight_Helmet', 'Round_Shield', 'Badge_Shield', 'Rectangle_Shield', '1H_Sword', '2H_Sword', 'Knight_Cape'] },
  rogue: { file: 'Rogue.glb', keep: ['Knife', '1H_Crossbow'] },
  rogueHooded: { file: 'Rogue_Hooded.glb', keep: ['1H_Crossbow', 'Knife'] },
  barbarian: { file: 'Barbarian.glb', keep: ['Barbarian_Hat', '1H_Axe', 'Barbarian_Round_Shield', '2H_Axe', 'Barbarian_Cape'] },
};

const io = new NodeIO().registerDependencies({ 'meshopt.simplifier': MeshoptSimplifier });
mkdirSync(OUT, { recursive: true });
const scratch = mkdtempSync(join(tmpdir(), 'tk-weapons-'));

/** A PNG's pixels as RGB bytes (decoded by ffmpeg), with its size. */
function decodePng(bytes, width, height) {
  const file = join(scratch, `t${Math.random().toString(36).slice(2)}.png`);
  writeFileSync(file, bytes);
  const raw = execFileSync(FFMPEG, ['-loglevel', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'], { maxBuffer: 64 * 1024 * 1024 });
  return { raw, width, height };
}

/** The palette's colours, each with the uv of a texel showing it (sampled every 4 px, near colours merged). */
function paletteOf(img) {
  const seen = new Map();
  for (let y = 2; y < img.height; y += 4) {
    for (let x = 2; x < img.width; x += 4) {
      const k = (y * img.width + x) * 3;
      const r = img.raw[k];
      const g = img.raw[k + 1];
      const b = img.raw[k + 2];
      const key = (r >> 3) * 1024 + (g >> 3) * 32 + (b >> 3);
      if (!seen.has(key)) seen.set(key, { r, g, b, u: (x + 0.5) / img.width, v: (y + 0.5) / img.height });
    }
  }
  return [...seen.values()];
}

function nearest(palette, r, g, b) {
  let best = palette[0];
  let bestD = Infinity;
  for (const c of palette) {
    // Weighted RGB distance (green counts most, as the eye does).
    const d = 2 * (c.r - r) ** 2 + 4 * (c.g - g) ** 2 + 3 * (c.b - b) ** 2;
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best;
}

/** The folder's model with the fewest triangles. */
async function simplest(folder) {
  let best = null;
  for (const f of readdirSync(`${RPG}/${folder}`).filter((n) => n.endsWith('.glb') && !/_\d+_\d+\.glb$/.test(n))) {
    const doc = await io.read(`${RPG}/${folder}/${f}`);
    const tris = doc.getRoot().listMeshes().reduce((s, m) => s + m.listPrimitives().reduce((t, p) => t + (p.getIndices()?.getCount() ?? 0) / 3, 0), 0);
    if (!best || tris < best.tris) best = { file: f, tris };
  }
  return best.file;
}

/** Adds the character's extra weapons (`WEAPONS`) to its document. */
async function addWeapons(doc, name) {
  const spec = WEAPONS[name];
  if (!spec) return [];
  const root = doc.getRoot();
  const like = root.listNodes().find((n) => n.getName() === spec.like);
  if (!like) throw new Error(`${name}: no ${spec.like} to hang weapons like`);
  const hand = root.listNodes().find((n) => n.listChildren().includes(like));
  const material = like.getMesh().listPrimitives()[0].getMaterial();
  const tex = material.getBaseColorTexture();
  const palette = paletteOf(decodePng(tex.getImage(), ...tex.getSize()));
  const added = [];
  for (const [part, folder] of Object.entries(spec.add)) {
    const file = await simplest(folder);
    const src = await io.read(`${RPG}/${folder}/${file}`);
    const tris = src.getRoot().listMeshes().reduce((s, m) => s + m.listPrimitives().reduce((t, p) => t + p.getIndices().getCount() / 3, 0), 0);
    await src.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, WEAPON_TRIS / tris), error: 0.01 }));
    // Recolour: each vertex points at the nearest colour of the character's palette.
    const rpgTex = src.getRoot().listTextures()[0];
    const img = decodePng(rpgTex.getImage(), ...rpgTex.getSize());
    for (const prim of src.getRoot().listMeshes().flatMap((m) => m.listPrimitives())) {
      const uv = prim.getAttribute('TEXCOORD_0');
      const out = [];
      for (let i = 0; i < uv.getCount(); i++) {
        const [u, v] = uv.getElement(i, []);
        const x = Math.min(img.width - 1, Math.max(0, Math.floor(u * img.width)));
        const y = Math.min(img.height - 1, Math.max(0, Math.floor(v * img.height)));
        const k = (y * img.width + x) * 3;
        const c = nearest(palette, img.raw[k], img.raw[k + 1], img.raw[k + 2]);
        out.push(c.u, c.v);
      }
      uv.setArray(new Float32Array(out));
    }
    const node = src.getRoot().listNodes().find((n) => n.getMesh());
    node.setName(part);
    node.getMesh().setName(part);
    const map = mergeDocuments(doc, src);
    const merged = map.get(node);
    // Off the merged scene, onto the hand where KayKit's weapon hangs.
    for (const s of root.listScenes()) s.removeChild(merged);
    hand.addChild(merged);
    merged.setTranslation(like.getTranslation()).setRotation(like.getRotation()).setScale(like.getScale());
    for (const prim of merged.getMesh().listPrimitives()) prim.setMaterial(material);
    added.push(`${part} (${folder}/${file}, ${tris} → ${merged.getMesh().listPrimitives().reduce((t, p) => t + p.getIndices().getCount() / 3, 0)} tris)`);
  }
  // The merged files' own buffers, scenes and materials: one buffer is enough for a GLB, and prune drops the rest.
  const buffers = root.listBuffers();
  for (const a of root.listAccessors()) a.setBuffer(buffers[0]);
  for (const b of buffers.slice(1)) b.dispose();
  for (const s of root.listScenes().slice(1)) s.dispose();
  return added;
}

for (const [name, def] of Object.entries(CHARACTERS)) {
  const doc = await io.read(`${PACK}/${def.file}`);
  const root = doc.getRoot();
  for (const anim of root.listAnimations()) {
    if (name === 'knight' && CLIPS.includes(anim.getName())) continue;
    // Samplers and channels outlive their animation unless disposed too; prune then drops their keyframes.
    for (const channel of anim.listChannels()) channel.dispose();
    for (const sampler of anim.listSamplers()) sampler.dispose();
    anim.dispose();
  }
  if (name === 'knight') {
    const kept = root.listAnimations().map((a) => a.getName());
    const missing = CLIPS.filter((c) => !kept.includes(c));
    if (missing.length) throw new Error(`Missing clips: ${missing.join(', ')}`);
  }
  // Rigid accessories are meshes on nodes without a skin; drop the ones the game doesn't use.
  for (const node of root.listNodes()) {
    if (node.getMesh() && !node.getSkin() && !def.keep.includes(node.getName())) {
      node.setMesh(null);
    }
  }
  const added = await addWeapons(doc, name);
  await doc.transform(resample(), dedup(), prune());
  const path = `${OUT}${name}.glb`;
  await io.write(path, doc);
  console.log(`${name}.glb ${(statSync(path).size / 1024).toFixed(0)} KB${added.length ? `; added ${added.join(', ')}` : ''}`);
}
rmSync(scratch, { recursive: true, force: true });

// The riders' horse (M9, GDD §9.1): Quaternius' CC0 horse from Poly Pizza (C:\PROJECTS\ASSETS\3D\quaternius-horses),
// with the clips the crowd maps onto its own rows (`HORSE` in src/content/soldiers.ts). The file carries each clip
// twice (plain and "AnimalArmature|…"); the plain ones are kept. Its colours are material colours, which the game
// paints into a small palette at load.
{
  const HORSES = process.env.QUATERNIUS_HORSES ?? 'C:/PROJECTS/ASSETS/3D/quaternius-horses';
  const HORSE_CLIPS = ['Gallop', 'Walk', 'Idle', 'Idle_2', 'Death', 'Attack_Kick', 'Idle_HitReact_Left'];
  const doc = await io.read(`${HORSES}/horse-a.glb`);
  const root = doc.getRoot();
  for (const anim of root.listAnimations()) {
    if (HORSE_CLIPS.includes(anim.getName())) continue;
    for (const channel of anim.listChannels()) channel.dispose();
    for (const sampler of anim.listSamplers()) sampler.dispose();
    anim.dispose();
  }
  const kept = root.listAnimations().map((a) => a.getName());
  const missing = HORSE_CLIPS.filter((c) => !kept.includes(c));
  if (missing.length) throw new Error(`horse: missing clips ${missing.join(', ')}`);
  await doc.transform(resample(), dedup(), prune());
  const path = `${OUT}horse.glb`;
  await io.write(path, doc);
  console.log(`horse.glb ${(statSync(path).size / 1024).toFixed(0)} KB, ${kept.length} clips`);
}

// The War Wagon's oxen (M9, GDD §9.3): Quaternius' CC0 cow from Poly Pizza (C:\PROJECTS\ASSETS\3D\polypizza-farm),
// with its walk and idle. The wagon itself is built by the game (src/world/warWagonModel.ts).
{
  const FARM = process.env.POLYPIZZA_FARM ?? 'C:/PROJECTS/ASSETS/3D/polypizza-farm';
  const OX_CLIPS = ['Armature|Walk', 'Armature|Idle'];
  const doc = await io.read(`${FARM}/cow.glb`);
  const root = doc.getRoot();
  for (const anim of root.listAnimations()) {
    if (OX_CLIPS.includes(anim.getName())) continue;
    for (const channel of anim.listChannels()) channel.dispose();
    for (const sampler of anim.listSamplers()) sampler.dispose();
    anim.dispose();
  }
  await doc.transform(resample(), dedup(), prune());
  const path = `${OUT}ox.glb`;
  await io.write(path, doc);
  console.log(`ox.glb ${(statSync(path).size / 1024).toFixed(0)} KB, ${root.listAnimations().length} clips`);
}
