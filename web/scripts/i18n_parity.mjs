import fs from "node:fs";
import path from "node:path";

function listJsonFiles(dir) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...listJsonFiles(full));
    else if (ent.isFile() && ent.name.endsWith(".json")) out.push(full);
  }
  return out;
}

function loadJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

function flattenKeys(obj, prefix = "") {
  const keys = [];
  if (!obj || typeof obj !== "object") return keys;
  for (const [k, v] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) keys.push(...flattenKeys(v, next));
    else keys.push(next);
  }
  return keys;
}

function toRel(p, root) {
  return path.relative(root, p).replaceAll("\\", "/");
}

const webRoot = path.resolve(process.cwd());
const localesRoot = path.join(webRoot, "locales");
const enRoot = path.join(localesRoot, "en");

if (!fs.existsSync(enRoot)) {
  console.error(`[i18n:parity] Missing locales root: ${enRoot}`);
  process.exit(2);
}

const enFiles = listJsonFiles(enRoot).map((p) => toRel(p, enRoot)).sort();

const localeDirs = fs
  .readdirSync(localesRoot, { withFileTypes: true })
  .filter((d) => d.isDirectory() && d.name !== "en")
  .map((d) => d.name)
  .sort();

if (!localeDirs.length) {
  console.error("[i18n:parity] No locale directories besides en");
  process.exit(2);
}

let ok = true;

for (const loc of localeDirs) {
  const locRoot = path.join(localesRoot, loc);
  const locFiles = listJsonFiles(locRoot).map((p) => toRel(p, locRoot)).sort();

  const missingFiles = enFiles.filter((f) => !locFiles.includes(f));
  const extraFiles = locFiles.filter((f) => !enFiles.includes(f));

  if (missingFiles.length) {
    ok = false;
    console.error(`[i18n:parity] Missing files in ${loc}:`);
    for (const f of missingFiles) console.error(`- ${f}`);
  }
  if (extraFiles.length) {
    ok = false;
    console.error(`[i18n:parity] Extra files in ${loc}:`);
    for (const f of extraFiles) console.error(`- ${f}`);
  }

  for (const rel of enFiles) {
    if (!locFiles.includes(rel)) continue;
    const enPath = path.join(enRoot, rel);
    const locPath = path.join(locRoot, rel);
    const enJson = loadJson(enPath);
    const locJson = loadJson(locPath);
    const enKeys = new Set(flattenKeys(enJson));
    const locKeys = new Set(flattenKeys(locJson));

    const missingKeys = [...enKeys].filter((k) => !locKeys.has(k)).sort();
    const extraKeys = [...locKeys].filter((k) => !enKeys.has(k)).sort();

    if (missingKeys.length || extraKeys.length) {
      ok = false;
      console.error(`[i18n:parity] Key mismatch in ${loc}/${rel}`);
      if (missingKeys.length) {
        console.error(`  Missing keys vs en:`);
        for (const k of missingKeys) console.error(`  - ${k}`);
      }
      if (extraKeys.length) {
        console.error(`  Extra keys vs en:`);
        for (const k of extraKeys) console.error(`  - ${k}`);
      }
    }
  }
}

if (!ok) process.exit(1);
console.log("[i18n:parity] OK");
