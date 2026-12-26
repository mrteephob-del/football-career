import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, simplify, meshopt, center } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const RAW_DIR = path.resolve('raw-trophies');
const OUT_DIR = path.resolve('public/models/trophies');
const GLTF_FILE = path.join(RAW_DIR, 'Every+Trophy+(200+).gltf');
const BIN_FILE = path.join(RAW_DIR, 'Every+Trophy+(200+).bin');

// Curated 26 trophies covering every major league, continental cup, domestic cup, youth & World Cup in PitchPath
const TARGET_TROPHIES = [
  { slug: 'ucl', nodeIndex: 0, targetTris: 14000 },
  { slug: 'premier-league', nodeIndex: 7, targetTris: 16000 },
  { slug: 'la-liga', nodeIndex: 105, targetTris: 14000 },
  { slug: 'serie-a', nodeIndex: 103, targetTris: 12000 },
  { slug: 'bundesliga', nodeIndex: 111, targetTris: 14000 },
  { slug: 'ligue-1', nodeIndex: 98, targetTris: 8000 },
  { slug: 'thai-league', nodeIndex: 192, targetTris: 14000 },
  { slug: 'j1-league', nodeIndex: 169, targetTris: 12000 },
  { slug: 'k-league', nodeIndex: 200, targetTris: 12000 },
  { slug: 'saudi-pro-league', nodeIndex: 120, targetTris: 14000 },
  { slug: 'brasileirao', nodeIndex: 148, targetTris: 14000 },
  { slug: 'argentina-primera', nodeIndex: 194, targetTris: 14000 },
  { slug: 'mls', nodeIndex: 143, targetTris: 14000 },
  { slug: 'liga-mx', nodeIndex: 125, targetTris: 12000 },
  { slug: 'egypt-premier', nodeIndex: 185, targetTris: 12000 },
  { slug: 'morocco-botola', nodeIndex: 195, targetTris: 12000 },
  { slug: 'acl', nodeIndex: 150, targetTris: 14000 },
  { slug: 'copa-libertadores', nodeIndex: 20, targetTris: 14000 },
  { slug: 'concacaf', nodeIndex: 92, targetTris: 14000 },
  { slug: 'caf-cl', nodeIndex: 179, targetTris: 12000 },
  { slug: 'ofc-cl', nodeIndex: 79, targetTris: 12000 },
  { slug: 'world-cup', nodeIndex: 104, targetTris: 16000 },
  { slug: 'club-world-cup', nodeIndex: 110, targetTris: 12000 },
  { slug: 'domestic-cup', nodeIndex: 106, targetTris: 14000 },
  { slug: 'youth-cup', nodeIndex: 203, targetTris: 12000 },
  { slug: 'championship', nodeIndex: 145, targetTris: 12000 },
];

/**
 * Slices a single trophy node + its mesh, accessors, bufferViews, materials, textures, and images
 * directly from the 767MB .bin file on disk without loading all 207 trophies into memory.
 */
