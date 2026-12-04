#!/usr/bin/env node
/**
 * Copiază build-ul design system-ului b4 (packages/{tokens,motion,react}/dist)
 * în vendor/b4, ca proiectul să nu depindă de workspace-ul pnpm al b4.
 *
 * Folosire:  node scripts/sync-b4.mjs [calea-spre-b4]   (implicit ../b4)
 * Înainte: în b4 rulează `pnpm build` ca dist/ să fie la zi.
 * După:    npm install   (doar dacă s-au schimbat versiunile motion/base-ui)
 */
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const b4 = resolve(root, process.argv[2] ?? "../b4");
const packages = ["tokens", "motion", "react"];

for (const name of packages) {
  const src = join(b4, "packages", name);
  const dist = join(src, "dist");
  if (!existsSync(dist)) {
    console.error(`Lipsește ${dist}. Rulează "pnpm build" în b4 mai întâi.`);
    process.exit(1);
  }
  const dest = join(root, "vendor", "b4", name);
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dest, { recursive: true });
  cpSync(dist, join(dest, "dist"), {
    recursive: true,
    filter: (p) => !/[\\/]test([\\/]|$)/.test(p.slice(dist.length)),
  });

  // Dependențele (react, motion, @base-ui/react) vin din node_modules-ul
  // proiectului, ca să existe o singură copie de React.
  const pkg = JSON.parse(readFileSync(join(src, "package.json"), "utf8"));
  const slim = {
    name: pkg.name,
    version: pkg.version,
    type: pkg.type,
    sideEffects: pkg.sideEffects,
    main: pkg.main,
    module: pkg.module,
    types: pkg.types,
    exports: pkg.exports,
  };
  writeFileSync(join(dest, "package.json"), JSON.stringify(slim, null, 2) + "\n");

  const deps = Object.entries(pkg.dependencies ?? {}).filter(([, v]) => !String(v).startsWith("workspace:"));
  console.log(`✓ @b4/${name}` + (deps.length ? `  (necesită: ${deps.map(([k, v]) => `${k}@${v}`).join(", ")})` : ""));
}
console.log("Gata. Verifică versiunile de mai sus în package.json.");
