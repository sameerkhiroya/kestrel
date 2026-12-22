import { cp, mkdtemp, readdir, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

// Exported media stays separate from Lovable's immutable CDN pointers.
const images = resolve(process.env.KESTREL_IMAGES_DIR || "public/hotel-images");
for (const name of await readdir("src/assets")) {
  if (!name.endsWith(".asset.json")) continue;
  const asset = JSON.parse(await readFile(join("src/assets", name), "utf8"));
  try {
    const file = await stat(join(images, asset.original_filename));
    if (file.size !== asset.size) throw new Error("Unexpected image size");
  } catch {
    throw new Error(
      `Missing original image ${asset.original_filename}. Extract kestrel-pages-images.zip into the repository before deploying. See README.md.`,
    );
  }
}

const result = spawnSync("bun", ["run", "build"], {
  stdio: "inherit",
  env: { ...process.env, VITE_GITHUB_PAGES: "true" },
});
if (result.status !== 0) process.exit(result.status ?? 1);

// Only deploy the client, never the server bundle or server-side secrets.
await stat("dist/client/index.html");
const staging = await mkdtemp(join(tmpdir(), "kestrel-pages-"));
try {
  await cp("dist/client", staging, { recursive: true });
  await cp(images, join(staging, "hotel-images"), { recursive: true });
  await rm("dist", { recursive: true, force: true });
  await cp(staging, "dist", { recursive: true });
} finally {
  await rm(staging, { recursive: true, force: true });
}
