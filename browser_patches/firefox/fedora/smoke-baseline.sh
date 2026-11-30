#!/usr/bin/env bash
set -euo pipefail

firefox="${FIREFOX_BIN:-/work/source/obj-baseline/dist/bin/firefox}"
profile="${FIREFOX_PROFILE:-/tmp/firefox-baseline-profile}"
display="${DISPLAY:-:99}"
mkdir -p "$profile"

xvfb_pid=""
openbox_pid=""
firefox_pid=""
cleanup() {
  if [[ -n "$firefox_pid" ]]; then
    kill "$firefox_pid" 2>/dev/null || true
  fi
  if [[ -n "$openbox_pid" ]]; then
    kill "$openbox_pid" 2>/dev/null || true
  fi
  if [[ -n "$xvfb_pid" ]]; then
    kill "$xvfb_pid" 2>/dev/null || true
  fi
}
trap cleanup EXIT

Xvfb "$display" -screen 0 2432x1368x24 -nolisten tcp > /tmp/xvfb.log 2>&1 &
xvfb_pid=$!
export DISPLAY="$display"

for _ in {1..30}; do
  if xdpyinfo >/dev/null 2>&1; then
    break
  fi
  if ! kill -0 "$xvfb_pid" 2>/dev/null; then
    cat /tmp/xvfb.log >&2
    exit 1
  fi
  sleep 1
done
xdpyinfo >/dev/null

openbox > /tmp/openbox.log 2>&1 &
openbox_pid=$!

"$firefox" --no-remote --profile "$profile" about:blank > /tmp/firefox-baseline-smoke.log 2>&1 &
firefox_pid=$!

window_found=false
for _ in {1..45}; do
  if ! kill -0 "$firefox_pid" 2>/dev/null; then
    cat /tmp/firefox-baseline-smoke.log >&2
    exit 1
  fi
  if xwininfo -root -tree | grep -Eq 'Nightly|Mozilla Firefox'; then
    window_found=true
    break
  fi
  sleep 1
done

"$firefox" --version
xwininfo -root -tree
if [[ "$window_found" != true ]]; then
  cat /tmp/firefox-baseline-smoke.log >&2
  echo "Firefox did not create a visible window within 45 seconds." >&2
  exit 1
fi

echo "Baseline Firefox created a visible window under Xvfb."
