#!/usr/bin/env bash
set -euo pipefail

patch_dir="$(cd "$(dirname "$0")" && pwd)"
source "$patch_dir/UPSTREAM_CONFIG.sh"
build_dir="${1:-$patch_dir/../../firefox}"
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

# Keep Mozilla's Remote Settings and enterprise policy providers in the desktop build.
desktop_patch=(
  --exclude=services/settings/Utils.sys.mjs
  --exclude=toolkit/components/enterprisepolicies/EnterprisePoliciesParent.sys.mjs
  "$patch_dir/patches/bootstrap.diff"
)
if ! git apply --reverse --check "${desktop_patch[@]}" 2>/dev/null; then
  git apply "${desktop_patch[@]}"
fi
if [[ ! -e juggler ]]; then
  cp -R "$patch_dir/juggler" .
elif ! diff -qr "$patch_dir/juggler" juggler; then
  echo "The Juggler sources differ. Use a new build directory or reconcile the changes." >&2
  exit 1
fi

export MOZCONFIG="$patch_dir/desktop.mozconfig"
./mach build
./mach package
