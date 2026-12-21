import { describe, it, expect, vi } from "vitest";
import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";

import { openLiveChannel } from "@/lib/live-channel";
import { findMatches, sourceFiles } from "../theme/helpers";

function fake() {
  const log: string[] = [];
  let attach!: () => void;
  const channel = { subscribe: () => { log.push("subscribe"); return channel; } } as unknown as RealtimeChannel;
  const client = {
    realtime: { setAuth: vi.fn(() => new Promise<void>((resolve) => { attach = () => { log.push("token"); resolve(); }; })) },
    removeChannel: vi.fn(() => { log.push("remove"); }),
  } as unknown as SupabaseClient;
  return { log, channel, client, attach: () => attach() };
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("openLiveChannel", () => {
  it("joins only after the user's token is attached", async () => {
    const f = fake();
    const close = openLiveChannel(f.client, () => f.channel);
    await settle();
    expect(f.log).toEqual([]);
    f.attach();
    await settle();
    expect(f.log).toEqual(["token", "subscribe"]);
    close();
    expect(f.log).toEqual(["token", "subscribe", "remove"]);
  });

  it("never joins if the component unmounts first", async () => {
    const f = fake();
    openLiveChannel(f.client, () => f.channel)();
    f.attach();
    await settle();
    expect(f.log).toEqual(["token"]);
  });

  it("is the only place that subscribes to Realtime", () => {
    const others = sourceFiles([".ts", ".tsx"]).filter(({ file }) => !file.endsWith("live-channel.ts"));
    expect(findMatches(others, /\.subscribe\(\)/)).toEqual([]);
  });
});
