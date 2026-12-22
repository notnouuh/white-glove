// Checks the updater refuses unsafe feeds. Run: node test/updater.js
const http = require('http'), crypto = require('crypto'), { create } = require('../updater.js');
const body = Buffer.from('fake installer'), good = crypto.createHash('sha256').update(body).digest('hex');
const feeds = { nohash: { version: '9.0.0', file: 'a.exe' }, badhash: { version: '9.0.0', file: 'a.exe', sha256: '0'.repeat(64) }, evil: { version: '9.0.0', file: 'http://evil.example/a.exe', sha256: good }, traversal: { version: '../../x', file: 'a.exe', sha256: good }, good: { version: '9.0.0', file: 'a.exe', sha256: good } };
const srv = http.createServer((q, r) => { const m = /^\/(\w+)\/(latest\.json|a\.exe)$/.exec(q.url); if (!m) { r.statusCode = 404; return r.end(); } if (m[2] === 'a.exe') return r.end(body); r.end(JSON.stringify(feeds[m[1]])); });
srv.listen(0, '127.0.0.1', async () => {
  const port = srv.address().port; let fail = 0;
  for (const [name, want] of [['nohash', 'error'], ['badhash', 'error'], ['evil', 'error'], ['traversal', 'error'], ['good', 'ready']]) {
    let last; await create({ getUrl: () => `http://127.0.0.1:${port}/${name}`, version: '1.0.0', emit: o => { last = o; }, tmpDir: require('os').tmpdir() }).check();
    const ok = last && last.state === want; if (!ok) fail++; console.log((ok ? 'ok   ' : 'FAIL ') + name + ' -> ' + (last && last.state));
  }
  srv.close(); process.exit(fail ? 1 : 0);
});
