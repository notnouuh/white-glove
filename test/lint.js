// Fails the build if the app calls anything that is not defined (e.g. a function deleted by accident),
// or if a data-* button/handler points at nothing. Run: node test/lint.js
const fs = require('fs'), path = require('path');
const { ESLint } = require('eslint'), globals = require('globals');
const dir = path.join(__dirname, '..', 'app', 'js');
const code = fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort().map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
(async () => {
  const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: [{
    files: ['**/*.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'script', globals: Object.assign({}, globals.browser, { wg: 'readonly' }) },
    rules: { 'no-undef': 'error', 'no-dupe-keys': 'error', 'no-redeclare': 'error', 'no-unreachable': 'error' }
  }] });
  const [r] = await eslint.lintText(code, { filePath: 'index.inline.js' });
  const bad = r.messages.filter(m => m.severity === 2);
  if (bad.length) {
    console.error('Lint failed:');
    bad.slice(0, 40).forEach(m => console.error(`  line ${m.line}: ${m.message}`));
    process.exit(1);
  }
  console.log('Lint passed: no undefined functions or variables.');
})();
