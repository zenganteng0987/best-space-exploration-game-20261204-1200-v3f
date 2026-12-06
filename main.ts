// main.ts — program hand-in STARLIGHT PROSPECT (v3f rewrite).
// Menyalin game/ + screenshots/ ke /output (atau $MAKEFUN_OUTPUT_DIR)
// lalu menulis /output/dossier.json via buildDossier dari vendor/makefun-game.ts.
import { buildDossier } from "./vendor/makefun-game.ts";
import { cp, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const here = new URL("./", import.meta.url);

await mkdir(outDir, { recursive: true });
await cp(new URL("./game", here), join(outDir, "game"), { recursive: true });
await cp(new URL("./screenshots", here), join(outDir, "screenshots"), { recursive: true });
const dossier = await buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots_max_files: 4,
  screenshots_max_bytes: 262144,
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
await writeFile(join(outDir, "dossier.json"), dossier, "utf8");
console.log("dossier written: " + Buffer.byteLength(dossier, "utf8") + " bytes -> " + join(outDir, "dossier.json"));
