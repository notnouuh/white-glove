// Guards against functions being deleted by accident: every top-level function/variable listed in
// test/functions.json must still exist. If you remove one on purpose, run: node test/functions.js --update
const fs = require('fs'), path = require('path'), espree = require('espree');
const dir = path.join(__dirname, '..', 'app', 'js'), base = path.join(__dirname, 'functions.json');
const code = fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort().map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
const names = new Set();
const ids = p => p.type === 'Identifier' ? [p.name] : p.type === 'ObjectPattern' ? p.properties.flatMap(q => ids(q.value || q.argument)) : p.type === 'ArrayPattern' ? p.elements.filter(Boolean).flatMap(ids) : p.type === 'AssignmentPattern' ? ids(p.left) : p.type === 'RestElement' ? ids(p.argument) : [];
for (const n of espree.parse(code, { ecmaVersion: 2023, sourceType: 'script' }).body) {
  if (n.type === 'FunctionDeclaration') names.add(n.id.name);
  else if (n.type === 'VariableDeclaration') n.declarations.forEach(d => ids(d.id).forEach(x => names.add(x)));
}
const now = [...names].sort();
if (process.argv.includes('--update') || !fs.existsSync(base)) { fs.writeFileSync(base, JSON.stringify(now, null, 0).replace(/","/g, '",\n"') + '\n'); console.log('Updated test/functions.json (' + now.length + ' names).'); process.exit(0); }
const was = JSON.parse(fs.readFileSync(base, 'utf8')), missing = was.filter(x => !names.has(x));
if (missing.length) { console.error('These top-level functions/variables disappeared:\n  ' + missing.join('\n  ') + '\nIf that is on purpose, run: node test/functions.js --update'); process.exit(1); }
console.log('Function check passed (' + now.length + ' names).');
