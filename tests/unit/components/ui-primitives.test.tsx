/**
 * Renders the shared UI primitives to static HTML (no DOM needed) and checks
 * the classes/attributes that the rest of the app relies on.
 */
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

import { Badge, badgeVariants } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { UnreadBadge } from "@/components/ui/unread-badge";
import { UNREAD_BADGE_MAX } from "@/lib/app-config";
import { STATUS_LABELS, STATUS_STYLES } from "@/lib/campaign-constants";

const html = (node: React.ReactElement) => renderToStaticMarkup(node);
const classesOf = (markup: string) => (markup.match(/class="([^"]*)"/)?.[1] ?? "").split(/\s+/);

describe("Button", () => {
  it("defaults to a primary pill with type=button (never submits forms by accident)", () => {
    const markup = html(<Button>Save</Button>);
    expect(markup).toMatch(/^<button/);
    expect(markup).toContain('type="button"');
    const cls = classesOf(markup);
    expect(cls).toEqual(expect.arrayContaining(["bg-fg", "text-on-fg", "rounded-full", "h-11"]));
  });

  it("respects an explicit submit type", () => {
    expect(html(<Button type="submit">Go</Button>)).toContain('type="submit"');
  });

  it.each([
    ["primary", "bg-fg"],
    ["brand", "bg-brand"],
    ["secondary", "bg-surface"],
    ["ghost", "text-fg-muted"],
    ["outline", "border-line-strong"],
    ["danger", "bg-danger-strong"],
  ] as const)("variant %s uses token class %s", (variant, expected) => {
    expect(classesOf(html(<Button variant={variant}>x</Button>))).toContain(expected);
  });

  it.each([
    ["sm", "h-9"],
    ["md", "h-11"],
    ["lg", "h-12"],
    ["icon", "w-10"],
  ] as const)("size %s sets %s", (size, expected) => {
    expect(classesOf(html(<Button size={size}>x</Button>))).toContain(expected);
  });

  it("supports a rounded shape and full width", () => {
    const cls = classesOf(html(<Button shape="rounded" fullWidth>x</Button>));
    expect(cls).toContain("rounded-field");
    expect(cls).toContain("w-full");
    expect(cls).not.toContain("rounded-full");
  });

  it("lets a className override conflicting utilities", () => {
    const cls = classesOf(html(<Button className="rounded-none bg-brand">x</Button>));
    expect(cls).toContain("rounded-none");
    expect(cls).not.toContain("rounded-full");
    expect(cls).toContain("bg-brand");
    expect(cls).not.toContain("bg-fg");
  });

  it("asChild styles the child element instead of rendering a <button>", () => {
    const markup = html(
      <Button asChild variant="brand">
        <a href="/waitlist">Join</a>
      </Button>,
    );
    expect(markup).toMatch(/^<a /);
    expect(markup).toContain('href="/waitlist"');
    expect(markup).not.toContain("type=");
    expect(classesOf(markup)).toContain("bg-brand");
  });

  it("buttonVariants can style links, with extra classes appended", () => {
    const cls = buttonVariants({ size: "sm", className: "mt-6" }).split(/\s+/);
    expect(cls).toEqual(expect.arrayContaining(["h-9", "bg-fg", "mt-6"]));
  });

  it("has visible focus and disabled states", () => {
    const cls = buttonVariants().split(/\s+/);
    expect(cls).toEqual(expect.arrayContaining(["focus-visible:outline-accent", "disabled:opacity-50"]));
  });
});

describe("Card", () => {
  it("defaults to a solid surface with a card shadow", () => {
    const cls = classesOf(html(<Card>Body</Card>));
    expect(cls).toEqual(expect.arrayContaining(["surface", "shadow-card"]));
  });

  it("supports raised, padding and radius variants", () => {
    const cls = classesOf(html(<Card variant="raised" padding="md" radius="card">x</Card>));
    expect(cls).toEqual(expect.arrayContaining(["surface-raised", "p-5", "rounded-card"]));
    expect(cls).not.toContain("surface");
  });

  it("passes through HTML attributes", () => {
    expect(html(<Card id="c1" role="region">x</Card>)).toContain('id="c1"');
  });
});

describe("Badge", () => {
  it.each(["neutral", "brand", "accent", "success", "warning", "danger", "count"] as const)(
    "tone %s produces classes",
    (tone) => {
      expect(badgeVariants({ tone }).length).toBeGreaterThan(0);
    },
  );

  it("renders a span with the tone classes", () => {
    const markup = html(<Badge tone="danger">Closed</Badge>);
    expect(markup).toMatch(/^<span/);
    expect(classesOf(markup)).toEqual(expect.arrayContaining(["bg-danger/10", "text-danger"]));
  });
});

describe("UnreadBadge", () => {
  it("renders nothing for zero", () => {
    expect(html(<UnreadBadge count={0} />)).toBe("");
  });

  it("shows the count with the solid count tone", () => {
    const markup = html(<UnreadBadge count={3} />);
    expect(markup).toContain(">3<");
    expect(classesOf(markup)).toContain("bg-danger-strong");
  });

  it(`caps at ${UNREAD_BADGE_MAX}+`, () => {
    expect(html(<UnreadBadge count={UNREAD_BADGE_MAX + 5} />)).toContain(`>${UNREAD_BADGE_MAX}+<`);
  });
});

describe("StatusBadge", () => {
  it("uses the label and token styles for known statuses", () => {
    for (const status of Object.keys(STATUS_LABELS)) {
      const markup = html(<StatusBadge status={status} />);
      expect(markup).toContain(STATUS_LABELS[status]);
      for (const cls of STATUS_STYLES[status].split(" ")) expect(classesOf(markup)).toContain(cls);
    }
  });

  it("falls back to a neutral style for unknown statuses", () => {
    const markup = html(<StatusBadge status="mystery" />);
    expect(markup).toContain("mystery");
    expect(classesOf(markup)).toEqual(expect.arrayContaining(["bg-tile", "text-fg-muted"]));
  });

  it("status styles only use token colours", () => {
    for (const style of Object.values(STATUS_STYLES)) {
      expect(style).not.toMatch(/white|black|var\(|#[0-9a-f]/i);
    }
  });
});

describe("CreatorShell.hidesTabBar", () => {
  it("hides the phone tab bar where the page owns the bottom edge", async () => {
    const { hidesTabBar } = await import("@/components/creator/creator-shell");
    expect(hidesTabBar("/creator/chats/abc")).toBe(true);
    expect(hidesTabBar("/creator/campaigns/abc")).toBe(true);
    expect(hidesTabBar("/creator/profile/edit")).toBe(true);
    expect(hidesTabBar("/creator")).toBe(false);
    expect(hidesTabBar("/creator/chats")).toBe(false);
    expect(hidesTabBar("/creator/profile")).toBe(false);
  });
});
