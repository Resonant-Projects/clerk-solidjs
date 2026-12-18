import { readFileSync, writeFileSync } from "node:fs";

// Changesets publishes from the packed plan with an explicit --tag, overriding npm defaults.
const file = process.argv[2];
const artifact = JSON.parse(readFileSync(file, "utf8"));
if (artifact.version !== 1) throw new Error("Unknown Changesets plan format");

for (const release of artifact.plan.flat()) {
  if (release.kind === "tag-only") continue;
  if (
    release.kind !== "publish" ||
    release.name !== "@resonant-projects/clerk-solidjs" ||
    !/^4\.\d+\.\d+$/.test(release.version) ||
    release.tag !== "latest"
  ) {
    throw new Error("Expected a stable Clerk SolidJS v4 release");
  }
  release.tag = "v4-latest";
}

writeFileSync(file, JSON.stringify(artifact, null, 2));
