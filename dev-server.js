// Local dev server: serves /public and runs /api/*.js like Vercel does. Usage: node dev-server.js  (reads .env if present)
const http = require('http'), fs = require('fs'), path = require('path');
try { fs.readFileSync('.env', 'utf8').split('\n').forEach(l => { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2]; }); } catch (e) {}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost');
  if (u.pathname.startsWith('/api/')) {
    const f = path.join(__dirname, 'api', path.basename(u.pathname) + '.js');
    if (!fs.existsSync(f)) { res.statusCode = 404; return res.end('{}'); }
    req.query = Object.fromEntries(u.searchParams);
    try { await require(f)(req, res); } catch (e) { console.error(e); res.statusCode = 500; res.end(JSON.stringify({ error: e.message })); }
    return;
  }
  const p = path.join(__dirname, 'public', u.pathname === '/' ? 'index.html' : path.normalize(u.pathname).replace(/^(\.\.[\/\\])+/, ''));
  fs.readFile(p, (err, data) => { if (err) { res.statusCode = 404; return res.end('Not found'); } res.setHeader('Content-Type', TYPES[path.extname(p)] || 'application/octet-stream'); res.end(data); });
}).listen(process.env.PORT || 3000, () => console.log('Gather running at http://localhost:' + (process.env.PORT || 3000) +
  '\n  Places: ' + (process.env.PLACES_PROVIDER || (process.env.GOOGLE_PLACES_API_KEY ? 'google' : 'osm')) + '  AI: ' + (process.env.OPENAI_API_KEY ? 'OpenAI' : process.env.GEMINI_API_KEY ? 'Gemini' : process.env.ANTHROPIC_API_KEY ? 'Claude' : 'rules (no key)') + '  Storage: ' + (process.env.KV_REST_API_URL ? 'Redis' : '.data.json file')));
