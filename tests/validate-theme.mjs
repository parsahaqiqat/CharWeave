import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const source = readFileSync(
  new URL("../packages/ui/tokens/chartaab.css", import.meta.url),
  "utf8",
);
const styles = readFileSync(
  new URL("../apps/web/src/styles.css", import.meta.url),
  "utf8",
);
const manifest = JSON.parse(
  readFileSync(
    new URL("../packages/ui/tokens/manifest.json", import.meta.url),
    "utf8",
  ),
);
assert.equal(
  createHash("sha256").update(source).digest("hex"),
  manifest.sha256,
);
assert.doesNotMatch(
  source.replace(/\/\*[\s\S]*?\*\//g, ""),
  /@import|url\s*\(|expression\s*\(/i,
);
const semantic = `canvas surface surface-raised surface-hover text text-muted text-inverse border focus-ring
 accent accent-foreground status-todo status-progress status-done success warning danger info priority-urgent
 priority-high priority-normal priority-low font-body font-heading font-mono text-xs text-sm text-base text-lg
 radius-sm radius-md shadow-popover motion-fast motion-normal space-1 space-2 space-3 space-4 space-5 space-6`;
for (const name of semantic.trim().split(/\s+/))
  assert.match(styles, new RegExp(`--cw-${name}\\s*:`));
const allStyles = (source + styles).replace(/\/\*[\s\S]*?\*\//g, "");
for (const [, reference] of allStyles.matchAll(/var\((--[a-z0-9-]+)\)/g)) {
  assert.match(
    allStyles,
    new RegExp(`${reference}\\s*:`),
    `Undefined theme variable ${reference}`,
  );
}
console.log(
  `Validated the Chartaab ${manifest.version} snapshot and semantic aliases.`,
);
