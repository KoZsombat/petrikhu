#!/bin/sh
# Report drift between docs/feature-map.md and the code it maps.
# usage: sh scripts/check-feature-map.sh [map]
#
# Missing/empty map, missing marker or unknown SHA fail (exit 1). Changed mapped
# files print `stale:` warnings (exit 1 only when STRICT is set).

set -u
set -f

MAP=${1:-docs/feature-map.md}
if [ ! -s "$MAP" ]; then
  printf 'error: %s is missing or empty\n' "$MAP"
  exit 1
fi

sha=$(sed -n 's/^synced-at:[[:space:]]*//p' "$MAP" | head -n 1 | tr -d ' \t\r')
if [ -z "$sha" ]; then
  printf 'error: %s has no synced-at marker\n' "$MAP"
  exit 1
fi
if ! git rev-parse --verify --quiet "$sha^{commit}" >/dev/null 2>&1; then
  printf 'error: unknown synced-at sha %s in %s\n' "$sha" "$MAP"
  exit 1
fi

paths=$(awk -F'|' '
  function trim(s) {
    gsub(/^[ \t\r]+/, "", s)
    gsub(/[ \t\r]+$/, "", s)
    return s
  }
  {
    if ($0 !~ /^[ \t]*\|/) {
      if (in_table) { in_table = 0; header = 0 }
      next
    }
    if (!in_table) {
      for (i = 1; i <= NF; i++) {
        if (trim($i) == "Paths") { header = i; in_table = 1; next }
      }
      next
    }
    cell = trim($(header))
    if (cell == "" || cell ~ /^:?-{1,}:?$/) next
    n = split(cell, parts, ",")
    for (j = 1; j <= n; j++) {
      p = trim(parts[j])
      if (p != "" && p != "-") print p
    }
  }
' "$MAP")

[ -n "$paths" ] || { printf 'error: %s has no mapped Paths rows\n' "$MAP"; exit 1; }

set --
old_ifs=$IFS
IFS='
'
for p in $paths; do
  IFS=$old_ifs
  set -- "$@" "$p"
done
IFS=$old_ifs

output=$(git diff --name-only "$sha" -- "$@" 2>/dev/null || true)
if [ -n "$output" ]; then
  printf '%s\n' "$output" | while IFS= read -r f; do
    [ -n "$f" ] && printf 'stale: %s\n' "$f"
  done
  if [ -n "${STRICT:-}" ]; then
    exit 1
  fi
fi
exit 0
