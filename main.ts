// Emberkeeper hand-in.
//
// This little program packs the game up for make.fun. It copies the playable
// files (game/) and the screenshots the maker took (screenshots/) into the
// output folder, then asks the kit's dossier builder to describe those files
// in dossier.json. The grader runs this program twice and expects the same
// bytes both times, so every step below is plain and repeatable: no clock
// readings, no random choices, no network, and the output folder is emptied
// first so a rerun writes exactly what the first run wrote.

import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

// The judge only ever reads the first 160 KiB of the game's source text, so
// that is the cap the dossier is built with.
const SOURCE_TEXT_CAP_BYTES = 163840;

// The folder this file lives in is the repository root: the game and its
// screenshots sit beside it.
const REPO_ROOT = dirname(fileURLToPath(import.meta.url));

// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Empty the output folder without ever touching the folder itself: in the
// grader the output folder is a mount point the program may not remove,
// rename, or recreate, so only the entries inside it are cleared away.
// The folder is made first when it does not exist yet.
function startCleanFolder(path) {
  mkdirSync(path, { recursive: true });
  for (const entry of readdirSync(path)) {
    rmSync(join(path, entry), { recursive: true, force: true });
  }
}

// Copy one folder from the repository into the output folder, as it is.
function carryFolder(name) {
  cpSync(join(REPO_ROOT, name), join(OUTPUT_DIR, name), { recursive: true });
}

// Build the dossier from the repository's own files and write it out. The
// dossier comes from the kit's library, so the gate can rebuild it from the
// same files and compare the two byte for byte.
async function writeDossier() {
  const dossier = await buildDossier(REPO_ROOT, {
    text_max_bytes: SOURCE_TEXT_CAP_BYTES,
  });
  writeFileSync(join(OUTPUT_DIR, "dossier.json"), dossier);
}

async function handIn() {
  startCleanFolder(OUTPUT_DIR);
  carryFolder("game");
  carryFolder("screenshots");
  await writeDossier();
}

await handIn();
