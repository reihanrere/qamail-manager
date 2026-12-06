import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { extractOTPFromMessage } from "../src/index.js";

const fixturesDir = join(import.meta.dirname, "fixtures", "no-code");
const files = readdirSync(fixturesDir).filter((f) => f.endsWith(".json"));

describe("no-code false-positive corpus", () => {
  for (const file of files) {
    it(`returns null for ${file}`, () => {
      const msg = JSON.parse(readFileSync(join(fixturesDir, file), "utf8"));
      expect(extractOTPFromMessage(msg)).toBeNull();
    });
  }
});
