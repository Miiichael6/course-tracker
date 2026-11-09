// Copia el ejecutable y el instalador generados por `tauri build` a ./app
import { copyFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const release = join(root, "src-tauri", "target", "release");
const nsisDir = join(release, "bundle", "nsis");
const outDir = join(root, "app");

mkdirSync(outDir, { recursive: true });

const copied = [];

const exe = join(release, "pirate-course-tracker.exe");
if (existsSync(exe)) {
  copyFileSync(exe, join(outDir, "pirate-course-tracker.exe"));
  copied.push("pirate-course-tracker.exe");
}

if (existsSync(nsisDir)) {
  for (const file of readdirSync(nsisDir)) {
    if (file.endsWith("-setup.exe")) {
      copyFileSync(join(nsisDir, file), join(outDir, file));
      copied.push(file);
    }
  }
}

if (copied.length === 0) {
  console.error("No se encontró ningún .exe. ¿Corrió bien `tauri build`?");
  process.exit(1);
}

console.log(`Copiado a ${outDir}:\n  - ${copied.join("\n  - ")}`);
