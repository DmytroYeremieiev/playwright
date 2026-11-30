#!/usr/bin/env bash
set -euo pipefail

mode="${1:?Usage: run-probe.sh <direct|playwright>}"
display="${DISPLAY:-:99}"
case "$mode" in
  direct|webgl-direct)
    xvfb_screen="3840x2160x24"
    ;;
  playwright|webgl-playwright)
    xvfb_screen="2432x1368x24"
    ;;
  *)
    echo "Unknown probe mode: $mode" >&2
    exit 1
    ;;
esac
xvfb_pid=""
openbox_pid=""
cleanup() {
  if [[ -n "$openbox_pid" ]]; then
    kill "$openbox_pid" 2>/dev/null || true
  fi
  if [[ -n "$xvfb_pid" ]]; then
    kill "$xvfb_pid" 2>/dev/null || true
  fi
}
trap cleanup EXIT

Xvfb "$display" -screen 0 "$xvfb_screen" -nolisten tcp > /tmp/xvfb.log 2>&1 &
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

case "$mode" in
  direct)
    node --experimental-strip-types /opt/probe/capture-desktop.ts
    ;;
  playwright)
    node --experimental-strip-types /opt/probe/capture-playwright.ts
    ;;
  webgl-direct|webgl-playwright)
    node --experimental-strip-types /opt/probe/capture-webgl.ts "${mode#webgl-}"
    ;;
  *)
    echo "Unknown probe mode: $mode" >&2
    exit 1
    ;;
esac
