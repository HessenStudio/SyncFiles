#!/usr/bin/env bash
set -euo pipefail

# rename_from_ebookmd.sh
# Usage: rename_from_ebookmd.sh <directory> [--dry-run]
# Reads <directory>/ebook.md, expects lines like: 001｜New Name.ext
# Maps existing pdf/epub files (sorted by name) to the ordered targets from ebook.md
# Performs safe two-phase rename to avoid collisions and writes rename_report.txt
# --dry-run: simulate all actions and write a report without modifying files

if [ "${1:-}" = "" ]; then
  echo "Usage: $0 <directory> [--dry-run]" >&2
  exit 2
fi

# Fullwidth pipe separator
FWPIPE='｜'

dir="${1:-.}"
DRY_RUN=false
if [ "${2:-}" = "--dry-run" ]; then
  DRY_RUN=true
fi

if [ ! -d "$dir" ]; then
  echo "Directory not found: $dir" >&2
  exit 2
fi
ebook="$dir/ebook.md"
report="$dir/rename_report.txt"

if [ ! -f "$ebook" ]; then
  echo "ebook.md not found in $dir" >&2
  exit 3
fi

# Read targets from ebook.md: lines with number｜name (full-width bar U+FF5C)
# mapfile is not available in older macOS bash; use a temp file + while-read for portability
tmp_targets_file=$(mktemp)
# produce lines: <index>\t<name>, sort numerically by index, then extract the name
python3 - "$ebook" <<'PY' > "$tmp_targets_file"
import sys
from pathlib import Path
p = Path(sys.argv[1])
lines = []
with p.open('r', encoding='utf-8') as fh:
    for line in fh:
        s = line.rstrip('\n')
        s_strip = s.lstrip()
        # find first full-width separator
        if '｜' in s_strip:
            parts = s_strip.split('｜', 1)
            if parts[0].strip().isdigit():
                name = parts[1].strip()
                lines.append(name)
# write to stdout (one name per line)
print('\n'.join(lines))
PY

targets=()
while IFS= read -r row || [ -n "$row" ]; do
  # row already contains the name (trimmed)
  name="$row"
  if [ -n "$name" ]; then
    targets+=("$name")
  fi
done < "$tmp_targets_file"
rm -f "$tmp_targets_file"

auth_exts="pdf epub"
# Gather existing files (non-recursive)
shopt -s nullglob
files=()
for ext in ${auth_exts}; do
  for f in "$dir"/*."$ext"; do
    if [ -f "$f" ]; then
      files+=("$f")
    fi
  done
done
shopt -u nullglob

# Sort files by numeric prefix if present (files must have leading digits). Files without numeric prefix are skipped.
IFS=$'\n'
# Build lines only for files that have a leading numeric prefix
sorted_files=($(for f in "${files[@]}"; do
  bn=$(basename "$f")
  # allow optional leading whitespace before numeric prefix (some files have spaces before numbers)
  if [[ "$bn" =~ ^[[:space:]]*([0-9]+) ]]; then
    numstr=${BASH_REMATCH[1]}
    # force decimal interpretation (avoid octal errors when numbers have leading zeros)
    num=$((10#$numstr))
    # zero-pad numeric key to keep fixed width for lexical numeric sort; include original basename for tie-breaker
    printf "%09d:::%s:::%s\n" "$num" "$bn" "$f"
  else
    # skip files without numeric prefix
    continue
  fi
done | LC_ALL=C sort -t: -k1,1n -k2,2f | awk -F':::' '{print $3}'))
unset IFS

# Optionally collect skipped files for reporting
skipped_files=()
for f in "${files[@]}"; do
  bn=$(basename "$f")
  if [[ ! "$bn" =~ ^[[:space:]]*([0-9]+) ]]; then
    skipped_files+=("$bn")
  fi
done

n_files=${#sorted_files[@]}
n_targets=${#targets[@]}

# Report header
{
  echo "Rename report for: $dir";
  echo "Generated: $(date --iso-8601=seconds 2>/dev/null || date)";
  echo "Mode: $( [ "$DRY_RUN" = true ] && echo "DRY-RUN (no files changed)" || echo "LIVE (files will be renamed)" )";
  echo "Found $n_files ebook files; $n_targets target names in ebook.md";
  if [ $n_files -ne $n_targets ]; then
    echo "Warning: file count and target count differ; will map up to the smaller count.";
  fi
} > "$report"

# If any files were skipped (no leading numeric prefix), append info to report
if [ ${#skipped_files[@]} -gt 0 ]; then
  {
    echo "\nNote: ${#skipped_files[@]} files were skipped because they lack a leading numeric prefix:";
    for s in "${skipped_files[@]}"; do echo "  - $s"; done;
  } >> "$report"
fi

count=$(( n_files < n_targets ? n_files : n_targets ))

# If nothing to map, finish early
if [ "$count" -le 0 ]; then
  {
    echo "No mappings to perform (either no files with numeric prefixes or no targets)." >> "$report"
    echo "Rename run complete. Report written to $report"
  }
  # If any files were skipped, they are already reported; exit successfully for dry-run or live
  exit 0
fi

# Prepare arrays
declare -a temps
declare -a mapped_targets

tmp_prefix=".rename_tmp_$$"

# Phase 1: move originals to temporary names to avoid collisions (or simulate)
for i in $(seq 0 $((count-1))); do
  orig="${sorted_files[$i]}"
  raw_target="${targets[$i]}"

  # If user-provided target lacks an extension, preserve original extension
  if [[ "$raw_target" != *.* ]]; then
    ext="${orig##*.}"
    target_name="$raw_target.$ext"
  else
    target_name="$raw_target"
  fi

  temp_name="$dir/$tmp_prefix.$i"

  if [ "$DRY_RUN" = true ]; then
    # Do not perform moves; just record intended actions
    temps+=("$temp_name")
    mapped_targets+=("$target_name")
    echo "STAGE1 (dry): Would move: $(basename "$orig") -> $(basename "$temp_name")" >> "$report"
  else
    if mv -- "$orig" "$temp_name" 2>/dev/null; then
      temps+=("$temp_name")
      mapped_targets+=("$target_name")
      echo "STAGE1: Moved: $(basename "$orig") -> $(basename "$temp_name")" >> "$report"
    else
      echo "ERROR: Failed to move $orig to temp; aborting and restoring." >> "$report"
      # attempt to restore any moved files
      for j in "${!temps[@]}"; do
        if [ -f "${temps[$j]}" ]; then
          mv -- "${temps[$j]}" "${sorted_files[$j]}" || true
        fi
      done
      exit 4
    fi
  fi
done

# Phase 2: ensure mapped_targets are unique (auto-de-duplicate duplicates)
# Use a seen_list to detect duplicates and append numeric suffixes before extension
if [ "$count" -gt 0 ]; then
  seen_list=""
  for idx in $(seq 0 $((count-1))); do
    origname="${mapped_targets[$idx]}"
    # split base and ext
    base="${origname%.*}"
    ext="${origname##*.}"
    # ext==origname means no dot; handle
    if [ "$ext" = "$origname" ]; then
      ext=""
    else
      ext=".$ext"
    fi
    candidate="$origname"
    n=1
    while :; do
      in_seen=false
      # check seen_list (exact match)
      if [ -n "$seen_list" ]; then
        if printf '%s\n' "$seen_list" | grep -F -x -- "$candidate" >/dev/null 2>&1; then
          in_seen=true
        fi
      fi
      # also check filesystem conflict: file exists and is not one of our temps
      if [ -e "$dir/$candidate" ]; then
        is_temp=false
        for t in "${temps[@]}"; do
          if [ "$dir/$candidate" = "$t" ]; then
            is_temp=true
            break
          fi
        done
        if [ "$is_temp" = false ]; then
          in_seen=true
        fi
      fi
      if [ "$in_seen" = false ]; then
        break
      fi
      # generate new candidate with suffix
      candidate="$base ($n)$ext"
      n=$((n+1))
    done
    mapped_targets[$idx]="$candidate"
    # append to seen_list preserving newlines
    if [ -z "$seen_list" ]; then
      seen_list="$candidate"
    else
      seen_list="$seen_list"$'\n'"$candidate"
    fi
  done
fi

# Ensure final target names have no leading numeric prefix and separator (user expects plain filenames)
# Remove any leading digits followed by ASCII '|' or fullwidth '｜' and optional spaces
for i in "${!mapped_targets[@]}"; do
  cleaned=$(printf "%s" "${mapped_targets[$i]}" | sed -E 's/^[[:space:]]*[0-9]+[[:space:]]*(\|｜)[[:space:]]*//')
  mapped_targets[$i]="$cleaned"
