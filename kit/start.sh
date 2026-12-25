#!/bin/sh
# Which Door?: start the game on this laptop and on the home Wi-Fi (macOS and Linux).
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js was not found. Install it from nodejs.org, or open index.html directly (the phone link will not be available)."
  exit 1
fi
# open the browser a moment after the launcher is up
( sleep 1
  if command -v open >/dev/null 2>&1; then open "http://localhost:8000/"
  elif command -v xdg-open >/dev/null 2>&1; then xdg-open "http://localhost:8000/"
  fi ) >/dev/null 2>&1 &
exec node server.mjs 8000
