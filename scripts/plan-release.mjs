import { appendFile } from "node:fs/promises";
import semanticRelease from "semantic-release";

const result = await semanticRelease({ dryRun: true });
const version = result?.nextRelease?.version;
if (!process.env.GITHUB_OUTPUT) throw new Error("GITHUB_OUTPUT is required");
await appendFile(
  process.env.GITHUB_OUTPUT,
  version ? `release=true\nversion=${version}\n` : "release=false\n",
);