done

# Phase 2: move temps to final target names (or simulate)
successes=()
failures=()

for i in $(seq 0 $(( ${#temps[@]} - 1 ))); do
  temp="${temps[$i]}"
  target_name="${mapped_targets[$i]}"
  orig_name="${sorted_files[$i]}"

  # Ensure target_name uses full-width separator for final filename
  # Replace ASCII pipe '|' with fullwidth U+FF5C
  if printf '%s' "$target_name" | grep -q "|"; then
    full_target_name=${target_name//|/$FWPIPE}
  else
    full_target_name="$target_name"
  fi
  final_path="$dir/$full_target_name"

  # If final_path exists (and wasn't one of our temp files), mark failure / skip
  if [ -e "$final_path" ]; then
    echo "SKIP: target exists: $final_path" >> "$report"
    failures+=("$(basename "$orig_name")")
    if [ "$DRY_RUN" = false ]; then
      # restore temp back to original name for manual handling
      mv -- "$temp" "$orig_name" || true
    fi
    continue
  fi

  if [ "$DRY_RUN" = true ]; then
    echo "STAGE2 (dry): Would rename: $(basename "$temp") -> $(basename "$final_path")" >> "$report"
    successes+=("$full_target_name")
  else
    if mv -- "$temp" "$final_path" 2>/dev/null; then
      echo "RENAMED: $(basename "$orig_name") -> $full_target_name" >> "$report"
      successes+=("$full_target_name")
    else
      echo "FAIL: could not move $temp -> $final_path" >> "$report"
      failures+=("$(basename "$orig_name")")
      # attempt restore
      mv -- "$temp" "$orig_name" || true
    fi
  fi
done

# Report summary appended
{
  echo "\nSummary:";
  echo "Succeeded: ${#successes[@]:-0}";
  for s in "${successes[@]:-}"; do echo "  - $s"; done;
  echo "Failed: ${#failures[@]:-0}";
  if [ "${#failures[@]:-0}" -gt 0 ]; then
    for f in "${failures[@]}"; do echo "  - $f"; done;
  fi;
} >> "$report"

# Print short summary to stdout
echo "Rename run complete. Report written to $report"
if [ "${#failures[@]:-0}" -gt 0 ]; then
  echo "Failures: ${#failures[@]:-0}. See $report for details." >&2
  # For dry-run, don't return non-zero, but signal about potential issues
  if [ "$DRY_RUN" = true ]; then
    exit 0
  else
    exit 6
  fi
fi

exit 0
