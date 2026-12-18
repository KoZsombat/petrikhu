import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const load = (name: string) =>
  JSON.parse(readFileSync(new URL(`../${name}`, import.meta.url), "utf8")) as {
    compilerOptions?: Record<string, unknown>;
    extends?: string;
  };

describe("shared tsconfig", () => {
  test("base is strict and bundler-safe", () => {
    const base = load("base.json");
    expect(base.compilerOptions?.strict).toBe(true);
    expect(base.compilerOptions?.noEmit).toBe(true);
    expect(base.compilerOptions?.moduleResolution).toBe("bundler");
    expect(base.compilerOptions?.verbatimModuleSyntax).toBe(true);
  });

  test("react config extends base and enables jsx", () => {
    const react = load("react.json");
    expect(react.extends).toBe("./base.json");
    expect(react.compilerOptions?.jsx).toBe("react-jsx");
  });
});
