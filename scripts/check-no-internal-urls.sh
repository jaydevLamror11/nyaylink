#!/usr/bin/env bash
# Fails if any committed file mentions Replit's internal hosts (for example a package mirror in package-lock.json).
# Vercel, Render and GitHub cannot resolve them, so an installer run inside Replit can break every other build.
# The pattern is written as a character class so this file does not match itself.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

if hits="$(git grep -n -I -E 'replit[.]internal' -- . 2>/dev/null)"; then
  echo "Replit-internal hostnames found in committed files:" >&2
  # Print file and line number only, not the line (lockfile lines are long).
  printf '%s\n' "${hits}" | cut -d: -f1,2 | sort | uniq -c | sort -rn | head -20 >&2
  echo "Regenerate lockfiles against the public registry, for example:" >&2
  echo "  npm install --package-lock-only --registry=https://registry.npmjs.org" >&2
  exit 1
fi
echo "OK: no Replit-internal URLs in committed files."
