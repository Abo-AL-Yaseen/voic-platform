import { createHash } from "node:crypto";
import { readFile, writeFile, rename } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const manifest = JSON.parse(await readFile(new URL("./showcase-assets.json", import.meta.url), "utf8"));
const source = "https://media.githubusercontent.com/media/Abo-AL-Yaseen/voic-platform/4847474a3b757de19b99991ffd436b7432343885/";
const pointer = Buffer.from("version https://git-lfs.github.com/spec/v1\n");
const matches = (bytes, asset) =>
  bytes.length === asset.size && createHash("sha256").update(bytes).digest("hex") === asset.sha256;

async function prepare(asset) {
  const target = new URL(asset.path, root);
  const local = await readFile(target);
  if (matches(local, asset)) return;
  if (!local.subarray(0, pointer.length).equals(pointer)) throw new Error(`Unexpected asset contents: ${asset.path}`);
  const response = await fetch(source + asset.path, { signal: AbortSignal.timeout(45_000) });
  if (!response.ok) throw new Error(`Asset download failed (${response.status}): ${asset.path}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (!matches(bytes, asset)) throw new Error(`Asset checksum mismatch: ${asset.path}`);
  const temporary = new URL(asset.path + ".download", root);
  await writeFile(temporary, bytes);
  await rename(temporary, target);
}

try {
  for (let start = 0; start < manifest.length; start += 6)
    await Promise.all(manifest.slice(start, start + 6).map(prepare));
  console.log(`Verified ${manifest.length} VOIC images, fonts and media files.`);
} catch (error) {
  console.error(error.message);
  console.error("Run git lfs pull and retry the build if the build host cannot reach GitHub media.");
  process.exitCode = 1;
}
