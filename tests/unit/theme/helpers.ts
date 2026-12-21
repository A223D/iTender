import fs from "fs";
import path from "path";

export const ROOT = path.resolve(__dirname, "../../..");
export const SRC = path.join(ROOT, "src");

export function read(relativePath: string) {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

/** All source files under src/ with one of the given extensions. */
export function sourceFiles(extensions: string[] = [".ts", ".tsx", ".css"]): { file: string; text: string }[] {
  const out: { file: string; text: string }[] = [];
  (function walk(dir: string) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (extensions.some((ext) => entry.name.endsWith(ext))) {
        out.push({ file: path.relative(ROOT, full), text: fs.readFileSync(full, "utf8") });
      }
    }
  })(SRC);
  return out;
}

/** Returns "file:line  matched text" for every match, for readable failures. */
export function findMatches(files: { file: string; text: string }[], pattern: RegExp): string[] {
  const hits: string[] = [];
  for (const { file, text } of files) {
    text.split("\n").forEach((line, i) => {
      const re = new RegExp(pattern.source, pattern.flags.replace("g", "") + "g");
      for (const m of line.matchAll(re)) hits.push(`${file}:${i + 1}  ${m[0]}`);
    });
  }
  return hits;
}
