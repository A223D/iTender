import { describe, it, expect } from "vitest";

import {
  CHOOSE_ROLE_PATH,
  decideSignIn,
  homeFor,
  isRole,
  onboardingFor,
  profileTableFor,
  roleConflictMessage,
  roleForPath,
} from "@/lib/roles";

describe("isRole", () => {
  it("accepts only creator and business", () => {
    expect(isRole("creator")).toBe(true);
    expect(isRole("business")).toBe(true);
    for (const v of ["pending", "Creator", "", null, undefined, 1]) expect(isRole(v)).toBe(false);
  });
});

describe("role destinations", () => {
  it("maps each role to its home, onboarding and profile table", () => {
    expect(homeFor("creator")).toBe("/creator");
    expect(homeFor("business")).toBe("/dashboard");
    expect(onboardingFor("creator")).toBe("/onboarding/creator");
    expect(onboardingFor("business")).toBe("/onboarding/business");
    expect(profileTableFor("creator")).toBe("creator_profiles");
    expect(profileTableFor("business")).toBe("business_profiles");
    expect(CHOOSE_ROLE_PATH).toBe("/welcome");
  });
});

describe("roleForPath", () => {
  it.each([
    ["/creator", "creator"],
    ["/creator/chats/abc", "creator"],
    ["/onboarding/creator", "creator"],
    ["/dashboard", "business"],
    ["/campaigns/new", "business"],
    ["/matches/abc", "business"],
    ["/creators/abc", "business"], // business view of a creator profile
    ["/settings", "business"],
    ["/onboarding/business", "business"],
  ] as const)("%s belongs to %s", (path, role) => {
    expect(roleForPath(path)).toBe(role);
  });

  it.each(["/", "/login", "/welcome", "/waitlist", "/discover-campaigns", "/creatorsomething", "/home"])(
    "%s is shared",
    (path) => {
      expect(roleForPath(path)).toBeNull();
    },
  );
});

describe("decideSignIn (one role per email)", () => {
  it("continues an existing account when no role was picked", () => {
    expect(decideSignIn("creator", null)).toEqual({ kind: "continue", role: "creator" });
    expect(decideSignIn("business", null)).toEqual({ kind: "continue", role: "business" });
  });

  it("continues when the picked role matches", () => {
    expect(decideSignIn("creator", "creator")).toEqual({ kind: "continue", role: "creator" });
  });

  it("refuses a different role for an existing account", () => {
    expect(decideSignIn("business", "creator")).toEqual({ kind: "conflict", existingRole: "business", requestedRole: "creator" });
    expect(decideSignIn("creator", "business")).toEqual({ kind: "conflict", existingRole: "creator", requestedRole: "business" });
  });

  it("creates a new account with the picked role", () => {
    expect(decideSignIn(undefined, "creator")).toEqual({ kind: "create", role: "creator" });
    expect(decideSignIn(null, "business")).toEqual({ kind: "create", role: "business" });
  });

  it("treats the mobile app's 'pending' role as no role", () => {
    expect(decideSignIn("pending", "creator")).toEqual({ kind: "create", role: "creator" });
    expect(decideSignIn("pending", null)).toEqual({ kind: "choose_role" });
  });

  it("asks new people without a pick to choose", () => {
    expect(decideSignIn(undefined, null)).toEqual({ kind: "choose_role" });
  });
});

describe("roleConflictMessage", () => {
  it("names the existing role and how to switch", () => {
    const msg = roleConflictMessage("business");
    expect(msg).toMatch(/business account/);
    expect(msg).toMatch(/delete/i);
  });
});
