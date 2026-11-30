#!/usr/bin/env bash
set -euo pipefail

playwright_dir="${PLAYWRIGHT_DIR:-/opt/playwright}"
patch_dir="$playwright_dir/browser_patches/firefox"
build_dir="${BUILD_DIR:-/work}"
mozconfig="${MOZCONFIG_PATH:-/opt/build/baseline.mozconfig}"

source "$patch_dir/UPSTREAM_CONFIG.sh"
mkdir -p "$build_dir/source"
cd "$build_dir/source"

if [[ ! -d .git ]]; then
  if [[ -n "$(ls -A)" ]]; then
    echo "Expected an empty Firefox source directory at $PWD." >&2
    exit 1
  fi
  git init -q
  git remote add origin "$REMOTE_URL"
fi
if ! git rev-parse --verify --quiet HEAD >/dev/null; then
  git fetch --no-tags --depth=1 "$REMOTE_URL" "$BASE_REVISION"
  git checkout --detach FETCH_HEAD
fi
if [[ "$(git rev-parse HEAD)" != "$BASE_REVISION" ]]; then
  echo "Expected Firefox $BASE_REVISION. Use a new build directory for this revision." >&2
  exit 1
fi

if ! git apply --reverse --check "$patch_dir/patches/bootstrap.diff" 2>/dev/null; then
  git apply "$patch_dir/patches/bootstrap.diff"
fi
if [[ ! -e juggler ]]; then
  cp -R "$patch_dir/juggler" .
elif ! diff -qr "$patch_dir/juggler" juggler; then
  echo "The Juggler sources differ. Use a new build directory or reconcile the changes." >&2
  exit 1
fi

export MOZCONFIG="$mozconfig"
export PATH="$HOME/.cargo/bin:$PATH"
python_bin="${PYTHON_BIN:-python3.14}"
if [[ "${SKIP_BOOTSTRAP:-0}" != 1 ]]; then
  if command -v rustup >/dev/null; then
    rustup default stable
  fi
  "$python_bin" ./mach --no-interactive bootstrap --application-choice browser
fi
"$python_bin" ./mach build
"$python_bin" ./mach package