function buildSingleTrophyJSONDoc(masterGltf, binFd, nodeIndex) {
  const srcNode = masterGltf.nodes[nodeIndex];
  if (!srcNode || srcNode.mesh === undefined) return null;
  const srcMesh = masterGltf.meshes[srcNode.mesh];

  const accessorMap = new Map();
  const bufferViewMap = new Map();
  const materialMap = new Map();
  const textureMap = new Map();
  const imageMap = new Map();
  const samplerMap = new Map();

  const newAccessors = [];
  const newBufferViews = [];
  const newMaterials = [];
  const newTextures = [];
  const newImages = [];
  const newSamplers = [];
  const binChunks = [];
  let binOffset = 0;

  const resources = {};

  function copyBufferView(oldBvIdx) {
    if (bufferViewMap.has(oldBvIdx)) return bufferViewMap.get(oldBvIdx);
    const bv = masterGltf.bufferViews[oldBvIdx];
    const pad = (4 - (binOffset % 4)) % 4;
    if (pad > 0) {
      binChunks.push(Buffer.alloc(pad));
      binOffset += pad;
    }
    const buf = Buffer.allocUnsafe(bv.byteLength);
    fs.readSync(binFd, buf, 0, bv.byteLength, bv.byteOffset || 0);
    binChunks.push(buf);

    const newIdx = newBufferViews.length;
    const nextBv = {
      ...bv,
      buffer: 0,
      byteOffset: binOffset,
    };
    newBufferViews.push(nextBv);
    bufferViewMap.set(oldBvIdx, newIdx);
    binOffset += bv.byteLength;
    return newIdx;
  }

  function copyAccessor(oldAccIdx) {
    if (accessorMap.has(oldAccIdx)) return accessorMap.get(oldAccIdx);
    const acc = masterGltf.accessors[oldAccIdx];
    const nextAcc = { ...acc };
    if (acc.bufferView !== undefined) {
      nextAcc.bufferView = copyBufferView(acc.bufferView);
    }
    const newIdx = newAccessors.length;
    newAccessors.push(nextAcc);
    accessorMap.set(oldAccIdx, newIdx);
    return newIdx;
  }

  function copySampler(oldSampIdx) {
    if (oldSampIdx === undefined) return undefined;
    if (samplerMap.has(oldSampIdx)) return samplerMap.get(oldSampIdx);
    const newIdx = newSamplers.length;
    newSamplers.push({ ...masterGltf.samplers[oldSampIdx] });
    samplerMap.set(oldSampIdx, newIdx);
    return newIdx;
  }

  function copyImage(oldImgIdx) {
    if (oldImgIdx === undefined) return undefined;
    if (imageMap.has(oldImgIdx)) return imageMap.get(oldImgIdx);
    const img = masterGltf.images[oldImgIdx];
    if (!img?.uri) return undefined;
    const relPath = decodeURIComponent(img.uri);
    const absPath = path.join(RAW_DIR, relPath);
    if (!fs.existsSync(absPath)) return undefined;
    const stat = fs.statSync(absPath);
    // Skip giant (> 600KB) noisy bump/roughness textures so web GLBs stay super fast & crisp
    if (stat.size > 600_000) return undefined;

    const bytes = new Uint8Array(fs.readFileSync(absPath));
    resources[img.uri] = bytes;
    const newIdx = newImages.length;
    newImages.push({ ...img });
    imageMap.set(oldImgIdx, newIdx);
    return newIdx;
  }

  function copyTexture(oldTexIdx) {
    if (oldTexIdx === undefined) return undefined;
    if (textureMap.has(oldTexIdx)) return textureMap.get(oldTexIdx);
    const tex = masterGltf.textures[oldTexIdx];
    const newSource = copyImage(tex.source);
    if (newSource === undefined) return undefined;
    const newIdx = newTextures.length;
    const nextTex = { source: newSource };
    if (tex.sampler !== undefined) nextTex.sampler = copySampler(tex.sampler);
    newTextures.push(nextTex);
    textureMap.set(oldTexIdx, newIdx);
    return newIdx;
  }

  function copyTextureInfo(info) {
    if (!info) return undefined;
    const nextIdx = copyTexture(info.index);
    if (nextIdx === undefined) return undefined;
    return { ...info, index: nextIdx };
  }

  function copyMaterial(oldMatIdx) {
    if (oldMatIdx === undefined) return undefined;
    if (materialMap.has(oldMatIdx)) return materialMap.get(oldMatIdx);
    const mat = masterGltf.materials[oldMatIdx];
    const nextMat = JSON.parse(JSON.stringify(mat));

    if (nextMat.pbrMetallicRoughness) {
      const pbr = nextMat.pbrMetallicRoughness;
      if (pbr.baseColorTexture) {
        const t = copyTextureInfo(pbr.baseColorTexture);
        if (t) pbr.baseColorTexture = t;
        else delete pbr.baseColorTexture;
      }
      if (pbr.metallicRoughnessTexture) {
        const t = copyTextureInfo(pbr.metallicRoughnessTexture);
        if (t) pbr.metallicRoughnessTexture = t;
        else delete pbr.metallicRoughnessTexture;
      }
    }
    if (nextMat.normalTexture) {
      const t = copyTextureInfo(nextMat.normalTexture);
      if (t) nextMat.normalTexture = t;
      else delete nextMat.normalTexture;
    }
    if (nextMat.emissiveTexture) {
      const t = copyTextureInfo(nextMat.emissiveTexture);
      if (t) nextMat.emissiveTexture = t;
      else delete nextMat.emissiveTexture;
    }
    if (nextMat.occlusionTexture) {
      const t = copyTextureInfo(nextMat.occlusionTexture);
      if (t) nextMat.occlusionTexture = t;
      else delete nextMat.occlusionTexture;
    }

    const newIdx = newMaterials.length;
    newMaterials.push(nextMat);
    materialMap.set(oldMatIdx, newIdx);
    return newIdx;
  }

  const newPrimitives = srcMesh.primitives.map((prim) => {
    const nextAttrs = {};
    for (const [k, v] of Object.entries(prim.attributes)) {
      nextAttrs[k] = copyAccessor(v);
    }
    const nextPrim = {
      attributes: nextAttrs,
      mode: prim.mode ?? 4,
    };
    if (prim.indices !== undefined) nextPrim.indices = copyAccessor(prim.indices);
    if (prim.material !== undefined) nextPrim.material = copyMaterial(prim.material);
    return nextPrim;
  });

  const binBuf = Buffer.concat(binChunks);
  resources['buffer.bin'] = new Uint8Array(binBuf.buffer, binBuf.byteOffset, binBuf.byteLength);

  const json = {
    asset: { version: '2.0', generator: 'PitchPath Trophy Extractor' },
    scene: 0,
    scenes: [{ name: 'Scene', nodes: [0] }],
    nodes: [
      {
        name: srcNode.name || 'Trophy',
        mesh: 0,
        ...(srcNode.rotation ? { rotation: srcNode.rotation } : {}),
        ...(srcNode.scale ? { scale: srcNode.scale } : {}),
      },
    ],
    meshes: [{ name: srcMesh.name || srcNode.name || 'TrophyMesh', primitives: newPrimitives }],
    accessors: newAccessors,
    bufferViews: newBufferViews,
    buffers: [{ byteLength: binBuf.byteLength, uri: 'buffer.bin' }],
    ...(newMaterials.length ? { materials: newMaterials } : {}),
    ...(newTextures.length ? { textures: newTextures } : {}),
    ...(newImages.length ? { images: newImages } : {}),
    ...(newSamplers.length ? { samplers: newSamplers } : {}),
  };

  return { name: srcNode.name, jsonDoc: { json, resources } };
}

