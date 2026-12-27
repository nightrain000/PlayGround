#!/usr/bin/env bash
set -euo pipefail

timeout_cmd=/usr/bin/time

$timeout_cmd -p bash -n start.sh

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"

PORT="${PORT:-3000}"
STATIC_DIR="$PROJECT_DIR/dist"
WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"

$timeout_cmd -p mkdir -p "$STATIC_DIR" "$WEB_DIR"

# Copy only the project's actual static assets.
for file in index.html app.js styles.css title.css; do
  if [[ -f "$PROJECT_DIR/$file" ]]; then
    $timeout_cmd -p cp -f "$PROJECT_DIR/$file" "$STATIC_DIR/$file"
  fi
done

if [[ -d "$PROJECT_DIR/assets" ]]; then
  $timeout_cmd -p mkdir -p "$STATIC_DIR/assets"
  $timeout_cmd -p cp -f "$PROJECT_DIR"/assets/* "$STATIC_DIR/assets/"
fi

if [[ ! -f "$STATIC_DIR/index.html" ]]; then
  echo "Static build failed: dist/index.html is missing" >&2
  exit 1
fi

$timeout_cmd -p node -e '
const fs = require("fs")
fs.writeFileSync(process.argv[1], JSON.stringify({project:process.argv[2],directory:process.argv[3]}))
' "$WEB_DIR/deployment-output.json" "$PROJECT_DIR" "$STATIC_DIR"

export PORT STATIC_DIR

exec $timeout_cmd -p node <<'NODE'
const http = require('http')
const fs = require('fs')
const path = require('path')

const root = fs.realpathSync(process.env.STATIC_DIR)
const port = Number(process.env.PORT || 3000)
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.ico': 'image/x-icon'
}

const server = http.createServer((req, res) => {
  let pathname
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname) }
  catch (_) { res.writeHead(400); res.end('Bad request'); return }

  let file = path.resolve(root, '.' + pathname)
  if (file !== root && !file.startsWith(root + path.sep)) {
    res.writeHead(403); res.end('Forbidden'); return
  }
  if (path.extname(file) === '') {
    const candidate = path.join(file, 'index.html')
    if (fs.existsSync(candidate)) file = candidate
  }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html')

  fs.stat(file, (error, stat) => {
    if (error || !stat.isFile()) { res.writeHead(404); res.end('Not found'); return }
    res.writeHead(200, {
      'Content-Type': mime[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    })
    fs.createReadStream(file).pipe(res)
  })
})

server.listen(port, '0.0.0.0', () => console.log(`Serving ${root} at http://0.0.0.0:${port}`))
NODE
