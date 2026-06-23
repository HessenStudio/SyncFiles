# Copilot instructions for HessenStudio/SyncFiles

Purpose: quick, repo-specific guidance for Copilot CLI sessions working in this repository.

---

## 1) Build / test / lint commands

- This repository is primarily a collection of shell- and Python-based utilities (no single build/test matrix).
- No centralized test suite or linter configured at root. Subprojects may have their own commands (e.g., TypeWords has package.json).
- Common commands:
  - Run a script: bash ./script.sh or ./script.sh
  - Run Python utilities: python remove_bg.py <input_path>
  - For subprojects: check their package.json, requirements.txt or README under each folder.

## 2) How to run a single tool or script

- remove_bg.py: accepts one argument (input path) and emits a PNG image binary to stdout.
  - Example: python remove_bg.py input.png > output_nobg.png
  - Important: the script writes binary PNG data to stdout (not to a file). When integrating (macOS Shortcuts, pipelines), avoid redirecting stdout to intermediate files in the action UI — capture the stream directly.

- to_mp4.sh, ffmpeg-compress.sh, enhance_video.sh, ai_enhance.sh, mp4-to-gif.sh: media-processing shell scripts. Inspect header comments for per-script options.

## 3) High-level architecture

- Flat-tools repo: a set of small, focused utilities for image/video processing, batch media workflows, and a few projects (TypeWords, chart-generator, realesrgan-ai).
- Roles:
  - root/ scripts: single-file shell utilities and Python helpers (fast, CLI-first design).
  - realesrgan-ai, TypeWords, chart-generator: contained subprojects with their own dependencies and README/requirements.
- Integration pattern: many tools are designed for composition (pipeable stdout/stderr), to be used by macOS Shortcuts or other scripts.

## 4) Key conventions and patterns

- Stream-first behavior: some Python scripts (notably remove_bg.py) emit binary data to stdout rather than writing files — callers should capture stdout.
- macOS Shortcuts integration:
  - "Run Shell Script" actions must not set an explicit "Output File" (clear output/error file fields) or include shell-side redirects that produce stdout.txt.
  - For output naming, the Shortcut can compute newFileName by stripping the original extension (regex: `\.[^.]+$`) and appending `_nobg.png`.
  - Example pipeline: Get File -> Get Name -> Replace Text (regex above) -> Set Variable newFileName -> Run Shell Script (python remove_bg.py "$SHORTCUT_INPUT") -> Save File (use newFileName variable).
- Media scripts prefer remux when possible (avoid unnecessary re-encoding) and include tags to improve macOS Finder preview compatibility (e.g., `-tag:v hvc1` in mp4 flows).
- Scripts may auto-archive originals into `original_files` (see ffmpeg-compress.sh) — inspect script headers before modifying.

## 5) Where to look first

- remove_bg.py — single-file canonical example of stream-oriented utility.
- ffmpeg- and image-related scripts at repo root — good examples of parameter parsing and side-effect conventions.
- Subproject READMEs: TypeWords/, chart-generator/, realesrgan-ai/ for project-specific commands and dependencies.

---

If a Copilot session needs to modify behavior across files, prefer small, surgical edits and run local scripts to validate (e.g., run the modified script and verify stdout binary output).