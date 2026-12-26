#!/bin/sh
# Runs the browser test against a throwaway server inside the Playwright image.
set -e
cd "$(dirname "$0")/.."
docker run --rm -v "$PWD":/src:ro mcr.microsoft.com/playwright:v1.55.0-noble bash -c '
  mkdir /w && cd /w && cp -r /src/server /src/public /src/test /src/package.json . && npm i --no-save --silent playwright@1.55.0 >/dev/null
  DATA_DIR=/w/data PUID=0 PGID=0 node server/index.js >/w/server.log 2>&1 &
  sleep 1; node test/e2e.mjs; rc=$?; cat server.log; exit $rc'
