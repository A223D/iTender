import { describe, it, expect } from "vitest";
import { isPlaceholderName, realName } from "@/lib/person-name";

describe("isPlaceholderName", () => {
  it.each([
    ["maya.ok", "maya.ok@example.com"],
    ["Maya.OK ", "maya.ok@example.com"],
    ["maya@example.com", "maya@example.com"],
    ["", "maya@example.com"],
    [null, null],
  ])("%j for %j is a placeholder", (name, email) => {
    expect(isPlaceholderName(name, email)).toBe(true);
  });

  it("accepts a name the person chose", () => {
    expect(isPlaceholderName("Maya Okafor", "maya@example.com")).toBe(false);
    expect(isPlaceholderName("Maya", null)).toBe(false);
  });
});

describe("realName", () => {
  it("returns the trimmed name, or the fallback for a placeholder", () => {
    expect(realName(" Maya Okafor ", "maya@example.com", "A creator")).toBe("Maya Okafor");
    expect(realName("maya", "maya@example.com", "A creator")).toBe("A creator");
    expect(realName("maya", "maya@example.com")).toBe("");
  });
});
