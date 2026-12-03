import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, "..");
const outputArg = process.argv.find((arg) => arg.startsWith("--out="))?.slice(6) || "dist";
const siteUrl = (
  process.argv.find((arg) => arg.startsWith("--site-url="))?.slice(11) ||
  process.env.SITE_URL ||
  "https://lee-aigc-portfolio.pages.dev"
).replace(/\/+$/, "");
const outputDir = path.resolve(root, outputArg);
const relativeOutput = path.relative(root, outputDir);

if (!relativeOutput || relativeOutput.startsWith("..") || path.isAbsolute(relativeOutput)) {
  throw new Error(`Refusing to write outside the project: ${outputDir}`);
}

const exists = (name) => fs.existsSync(path.join(root, name));
const readJson = (name) => JSON.parse(fs.readFileSync(path.join(root, name), "utf8"));

function detectFramework() {
  if (exists("package.json")) {
    const pkg = readJson("package.json");
    const dependencies = {
      ...(pkg.dependencies || {}),
      ...(pkg.devDependencies || {})
    };
    if (dependencies.next) return { name: "Next.js", kind: "next", output: "out" };
    if (dependencies.nuxt) return { name: "Nuxt", kind: "nuxt", output: ".output/public" };
    if (dependencies["@sveltejs/kit"]) return { name: "SvelteKit", kind: "sveltekit", output: "build" };
    if (dependencies.astro) return { name: "Astro", kind: "astro", output: "dist" };
    if (dependencies.vite) return { name: "Vite", kind: "vite", output: "dist" };
    if (pkg.scripts?.build) return { name: "Node.js", kind: "generic", output: "dist" };
  }
  if (exists("index.html")) return { name: "Static HTML", kind: "static", output: "." };
  throw new Error("Unable to detect a supported site structure.");
}

function packageManager() {
  if (exists("pnpm-lock.yaml")) return "pnpm";
  if (exists("yarn.lock")) return "yarn";
  if (exists("bun.lock") || exists("bun.lockb")) return "bun";
  return "npm";
}

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: "inherit",
    shell: process.platform === "win32"
  });
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} exited with code ${result.status}`);
  }
}

function copyDirectory(source, destination) {
  fs.mkdirSync(destination, { recursive: true });
  fs.cpSync(source, destination, { recursive: true, force: true });
}

function buildFramework(framework) {
  if (framework.kind === "static") return;
  const manager = packageManager();
  run(manager, ["run", "build"]);
  if (framework.kind === "next" && !exists(framework.output)) {
    throw new Error("Next.js must use static export or the Cloudflare Next adapter before Pages deployment.");
  }
}

function copyStaticSite() {
  const entries = [
    "index.html",
    "styles.css",
    "app.js",
    "data.js",
    "robots.txt",
    "sitemap.xml"
  ];
  for (const entry of entries) {
    const source = path.join(root, entry);
    if (!fs.existsSync(source)) continue;
    const destination = path.join(outputDir, entry);
    fs.cpSync(source, destination, { recursive: true, force: true });
  }
  const headers = path.join(root, "cloudflare", "_headers");
  if (fs.existsSync(headers)) fs.copyFileSync(headers, path.join(outputDir, "_headers"));
  copyReferencedAssets();
}

function copyReferencedAssets() {
  const sourceFiles = ["index.html", "styles.css", "app.js", "data.js"];
  const references = new Set();
  for (const file of sourceFiles) {
    const source = path.join(root, file);
    if (!fs.existsSync(source)) continue;
    const content = fs.readFileSync(source, "utf8");
    for (const match of content.matchAll(/assets\/[^"'\s)]+/g)) {
      references.add(match[0].replaceAll("\\", "/"));
    }
  }
  for (const reference of references) {
    const source = path.join(root, reference);
    if (!fs.existsSync(source)) {
      throw new Error(`Referenced asset not found: ${reference}`);
    }
    const destination = path.join(outputDir, reference);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(source, destination);
  }
  console.log(`Copied referenced assets: ${references.size}`);
}

function copyFrameworkOutput(framework) {
  const source = path.join(root, framework.output);
  if (!fs.existsSync(source)) {
    throw new Error(`Build output not found: ${framework.output}`);
  }
  copyDirectory(source, outputDir);
}

function rewritePublicUrls() {
  const sourceUrl = "https://leeaigc.art";
  const replacements = ["index.html", "robots.txt", "sitemap.xml"];
  for (const file of replacements) {
    const target = path.join(outputDir, file);
    if (!fs.existsSync(target)) continue;
    const content = fs.readFileSync(target, "utf8").replaceAll(sourceUrl, siteUrl);
    fs.writeFileSync(target, content, "utf8");
  }
}

function directoryStats(directory) {
  let files = 0;
  let bytes = 0;
  const walk = (current) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) walk(fullPath);
      else {
        files += 1;
        bytes += fs.statSync(fullPath).size;
      }
    }
  };
  walk(directory);
  return { files, bytes };
}

const framework = detectFramework();
console.log(`Detected framework: ${framework.name}`);
buildFramework(framework);

fs.rmSync(outputDir, { recursive: true, force: true });
fs.mkdirSync(outputDir, { recursive: true });

if (framework.kind === "static") copyStaticSite();
else copyFrameworkOutput(framework);
rewritePublicUrls();

const stats = directoryStats(outputDir);
const result = {
  framework: framework.name,
  output: path.relative(root, outputDir).replaceAll("\\", "/"),
  siteUrl,
  files: stats.files,
  sizeMB: Number((stats.bytes / 1024 / 1024).toFixed(2))
};

console.log(`BUILD_OUTPUT=${result.output}`);
console.log(`PUBLIC_URL=${result.siteUrl}/`);
console.log(`OUTPUT_FILES=${result.files}`);
console.log(`OUTPUT_SIZE_MB=${result.sizeMB}`);
