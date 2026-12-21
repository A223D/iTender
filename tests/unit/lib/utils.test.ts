import { describe, it, expect } from "vitest";
import { cn } from "@/lib/utils";

describe("cn (token-aware class merging)", () => {
  it("joins and drops falsy values", () => {
    expect(cn("a", false, null, undefined, "b")).toBe("a b");
  });

  it("keeps colour and size utilities that do not conflict", () => {
    expect(cn("text-fg-muted", "text-sm")).toBe("text-fg-muted text-sm");
  });

  it("lets later token colours win", () => {
    expect(cn("text-fg", "text-fg-muted")).toBe("text-fg-muted");
    expect(cn("bg-fg", "bg-brand")).toBe("bg-brand");
    expect(cn("border-line", "border-line-strong")).toBe("border-line-strong");
  });

  it("understands the custom radius names", () => {
    expect(cn("rounded-full", "rounded-field")).toBe("rounded-field");
    expect(cn("rounded-card", "rounded-none")).toBe("rounded-none");
  });

  it("understands the custom shadow names", () => {
    expect(cn("shadow-card", "shadow-none")).toBe("shadow-none");
    expect(cn("shadow-pop", "shadow-card")).toBe("shadow-card");
  });

  it("does not drop component recipe classes", () => {
    expect(cn("surface", "rounded-none")).toBe("surface rounded-none");
  });
});
