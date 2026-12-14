// Build smoke for the "Our work" feed (19-VALIDATION "Build smokes").
// Usage (repository root): node scripts/work-build-smoke.mjs fail|pass|serve [port]
import { spawn } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";

const WARNING =
  "WARNING: a build made against a fixture or loopback URL has that URL inlined into the client bundle (NEXT_PUBLIC_BACKEND_URL). Never deploy it.";

const CATEGORIES = ["Street action", "Fundraising", "Opinion", "Event"];
const activities = [
  ...Array.from({ length: 7 }, (_, i) => ({
    slug: `fixture-${i + 1}`,
    title: `Fixture activity ${i + 1}`,
    date: `2026-0${i + 1}-15`,
    category: CATEGORIES[i % 4],
    impact: i === 6 ? "Fixture impact" : null,
    summary:
      i === 6
        ? "Fixture summary"
        : i === 1
          ? "First paragraph.\n\nSecond paragraph."
          : null,
    campaign: i === 6 ? "r4u" : null,
  })),
  {
    slug: "fixture-future",
    title: "Future fixture activity",
    date: "2999-01-01",
    category: "Event",
    impact: null,
    summary: null,
    campaign: null,
  },
];
const campaigns = [
  { slug: "r4u", name: "Run for Ukraine 2026", status: "active" },
];
// Markdown bodies per slug; every other slug has none.
const bodies = {
  "fixture-1": [
    "## Fixture heading",
    "",
    "| a | b |",
    "| - | - |",
    "| 1 | 2 |",
    "",
    "[safe](https://example.org/safe)",
    "",
    "[unsafe](javascript:alert(1))",
    "",
    "<script>alert(1)</script>",
  ].join("\n"),
};

function startFixtureServer(port = 0) {
  const lists = { "/activities": { activities }, "/campaigns": { campaigns } };
  const server = createServer((req, res) => {
    const path = req.url?.split("?")[0] ?? "";
    // The real backend does not date-filter, so fixture-future answers 200 too.
    const row = activities.find((a) => path === `/activities/${a.slug}`);
    const body =
      req.method !== "GET"
        ? undefined
        : row
          ? { activity: { ...row, body: bodies[row.slug] ?? null } }
          : lists[path];
    res.writeHead(body ? 200 : 404, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(body ?? { error: "not_found" }));
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () =>
      resolve({ server, url: `http://127.0.0.1:${server.address().port}` }),
    );
  });
}

function runBuild(backendUrl) {
  return new Promise((resolve) => {
    const child = spawn("npm", ["run", "build"], {
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, NEXT_PUBLIC_BACKEND_URL: backendUrl },
    });
    let output = "";
    child.stdout.on("data", (d) => (output += d));
    child.stderr.on("data", (d) => (output += d));
    child.on("error", (e) => resolve({ code: 1, output: output + e }));
    child.on("close", (code) => resolve({ code, output }));
  });
}

// A stale .next/types breaks `npm run typecheck`.
function cleanup() {
  for (const dir of [".next", "out"])
    rmSync(dir, { recursive: true, force: true });
}

const tail = (output) => output.trimEnd().split("\n").slice(-30).join("\n");

async function failMode() {
  // Port 9 (discard) refuses the connection at once.
  const { code, output } = await runBuild("http://127.0.0.1:9");
  if (code !== 0 && /Refusing to build/.test(output)) {
    console.log("PASS fail-closed");
    return 0;
  }
  console.log(
    `FAIL: expected a non-zero exit with "Refusing to build" (exit ${code})`,
  );
  console.log(tail(output));
  return 1;
}

async function passMode() {
  const { server, url } = await startFixtureServer();
  let build;
  try {
    build = await runBuild(url);
  } finally {
    server.close();
  }
  const read = (f) => (existsSync(f) ? readFileSync(f, "utf8") : "");
  const work = read("out/work.html");
  const home = read("out/index.html");
  const pos = [7, 6, 5, 4, 3, 2, 1].map((n) =>
    work.indexOf(`Fixture activity ${n}`),
  );
  const checks = {
    "build exits 0": build.code === 0,
    "work.html lists seven titles newest first":
      pos[0] >= 0 && pos.every((p, i) => i === 0 || p > pos[i - 1]),
    "work.html shows the campaign line": work.includes(
      "Campaign: Run for Ukraine 2026",
    ),
    "work.html omits the future activity":
      !!work && !work.includes("Future fixture"),
    "index.html has five card links":
      (home.match(/<a[^>]*href="\/work\/fixture-/g) ?? []).length === 5,
    "index.html links to /work": /<a[^>]*href="\/work"/.test(home),
    "index.html omits the future activity":
      !!home && !home.includes("Future fixture"),
    "sitemap.xml lists /work": read("out/sitemap.xml").includes(
      "https://european-resolve.org/work",
    ),
    "out/work/fixture-1.html exists with its title": read(
      "out/work/fixture-1.html",
    ).includes("Fixture activity 1"),
    "out/work/fixture-future.html is not exported": !existsSync(
      "out/work/fixture-future.html",
    ),
    "out/work/404.html is noindex with the router marker": (() => {
      const f = read("out/work/404.html");
      return f.includes("noindex") && f.includes("data-work-router");
    })(),
  };
  for (const [name, ok] of Object.entries(checks))
    console.log(ok ? `ok ${name}` : `FAIL ${name}`);
  const pass = Object.values(checks).every(Boolean);
  if (!pass) console.log(tail(build.output));
  else console.log("PASS fixture build");
  return pass ? 0 : 1;
}

async function serveMode(port) {
  const { url } = await startFixtureServer(port);
  console.log(`Fixture backend on ${url}`);
  console.log(`NEXT_PUBLIC_BACKEND_URL=${url} npm run dev`);
}

async function main() {
  const mode = process.argv[2];
  if (!["fail", "pass", "serve"].includes(mode)) {
    console.error(
      "usage: node scripts/work-build-smoke.mjs fail|pass|serve [port]",
    );
    process.exit(2);
  }
  if (!existsSync("package.json")) {
    console.error("run from the repository root (package.json not found)");
    process.exit(2);
  }
  if (mode === "serve") {
    await serveMode(Number(process.argv[3] ?? 4010));
    return;
  }
  let status = 1;
  try {
    status = await (mode === "fail" ? failMode() : passMode());
  } finally {
    cleanup();
    console.log(WARNING);
  }
  process.exit(status);
}

main();
