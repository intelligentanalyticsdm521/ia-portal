// scripts/howto-video/store.mjs - where the How-to videos are kept (HH4,
// SCOPE_HOWTO_VIDEO_MAKER_2026-11-10 s4.7: Blob storage, not the repo).
//
//   localStore(dir)                     a folder (the stand-in until a Blob container is chosen)
//   blobStore({ containerUrl, sas })    an Azure Blob container through its REST API
//                                        (Put Blob, BlockBlob; Get Blob). The container and SAS
//                                        are NOT provisioned yet.
//   storeFromEnv(env, fallbackDir)      Blob when HOWTO_VIDEO_CONTAINER_URL + HOWTO_VIDEO_SAS
//                                        are set, else the folder.
//
// Layout: howto/<topicId>/<tourHash>/<file> per recording, and howto/index.json =
// { topics: { <topicId>: { tourHash, recordedAt, files: {...}, voice, chars } } }:
// the index is what the re-record check compares against and what the Help page reads.

import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";

export const INDEX = "howto/index.json";
const SAFE = /^[a-z0-9][a-z0-9._/-]*$/i;

function checkName(name) {
  if (!SAFE.test(name) || name.includes("..") || name.startsWith("/")) throw new Error(`not a store path: ${name}`);
  return name;
}

export function recordingPath(topicId, hash, file) {
  return checkName(`howto/${topicId}/${hash}/${file}`);
}

export function localStore(dir) {
  const root = path.resolve(dir);
  return {
    kind: "folder",
    where: root,
    async put(name, body) {
      const f = path.join(root, checkName(name));
      mkdirSync(path.dirname(f), { recursive: true });
      writeFileSync(f, body);
      return f;
    },
    async get(name) {
      const f = path.join(root, checkName(name));
      return existsSync(f) ? readFileSync(f) : null;
    },
  };
}

export function blobStore({ containerUrl, sas, fetchImpl = globalThis.fetch } = {}) {
  if (!containerUrl || !sas) throw new Error("A Blob store needs the container URL and a SAS.");
  const base = String(containerUrl).replace(/\/+$/, "");
  if (!/^https:\/\/[a-z0-9]+\.blob\.core\.windows\.net\/[a-z0-9-]+$/.test(base)) throw new Error(`not a Blob container URL: ${base}`);
  const q = String(sas).replace(/^\?/, "");
  const url = (name) => `${base}/${checkName(name)}?${q}`;
  return {
    kind: "blob",
    where: base,
    async put(name, body, contentType = "application/octet-stream") {
      const res = await fetchImpl(url(name), { method: "PUT", headers: { "x-ms-blob-type": "BlockBlob", "x-ms-version": "2021-08-06", "Content-Type": contentType }, body });
      if (!res.ok) throw new Error(`Blob storage answered ${res.status} for ${name}`);
      return `${base}/${name}`;
    },
    async get(name) {
      const res = await fetchImpl(url(name), { method: "GET", headers: { "x-ms-version": "2021-08-06" } });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`Blob storage answered ${res.status} for ${name}`);
      return Buffer.from(await res.arrayBuffer());
    },
  };
}

export function storeFromEnv(env = process.env, fallbackDir, fetchImpl) {
  if (env.HOWTO_VIDEO_CONTAINER_URL && env.HOWTO_VIDEO_SAS) return blobStore({ containerUrl: env.HOWTO_VIDEO_CONTAINER_URL, sas: env.HOWTO_VIDEO_SAS, fetchImpl });
  return localStore(fallbackDir);
}

export async function readIndex(store) {
  const raw = await store.get(INDEX);
  if (!raw) return { topics: {} };
  const j = JSON.parse(String(raw));
  return j && typeof j.topics === "object" ? j : { topics: {} };
}

export async function writeIndex(store, index) {
  return store.put(INDEX, Buffer.from(JSON.stringify(index, null, 2)), "application/json");
}

export const CONTENT_TYPES = Object.freeze({ ".mp4": "video/mp4", ".webm": "video/webm", ".vtt": "text/vtt", ".json": "application/json", ".wav": "audio/wav", ".ssml": "application/ssml+xml" });
