import { describe, it, expect } from "vitest";
import {
  getWaitlistRole,
  initialWaitlistForm,
  validateWaitlistForm,
  type WaitlistFormState,
} from "@/components/home/landing-shared";

const form = (overrides: Partial<WaitlistFormState> = {}): WaitlistFormState => ({
  ...initialWaitlistForm,
  name: "Maya",
  email: "maya@example.com",
  instagramHandle: "@maya",
  companyName: "Bloom Cafe",
  ...overrides,
});

describe("getWaitlistRole", () => {
  it("maps the business audience to the brand role", () => {
    expect(getWaitlistRole("business")).toBe("brand");
    expect(getWaitlistRole("creator")).toBe("creator");
  });
});

describe("validateWaitlistForm", () => {
  it("accepts a complete creator form", () => {
    expect(validateWaitlistForm(form(), "creator")).toBe("");
  });

  it("accepts a complete brand form", () => {
    expect(validateWaitlistForm(form({ instagramHandle: "" }), "brand")).toBe("");
  });

  it("requires a name", () => {
    expect(validateWaitlistForm(form({ name: "   " }), "creator")).toMatch(/name/i);
  });

  it("requires an email or a phone, but not both", () => {
    expect(validateWaitlistForm(form({ email: "", phone: "" }), "creator")).toMatch(/email or phone/i);
    expect(validateWaitlistForm(form({ email: "", phone: "555-0100" }), "creator")).toBe("");
  });

  it("requires an Instagram handle for creators only", () => {
    expect(validateWaitlistForm(form({ instagramHandle: "" }), "creator")).toMatch(/instagram/i);
  });

  it("requires a company name for brands only", () => {
    expect(validateWaitlistForm(form({ companyName: "" }), "brand")).toMatch(/company/i);
    expect(validateWaitlistForm(form({ companyName: "" }), "creator")).toBe("");
  });
});
