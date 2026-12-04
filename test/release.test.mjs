import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { analyzeCommits } from "@semantic-release/commit-analyzer";

const require = createRequire(import.meta.url);
const config = require("../release.config.cjs");
const [, options] = config.plugins.find(
  (plugin) =>
    Array.isArray(plugin) && plugin[0] === "@semantic-release/commit-analyzer",
);
const logger = { log() {} };

for (const [message, expected] of [
  ["fix: handle a missing device", "patch"],
  ["feat: add drag and drop", "minor"],
  ["feat!: remove the legacy protocol", "major"],
  ["docs: update the readme", null],
]) {
  test(`release classification: ${message}`, async () => {
    const actual = await analyzeCommits(options, {
      commits: [{ message }],
      logger,
    });
    assert.equal(actual, expected);
  });
}
