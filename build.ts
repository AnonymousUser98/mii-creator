import { stripDebug } from "@namchee/bun-plugin-strip-debug";
import { join } from "path";
import { watch } from "fs";
import * as sass from "sass";
import type { BuildOutput } from "bun";

/**
 * Builds a TypeScript file to a directory.
 */
export async function compile(
  filePaths: string[],
  outputDir: string
): Promise<void> {
  const output = (await Bun.build({
    entrypoints: filePaths,
    outdir: outputDir,
    splitting: false,
    emitDCEAnnotations: true,
    sourcemap: "none",
  }).catch((e) => {
    console.error("Failed to build:", e);
    return null;
  })) as BuildOutput | null;

  if (!output) return;

  if (output.logs?.length) {
    for (const log of output.logs) {
      console.error(log);
    }
  }
}

async function assemble3DScene() {
  // 3DScene was split into parts to work around tooling size limits; join before build.
  const part1Path = join(import.meta.dir, "src/class/3DScene.part1");
  const part2Path = join(import.meta.dir, "src/class/3DScene.part2");
  const outPath = join(import.meta.dir, "src/class/3DScene.ts");
  try {
    const p1 = await Bun.file(part1Path).text();
    const p2 = await Bun.file(part2Path).text();
    if (p1.includes("PLACEHOLDER") || p2.includes("PLACEHOLDER")) {
      console.warn("3DScene parts still contain PLACEHOLDER - not assembling");
      return;
    }
    await Bun.write(outPath, p1 + p2);
    console.log("Assembled src/class/3DScene.ts from parts");
  } catch (e) {
    console.warn("Could not assemble 3DScene from parts:", e);
  }
}

async function build() {
  await assemble3DScene();

  try {
    await compile(
      [join(import.meta.dir, "src/main.ts")],
      "./public/dist/"
    );
  } catch (e) {
    console.error(e);
  }

  try {
    const mainScss = sass.compile("./src/scss/main.scss");
    await Bun.write("./public/dist/main.css", mainScss.css);
  } catch (e) {
    console.error(e);
  }
}

const isDev = process.argv.includes("--dev");

if (isDev) {
  console.log("Watching...");
  watch(
    join(import.meta.dir, "./src"),
    { recursive: true },
    async (event, filename) => {
      console.log(`Detected ${event} in ${filename}`);
      await build();
    }
  );
  await build();
} else {
  await build();
  console.log("Build complete");
  process.exit(0);
}
