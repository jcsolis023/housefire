// Pretend Medicaid check. Nothing typed here leaves the page or is saved: results are random and made up.
const LEVELS = [['QMB','QMB Only'],['QMB+','QMB+'],['SLMB','SLMB Only'],['SLMB+','SLMB+'],['QI','QI'],['QDWI','QDWI'],['FBDE','FBDE']];
const LVNOTE = {'QMB':'Medicaid pays Medicare premiums and cost sharing.','QMB+':'Medicaid pays Medicare premiums and cost sharing, plus full Medicaid benefits.','SLMB':'Medicaid pays the Part B premium only.','SLMB+':'Medicaid pays the Part B premium, plus full Medicaid benefits.','QI':'Medicaid pays the Part B premium only, while state funds last.','QDWI':'Medicaid pays the Part A premium only.','FBDE':'Full Medicaid benefits, without a Medicare savings program.'};
const ODDS = {'QMB+':36,'QMB':16,'SLMB+':14,'FBDE':12,'SLMB':10,'QI':9,'QDWI':3};
const LVMISS = .55, LVMAX = 6; // chance that one try fails, and the try that always works
// Practice clients (made-up names). The same name always gets the same level and number; any other name gets a random level.
const CLIENTS = {
  'QMB+': ['Daniel Reyes', 'Priya Lindqvist', 'Caleb Nakamura', 'Brooke Hendry'],
  'FBDE': ['Megan Whitaker', 'Marcus Bell', 'Olivia Trent'],
  'SLMB+': ['Tyler Okafor', 'Hannah Duarte', 'Ramon Castillo'],
  'QMB': ['Dylan Akers', 'Simone Abara', 'Jacob Feld', 'Kayla Brennan', 'Andre Villalobos', 'Lauren Pruitt', 'Ethan Sato', 'Natalie Ross', 'Isaiah Monroe', 'Chloe Dvorak'],
  'SLMB': ['Victor Hale', 'Sofia Lindgren', 'Owen Pacheco', 'Maya Thibodeaux'],
  'QI': ['Ava Oduya', 'Malik Tennant', 'Gabriella Ruiz'],
  'QDWI': ['Nathan Greer', 'Emily Sorensen', 'Trevor Quinlan']
};
const nameKey = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const BYNAME = Object.fromEntries(Object.entries(CLIENTS).flatMap(([k, L]) => L.map(n => [nameKey(n), k])));
const lvName = c => LEVELS.find(l => l[0] === c)?.[1] || c;
const newMc = () => ({by:'aid', num:'', sex:'', first:'', last:'', busy:false, err:'', fails:0});
let MC = newMc();
function mcBad() {
  const v = MC.num.trim(), d = v.replace(/\D/g, '');
  if (!v) return MC.by === 'aid' ? 'Type a Medicaid number. The number 1 works for practice.' : 'Type a practice Social Security number, such as 000-12-3456.';
  if (!/^DEMO/i.test(v) && d.length > 3 && !(MC.by === 'ssn' && /^000/.test(d))) return MC.by === 'aid' ? 'Use 1, or a made-up number that starts with DEMO. Real Medicaid numbers are blocked in training.' : 'Use a made-up number that starts with 000. Real Social Security numbers are blocked in training.';
  return !MC.first.trim() || !MC.last.trim() ? 'Type the practice client\'s first and last name.' : !MC.sex ? 'Choose male or female.' : '';
}
function pickLevel() { // weighted, and only levels that some plan here takes, so the filtered list is never empty
  const have = new Set(areaPlans().flatMap(p => p.md || [])), L = Object.entries(ODDS).filter(([k]) => !have.size || have.has(k));
  let r = Math.random() * L.reduce((s, x) => s + x[1], 0); return (L.find(x => (r -= x[1]) < 0) || L[0])[0];
}
function mcRun() {
  if (MC.busy) return; MC.err = mcBad(); if (MC.err) return;
  const q = MC; q.busy = true;
  setTimeout(() => {
    if (MC !== q) return; q.busy = false;
    if (q.fails + 1 < LVMAX && Math.random() < LVMISS) { q.fails++; q.err = 'Something went wrong with the Medicaid lookup. Try again, or call the state Medicaid office.'; draw(); return; }
    const nm = nameKey(q.first + ' ' + q.last), known = BYNAME[nm], c = known || pickLevel();
    S.mcd = {level:c, id:'DEMO' + String(Math.floor(1e7 + (known ? hash(nm) : Math.random()) * 9e7)), name:known ? CLIENTS[known].find(n => nameKey(n) === nm) : `${q.first.trim()} ${q.last.trim()}`, was:[S.lis, S.lisLevel]};
    if (c !== 'QDWI') { S.lis = 'Y'; S.lisLevel = /SLMB|QI/.test(c) ? '2' : '1'; } // these levels get Extra Help automatically
    for (const k of Object.keys(S.f)) if (/^(md|sn):/.test(k)) delete S.f[k];
    S.f['sn:D'] = S.f['md:' + c] = true; S.shown = 30; draw(); toast(`Medicaid level found: ${lvName(c)}`);
  }, Math.random() < .3 ? 700 + Math.random() * 800 : 2600 + Math.random() * 1900);
}
function mcEdit() { const m = S.mcd; if (m) { [S.lis, S.lisLevel] = m.was; delete S.f['sn:D']; delete S.f['md:' + m.level]; } S.mcd = null; MC = newMc(); }
function mcBox() {
  const m = S.mcd, q = MC;
  if (m) return `<section class="mcd ok" aria-label="Medicaid check"><div class="row"><span class="tag g">Medicaid level: ${h(lvName(m.level))}</span><span>Medicaid number <b>${h(m.id)}</b></span><span class="mut">${h(m.name)}</span><button class="btn txt sm" data-act="mcedit">Check someone else</button></div>${areaPlans().some(p => p.md?.includes(m.level)) ? '' : `<p class="unk"><b>No D-SNP in this county appears to take ${h(lvName(m.level))}.</b> Try another ZIP code, or clear the level to see every plan.</p>`}<p class="mut small">${LVNOTE[m.level]} Plans are filtered to this level. This is a made-up practice result.</p></section>`;
  const tog = (k, o) => `<div class="seg" role="group">${o.map(x => `<button type="button" aria-pressed="${q[k] === x[0]}" data-act="mcset" data-p="${k}" data-v="${x[0]}" ${q.busy ? 'disabled' : ''}>${x[1]}</button>`).join('')}</div>`;
  const f = (k, l, ph) => `<div class="fld"><label for="mc-${k}">${l}</label><input id="mc-${k}" data-mc="${k}" value="${h(q[k])}" placeholder="${ph || ''}" autocomplete="off" ${q.busy ? 'disabled' : ''}></div>`;
  return `<section class="mcd" aria-label="Medicaid check"><h2>Check Medicaid level <span class="mut small">practice, no real lookup</span></h2>${q.err ? `<div class="errbar" role="alert">${h(q.err)}</div>` : ''}
  <div class="mcf"><div><span class="lab">Search with</span>${tog('by', [['ssn','Social Security number'],['aid','Medicaid number']])}</div>${f('num', q.by === 'aid' ? 'Medicaid number' : 'Social Security number', q.by === 'aid' ? '1' : '000-12-3456')}<div><span class="lab">Gender</span>${tog('sex', [['M','Male'],['F','Female']])}</div>${f('first', 'First name')}${f('last', 'Last name')}
  <button class="btn" id="mc-go" data-act="mcrun" ${q.busy ? 'disabled' : ''}>${q.busy ? '<span class="spin" aria-hidden="true"></span> Checking…' : 'Check Medicaid'}</button></div></section>`;
}
