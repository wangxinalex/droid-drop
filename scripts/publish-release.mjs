import semanticRelease from "semantic-release";

const expected = process.env.RELEASE_VERSION;
if (!expected) throw new Error("RELEASE_VERSION is required");
const planned = await semanticRelease({ dryRun: true });
if (planned?.nextRelease?.version !== expected) {
  throw new Error(
    `Release changed while building; expected ${expected}, got ${planned?.nextRelease?.version ?? "no release"}`,
  );
}
const published = await semanticRelease();
if (published?.nextRelease?.version !== expected) {
  throw new Error(`Release ${expected} was not published`);
}
