// Local-only integration. Supply a directory containing the two tarballs and a vetted content tree.
// The temporary install and all captured media stay outside this repository and its preview collector.
import {
  readFile,
  writeFile,
  copyFile,
  mkdir,
  readdir,
  mkdtemp,
  cp,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, relative, sep } from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { chromium } from "playwright-core";
import { build } from "vite";
import assert from "node:assert/strict";
const [packages, source, destination, runSeeds = "16,3,6"] =
  process.argv.slice(2);
if (!destination)
  throw Error("Provide packages, content and new evidence directories");
const root = resolve(import.meta.dirname, "..");
const out = resolve(destination);
if (!relative(root, out).startsWith(".." + sep))
  throw Error("Review output must stay outside this checkout");
await mkdir(out);
const stage = await mkdtemp(join(tmpdir(), "splat-isolated-"));
const runtime = [
  "automataframework-splat-0.0.1.tgz",
  "portable-scene-player-1.0.0.tgz",
];
for (const file of runtime)
  await copyFile(join(packages, file), join(stage, file));
await writeFile(
  join(stage, "package.json"),
  JSON.stringify({ type: "module", private: true }),
);
execFileSync(
  "npm",
  [
    "install",
    "--no-audit",
    "--no-fund",
    "--ignore-scripts",
    "--offline",
    "--cache",
    join(stage, "cache"),
    ...runtime,
  ],
  { cwd: stage },
);
for (const file of [
  "index.html",
  "main.mjs",
  "crowd.mjs",
  "bindings.ts",
  "effects.ts",
  "street.ts",
  "sound.ts",
]) {
  await copyFile(join(root, "spikes/splat/live", file), join(stage, file));
}
const dist = join(out, "scene");
await build({
  root: stage,
  base: "./",
  publicDir: false,
  configFile: false,
  build: {
    target: "es2022",
    outDir: dist,
    emptyOutDir: false,
    sourcemap: false,
  },
});
const hash = (data) => createHash("sha256").update(data).digest("hex");
const review = JSON.parse(await readFile(join(source, "review.json"), "utf8"));
const approved = new Map(Object.entries(review.hashes));
const expectedInputs = new Set();
const files = async (dir) =>
  (await readdir(dir, { recursive: true, withFileTypes: true }))
    .filter((e) => !e.isDirectory())
    .map((e) => {
      if (!e.isFile()) throw Error("Only regular files are allowed");
      return relative(dir, join(e.parentPath, e.name));
    })
    .sort();
