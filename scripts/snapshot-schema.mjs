// Writes supabase/schema-snapshot.md: every table/view, its columns and types,
// and the RPC functions, read from the live Supabase REST (OpenAPI) endpoint.
// Usage: node scripts/snapshot-schema.mjs   (reads .env.local; needs SUPABASE_SERVICE_ROLE_KEY)
import fs from "node:fs";
import path from "node:path";

const env = Object.fromEntries(
  fs.readFileSync(".env.local", "utf8").split("\n")
    .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2].replace(/^["']|["']$/g, "")]),
);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required");

const res = await fetch(`${url}/rest/v1/`, {
  headers: { apikey: key, Authorization: `Bearer ${key}`, Accept: "application/openapi+json" },
});
if (!res.ok) throw new Error(`Schema request failed: ${res.status}`);
const spec = await res.json();

const lines = [
  "# Supabase schema snapshot",
  "",
  `Generated ${new Date().toISOString().slice(0, 10)} by \`node scripts/snapshot-schema.mjs\` from the live REST API.`,
  "Columns marked * are NOT NULL. Constraints, policies and triggers are not visible through this API.",
  "",
];
for (const [name, def] of Object.entries(spec.definitions ?? {}).sort()) {
  const required = new Set(def.required ?? []);
  lines.push(`## ${name}`, "", "| Column | Type |", "|---|---|");
  for (const [col, p] of Object.entries(def.properties ?? {})) {
    lines.push(`| ${col}${required.has(col) ? " *" : ""} | ${p.format ?? p.type ?? ""} |`);
  }
  lines.push("");
}
const rpcs = Object.keys(spec.paths ?? {}).filter((p) => p.startsWith("/rpc/")).map((p) => p.slice(5)).sort();
lines.push("## RPC functions", "", ...rpcs.map((r) => `- \`${r}\``), "");

const out = path.join("supabase", "schema-snapshot.md");
fs.mkdirSync("supabase", { recursive: true });
fs.writeFileSync(out, lines.join("\n"));
console.log(`Wrote ${out} (${Object.keys(spec.definitions ?? {}).length} tables/views, ${rpcs.length} RPCs)`);
