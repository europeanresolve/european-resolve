// Build smoke for the "Our work" feed (19-VALIDATION "Build smokes").
// Usage (repository root): node scripts/work-build-smoke.mjs fail|pass|serve [port]
import { spawn } from "node:child_process";
import { existsSync, rmSync } from "node:fs";

const WARNING =
  "WARNING: a build made against a fixture or loopback URL has that URL inlined into the client bundle (NEXT_PUBLIC_BACKEND_URL). Never deploy it.";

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
  if (mode !== "fail") {
    console.error("not implemented in this task");
    process.exit(2);
  }
  let status = 1;
  try {
    status = await failMode();
  } finally {
    cleanup();
    console.log(WARNING);
  }
  process.exit(status);
}

main();