for (const path of await files(dist)) {
  assert.match(path, /^(index\.html|assets\/[a-zA-Z0-9_-]+\.js)$/);
  approved.set(path, hash(await readFile(join(dist, path))));
}
for (const folder of ["pair", "block", "extras", "audio"]) {
  await mkdir(join(dist, folder));
  const manifest =
    folder === "audio"
      ? null
      : JSON.parse(
          await readFile(join(source, folder, "manifest.json"), "utf8"),
        );
  const entries = manifest
    ? [
        "manifest.json",
        folder === "block" ? "world.json" : "behavior.json",
        ...manifest.resources.map((r) => r.file),
      ]
    : ["light.mp3", "clink.mp3", "home.mp3", "time.mp3", "block.mp3"];
  assert.deepEqual(await files(join(source, folder)), entries.sort());
  for (const name of entries) {
    assert.match(name, /^[a-zA-Z0-9_-]+\.(json|bin|mp3)$/);
    const file = join(folder, name);
    const data = await readFile(join(source, file));
    if (name.endsWith(".bin")) {
      const r = manifest.resources.find((row) => row.file === name);
      assert.equal(data.length, r.bytes);
      assert.equal(hash(data), r.sha256);
    } else if (name.endsWith(".json")) JSON.parse(data);
    else assert.ok(data.subarray(0, 3).toString() === "ID3" || data[0] === 255);
    assert.equal(
      hash(data),
      approved.get(file),
      "Unexpected authoring content " + file,
    );
    expectedInputs.add(file);
    await writeFile(join(dist, file), data, { flag: "wx" });
  }
}
function auditFile(file, data) {
  if (!approved.has(file)) throw Error("Unlisted file " + file);
  if (approved.get(file) !== hash(data))
    throw Error("Replaced or mislabeled resource " + file);
  assert.notEqual(data.subarray(0, 4).toString(), "glTF");
  if (/\.(html|json|js)$/.test(file))
    assert.doesNotMatch(
      data.toString(),
      /sourceMappingURL|\/workspace\/|\.glb\b|api[_-]?key|\.env\b|authorization:\s*bearer/i,
    );
}
assert.deepEqual([...expectedInputs].sort(), Object.keys(review.hashes).sort());
const inventory = {};
for (const file of await files(dist)) {
  const data = await readFile(join(dist, file));
  auditFile(file, data);
  inventory[file] = {
    bytes: data.length,
    sha256: hash(data),
    origin: review.sources[file] ?? "local build",
    rights: "local review only",
  };
}
assert.equal(Object.keys(inventory).length, approved.size);
async function checkTree(folder) {
  const inventory = await files(folder);
  for (const f of inventory) auditFile(f, await readFile(join(folder, f)));
  assert.equal(inventory.length, approved.size);
}
const broken = join(stage, "negative");
await cp(dist, broken, { recursive: true });
await copyFile(join(broken, "pair/b.bin"), join(broken, "pair/a.bin"));
await assert.rejects(checkTree(broken), /mislabeled/);
await copyFile(join(dist, "pair/a.bin"), join(broken, "pair/a.bin"));
await writeFile(join(broken, "unlisted.bin"), "test fixture");
await assert.rejects(checkTree(broken), /Unlisted/);
await writeFile(
  join(stage, "read.mjs"),
  `import { loadScene } from '@automataframework/splat'
import {readFile} from 'node:fs/promises'
for(const entry of ['pair','extras','block']) {
 const read=file=>readFile(process.argv[2]+'/'+entry+'/'+file)
 await loadScene(await read('manifest.json'),read)
}`,
);
execFileSync(process.execPath, ["read.mjs", dist], { cwd: stage });
await writeFile(
  join(out, "inventory.json"),
  JSON.stringify(inventory, null, 2),
);
const palette = new Set(
  JSON.parse(await readFile(join(dist, "pair/behavior.json"), "utf8")).palette,
);
assert.equal(palette.size, 64);
function verifyColor(rgb) {
  assert.ok(palette.has(rgb), "Out of palette " + rgb);
}
function verifyPlane(bytes) {
  const colors = new Set();
  for (let i = 0; i < bytes.length; i += 4)
    colors.add((bytes[i] << 16) + (bytes[i + 1] << 8) + bytes[i + 2]);
  assert.ok(colors.size > 8);
  colors.forEach(verifyColor);
}
const server = createServer(async (req, res) => {
  const name = req.url.slice(1) || "index.html";
  if (!approved.has(name)) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader(
    "Content-Type",
    name.endsWith(".html")
      ? "text/html"
      : name.endsWith(".js")
        ? "text/javascript"
        : name.endsWith(".mp3")
          ? "audio/mpeg"
          : "application/octet-stream",
  );
  res.end(await readFile(join(dist, name)));
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const browser = await chromium.launch({
  executablePath: process.env.AUTOMATA_CHROMIUM ?? "/usr/bin/chromium",
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const samples = [];
try {
  for (const [index, seed] of runSeeds.split(",").map(Number).entries()) {
    const errors = [];
    const page = await browser.newPage({
      viewport:
        index === 1
          ? { width: 390, height: 844 }
          : { width: 1024, height: 640 },
    });
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    page.on("console", (m) => {
      if (m.type() === "error" && !m.text().includes("404"))
        console.error(m.text());
    });
    await page.addInitScript((value) => {
      const actual = crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues = (a) =>
        a instanceof Uint32Array && a.length === 1
          ? ((a[0] = value), a)
          : actual(a);
      const samples = (window.samples = []);
      const plays = (window.plays = []);
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = async function () {
        await play.call(this);
        plays.push({
          file: this.src.split("/").at(-1),
          tick: window.__street?.tick,
        });
      };
      function sample(now) {
        const s = window.__street;
        if (s && samples.at(-1)?.worldTick !== s.worldTick) {
          samples.push({
            t: performance.now(),
            raf: now,
            tick: s.tick,
            worldTick: s.worldTick,
            battle: s.battleTick,
            active: s.active,
            visible: s.visible,
            camera: s.camera,
            shot: s.shot,
            owner: s.owner,
            cue: s.cue,
          });
        }
        if (!s?.settled) requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    }, seed);
    await page.goto("http://127.0.0.1:" + server.address().port + "/");
    if (index === 0) {
      await page.waitForFunction(() => window.__street !== undefined);
      await page.locator("button").click();
    }
    for (const [label, target] of [
      ["arrival", 1],
      ["conversation", 190],
      ["listener", 305],
      ["withdraw", 418],
      ["handoff", 474],
      ["reaction", 598],
      ["street", 773],
      ["action", 1100],
    ]) {
      await page.waitForFunction(
        (t) => window.__street?.worldTick >= t || window.__street?.settled,
        target,
        { timeout: 90000 },
      );
      const plane = await page.evaluate(() => {
        const c = document.querySelector("canvas"),
          p = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
        let bytes = "";
        for (let i = 0; i < p.length; i += 8192)
          bytes += String.fromCharCode(...p.subarray(i, i + 8192));
        return btoa(bytes);
      });
      const pixels = Buffer.from(plane, "base64");
      verifyPlane(pixels);
      pixels.set([1, 2, 3]);
      assert.throws(() => verifyPlane(pixels), /Out of palette/);
      await page.screenshot({ path: join(out, seed + "-" + label + ".png") });
    }
    await page.waitForFunction(() => window.__street?.settled, null, {
      timeout: 120000,
    });
    const { s, times, plays } = await page.evaluate(() => ({
      s: window.__street,
      times: window.samples,
      plays: window.plays,
    }));
    if (index === 0) {
      for (const file of ["light", "time", "home", "clink", "block"])
        assert.ok(
          plays.some((p) => p.file === file + ".mp3"),
          "Missing playback of " + file,
        );
    } else assert.equal(plays.length, 0);
    assert.equal(s.seed, seed);
    assert.equal(s.owner, "player");
    assert.ok(s.count >= 2 && s.count <= 10);
    assert.deepEqual(
      s.events.filter((e) => ["key-transfer", "street-ready"].includes(e)),
      ["key-transfer", "street-ready"],
    );
    assert.ok(
      times.some((x) => x.cue === "time") &&
        times.some((x) => x.cue === "home"),
    );
    assert.ok(
      times.every(
        (x) =>
          x.active <= 4 &&
          (!x.battle || (x.tick === 660 && x.owner === "player")),
      ),
    );
    assert.ok(s.impacts > 0);
    assert.equal(
      new Set(
        times.filter((t) => t.battle).map((t) => JSON.stringify(t.camera)),
      ).size,
      1,
    );
    assert.deepEqual(errors, []);
    const firstBattle = times.findIndex((x) => x.battle);
    const summary = {
      transitionMs: times[firstBattle].t - times[firstBattle - 1].t,
      seed,
      plays,
      count: s.count,
      impacts: s.impacts,
      events: s.events,
      stream: s.stream,
    };
    for (const [name, battle] of [
      ["exchange", false],
      ["battle", true],
    ]) {
      const frames = times.filter((t) => Boolean(t.battle) === battle);
      const deltas = frames
        .slice(1)
        .map((v, i) => v.t - frames[i].t)
        .sort((a, b) => a - b);
      const duration = frames.at(-1).t - frames[0].t;
      summary[name] = {
        frames: frames.length,
        duration,
        fps: (deltas.length * 1000) / duration,
        p95: deltas[Math.floor(0.95 * deltas.length)],
        worst: deltas.at(-1),
        stalls: deltas.filter((v) => v > 100).length,
        visible: Math.max(...frames.map((v) => v.visible)),
      };
    }
    samples.push(summary);
    console.log(seed, JSON.stringify(summary));
    await writeFile(
      join(out, "timings-" + seed + ".json"),
      JSON.stringify(times),
    );
    await writeFile(join(out, "runs.json"), JSON.stringify(samples, null, 2));
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
