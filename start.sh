#!/usr/bin/env bash
set -euo pipefail
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BUILT_DIR="$PROJECT_DIR/dist"
PORT="${PORT:-3000}"
DEPLOYMENT_DIR="/home/runner/work/_temp/omgithub-web"
DEPLOYMENT_FILE="$DEPLOYMENT_DIR/deployment-output.json"

cd "$PROJECT_DIR"
/usr/bin/time -p mkdir -p "$DEPLOYMENT_DIR"
if [[ -f package.json ]]; then
  if [[ -f package-lock.json ]]; then
    /usr/bin/time -p npm ci
  else
    /usr/bin/time -p npm install
  fi
  if node -e 'const p=require("./package.json"); process.exit(p.scripts?.build ? 0 : 1)'; then
    /usr/bin/time -p npm run build
    if [[ ! -d "$BUILT_DIR" ]]; then
      printf '%s\n' 'Build completed but dist/ was not created.' >&2
      exit 1
    fi
  else
    /usr/bin/time -p mkdir -p "$BUILT_DIR"
    /usr/bin/time -p cp -a "$PROJECT_DIR/index.html" "$PROJECT_DIR/game.js" "$BUILT_DIR/"
  fi
else
  /usr/bin/time -p mkdir -p "$BUILT_DIR"
  /usr/bin/time -p cp -a "$PROJECT_DIR/index.html" "$PROJECT_DIR/game.js" "$BUILT_DIR/"
fi
env PROJECT_DIR="$PROJECT_DIR" BUILT_DIR="$BUILT_DIR" DEPLOYMENT_FILE="$DEPLOYMENT_FILE" /usr/bin/time -p node -e 'const fs=require("node:fs"); fs.writeFileSync(process.env.DEPLOYMENT_FILE, JSON.stringify({project:process.env.PROJECT_DIR,directory:process.env.BUILT_DIR}));'
# Keep the static server attached to this process so the controller can manage its lifecycle.
exec /usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$BUILT_DIR"
