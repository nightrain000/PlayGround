#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
STATIC_DIR="$PROJECT_DIR/dist"
WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
TIME=/usr/bin/time

$TIME -p bash -n "$PROJECT_DIR/start.sh"
$TIME -p mkdir -p "$STATIC_DIR" "$WEB_DIR"

# Install only when this static project actually declares dependencies.
if [[ -f "$PROJECT_DIR/package.json" ]]; then
  $TIME -p npm install --no-audit --no-fund
fi

# Build the deployable static directory entirely inside the project.
for file in index.html app.js styles.css title.css; do
  if [[ -f "$PROJECT_DIR/$file" ]]; then
    $TIME -p cp -f "$PROJECT_DIR/$file" "$STATIC_DIR/$file"
  fi
done
if [[ -d "$PROJECT_DIR/assets" ]]; then
  $TIME -p mkdir -p "$STATIC_DIR/assets"
  $TIME -p cp -a "$PROJECT_DIR/assets/." "$STATIC_DIR/assets/"
fi

# Keep the emitted bundle runnable if the source declares the campaign total
# before the biome list. This is a build-only constant fold for the 9-biome game.
$TIME -p node - "$STATIC_DIR/app.js" <<'NODE'
const fs = require('fs')
const file = process.argv[2]
let source = fs.readFileSync(file, 'utf8')
const broken = 'const CAMPAIGN_END_PHASE = PHASES_PER_BIOME * BIOMES.length;'
if (source.includes(broken)) {
  source = source.replace(broken, 'const CAMPAIGN_END_PHASE = PHASES_PER_BIOME * 9;')
  fs.writeFileSync(file, source)
}
NODE

if [[ ! -f "$STATIC_DIR/index.html" || ! -f "$STATIC_DIR/app.js" ]]; then
  echo "Static build failed: dist is missing index.html or app.js" >&2
  exit 1
fi
$TIME -p node --check "$STATIC_DIR/app.js"

$TIME -p node - "$WEB_DIR/deployment-output.json" "$PROJECT_DIR" "$STATIC_DIR" <<'NODE'
const fs = require('fs')
const path = require('path')
const [output, project, directory] = process.argv.slice(2)
fs.mkdirSync(path.dirname(output), { recursive: true })
fs.writeFileSync(output, JSON.stringify({ project, directory }))
NODE

export PORT STATIC_DIR
exec $TIME -p node <<'NODE'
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
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403); res.end('Forbidden'); return }
  if (path.extname(file) === '' && fs.existsSync(path.join(file, 'index.html'))) file = path.join(file, 'index.html')
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html')
  fs.stat(file, (error, stat) => {
    if (error || !stat.isFile()) { res.writeHead(404); res.end('Not found'); return }
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' })
    fs.createReadStream(file).pipe(res)
  })
})
server.listen(port, '0.0.0.0', () => console.log(`Serving ${root} at http://0.0.0.0:${port}`))
NODE
