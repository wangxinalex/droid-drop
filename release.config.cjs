module.exports = {
  branches: ["main"],
  plugins: [
    ["@semantic-release/commit-analyzer", { preset: "conventionalcommits" }],
    [
      "@semantic-release/release-notes-generator",
      { preset: "conventionalcommits" },
    ],
    "./scripts/release-notice.cjs",
    [
      "@semantic-release/github",
      {
        assets: [{ path: "release-assets/*.dmg" }],
        successComment: false,
        releasedLabels: false,
        failComment: false,
        failTitle: false,
      },
    ],
  ],
};