async function main() {
  await MeshoptEncoder.ready;
  await MeshoptSimplifier.ready;
  fs.mkdirSync(OUT_DIR, { recursive: true });

  console.log('Reading GLTF manifest...');
  const masterGltf = JSON.parse(fs.readFileSync(GLTF_FILE, 'utf8'));
  const binFd = fs.openSync(BIN_FILE, 'r');

  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      'meshopt.encoder': MeshoptEncoder,
    });

  let totalBytes = 0;

  for (const item of TARGET_TROPHIES) {
    const t0 = Date.now();
    const sliced = buildSingleTrophyJSONDoc(masterGltf, binFd, item.nodeIndex);
    if (!sliced) {
      console.warn(`Missing nodeIndex ${item.nodeIndex} (${item.slug})`);
      continue;
    }

    const doc = await io.readJSON(sliced.jsonDoc);

    let tris = 0;
    for (const mesh of doc.getRoot().listMeshes()) {
      for (const prim of mesh.listPrimitives()) {
        const idx = prim.getIndices();
        if (idx) tris += idx.getCount() / 3;
      }
    }

    const ratio = tris > item.targetTris ? Math.max(0.04, item.targetTris / tris) : 1.0;

    const transforms = [center({ pivot: 'below' })];
    if (ratio < 0.95) {
      transforms.push(
        simplify({
          simplifier: MeshoptSimplifier,
          ratio,
          error: 0.008,
        })
      );
    }
    transforms.push(
      prune(),
      dedup(),
      meshopt({ encoder: MeshoptEncoder, level: 'medium' })
    );

    await doc.transform(...transforms);

    const outPath = path.join(OUT_DIR, `${item.slug}.glb`);
    await io.write(outPath, doc);

    const size = fs.statSync(outPath).size;
    totalBytes += size;
    console.log(
      `✓ ${item.slug.padEnd(18)} | ${sliced.name.padEnd(28)} | ${String(Math.round(tris)).padStart(7)} tris -> ${String(Math.round(size / 1024)).padStart(4)} KB (${Date.now() - t0}ms)`
    );
  }

  fs.closeSync(binFd);
  console.log(`\nDone! Extracted ${TARGET_TROPHIES.length} trophies, total ${(totalBytes / 1024 / 1024).toFixed(2)} MB.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
