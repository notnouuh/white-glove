// Checks the backup-file protections. Run: node test/datasafe.js
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), ds = require('../datasafe.js');
let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.error('FAIL:', m); } };
const mk = () => fs.mkdtempSync(path.join(os.tmpdir(), 'wgds-'));
const big = n => JSON.stringify({ profile: { name: 'T' }, tx: Array.from({ length: n }, (_, i) => ({ id: i })), hold: [] });
const T0 = new Date(2027, 0, 5, 9, 0, 0).getTime(), MIN = 60000;
const dataFile = u => path.join(u, 'whiteglove-data.json'), bk = u => path.join(u, 'backups');
const names = u => fs.readdirSync(bk(u)).sort();

// weight
ok(ds.weight(big(50)) === 50 + 1 + 0 + 0 + 0 || ds.weight(big(50)) > 50, 'weight counts array items');
ok(ds.weight('nope') === 0 && ds.weight('[1,2]') === 0, 'weight of junk is 0');

// normal saves write file, daily and first-of-day; first-of-day is never overwritten
{
  const u = mk(), st = { since: null };
  ok(ds.save(u, big(40), st, T0) === true, 'first save ok');
  ok(fs.readFileSync(dataFile(u), 'utf8') === big(40), 'data written');
  ok(names(u).includes('first-2027-01-05.json') && names(u).includes('data-2027-01-05.json'), 'first + daily exist');
  ok(ds.save(u, big(45), st, T0 + MIN) === true, 'growth ok');
  ok(fs.readFileSync(path.join(bk(u), 'first-2027-01-05.json'), 'utf8') === big(40), 'first-of-day not overwritten (holds the state at the first save)');
  ok(fs.readFileSync(path.join(bk(u), 'data-2027-01-05.json'), 'utf8') === big(45), 'daily updated');
  // first-of-day on a later day holds what was on disk before that day's first save
  ds.save(u, big(46), st, T0 + 24 * 60 * MIN);
  ok(fs.readFileSync(path.join(bk(u), 'first-2027-01-06.json'), 'utf8') === big(45), 'next day first = end of previous day');
}

// shrink guard: held back, old copy and daily kept, accepted after HOLD_MS
{
  const u = mk(), st = { since: null };
  ds.save(u, big(100), st, T0);
  const r = ds.save(u, big(5), st, T0 + MIN);
  ok(r === 'shrunk', 'big shrink is held back');
  ok(fs.readFileSync(dataFile(u), 'utf8') === big(100), 'file keeps the old data while held');
  ok(fs.readFileSync(path.join(bk(u), 'data-2027-01-05.json'), 'utf8') === big(100), 'daily keeps the old data while held');
  ok(names(u).some(n => n.startsWith('held-')), 'held copy kept aside');
  ok(ds.save(u, big(5), st, T0 + 5 * MIN) === 'shrunk', 'still held at 5 min');
  ok(ds.save(u, big(5), st, T0 + 12 * MIN) === true, 'accepted after 10 min of staying small (a real mass delete)');
  ok(fs.readFileSync(dataFile(u), 'utf8') === big(5), 'file updated after the hold');
  ok(names(u).some(n => n.startsWith('before-shrink-')), 'before-shrink snapshot kept');
}

// shrink that recovers resets the timer
{
  const u = mk(), st = { since: null };
  ds.save(u, big(100), st, T0);
  ds.save(u, big(5), st, T0 + MIN);
  ok(st.since != null, 'timer started');
  ds.save(u, big(90), st, T0 + 2 * MIN);
  ok(st.since == null, 'timer reset after recovery');
}

// small data and bad input
{
  const u = mk(), st = { since: null };
  ds.save(u, big(10), st, T0);
  ok(ds.save(u, JSON.stringify({ profile: { name: 'T' }, note: 'small but valid' }), st, T0 + MIN) === true, 'tiny stores are never guarded');
  ok(ds.save(u, 'x', st, T0) === false && ds.save(u, null, st, T0) === false, 'junk rejected');
  ok(ds.save(u, 'x'.repeat(41e6), st, T0) === false, 'oversized rejected');
}

// retention
{
  const u = mk(), st = { since: null };
  for (let i = 0; i < 20; i++) ds.save(u, big(30 + i), st, T0 + i * 24 * 60 * MIN);
  ok(names(u).filter(n => n.startsWith('data-')).length === 7, 'keeps 7 dailies');
  ok(names(u).filter(n => n.startsWith('first-')).length === 14, 'keeps 14 first-of-day');
}

// pre-update snapshot
{
  const u = mk(), st = { since: null };
  ok(ds.preUpdate(u, '1.0.0') === false, 'no data file, no snapshot');
  ds.save(u, big(30), st, T0);
  ok(ds.preUpdate(u, '2.394.0') === true && names(u).some(n => /^pre-update-.*v2\.394\.0\.json$/.test(n)), 'pre-update snapshot written');
  for (let i = 0; i < 5; i++) ds.preUpdate(u, '9.9.' + i);
  ok(names(u).filter(n => n.startsWith('pre-update-')).length === 3, 'keeps 3 pre-update snapshots');
}
if (bad) { console.error(bad + ' data-safety check(s) failed'); process.exit(1); }
console.log('Data-safety checks passed.');
