// Shell, remaining screens, events and start-up.
const ICON = {start:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>',quote:'<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 8h6M9 12h6"/>',current:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',reporting:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',agent:'<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/>'};
const NAV = [['start','Customer'],['quote','Quote'],['current','Current plan'],['reporting','Reporting'],['agent','Agent'],['help','Help']];
function vStart() {
  return `<div class="narrow"><h1>Start a practice quote</h1><p class="mut">2027 Medicare Advantage plans in every county, with no group or Part D only plans. No appointment needed.</p><div class="tabs"><button class="${S.startTab === 'zip' ? 'on' : ''}" data-act="stab" data-v="zip">ZIP code</button><button class="${S.startTab === 'look' ? 'on' : ''}" data-act="stab" data-v="look">Customer lookup</button></div>
  <div class="card">${zipBox('sz')}${countyPick()}${S.startTab === 'look' ? `${inp('mbi','Medicare number',{req:true,ph:'DEMO1234567',err:S._e?.mbi})}${inp('dob','Date of birth',{req:true,ph:'mm/dd/yyyy',err:S._e?.dob})}${chk('consent','Optional: the client allows us to use their ZIP, Medicare number and birth date to look up their details (practice)',{err:S._e?.consent})}<button class="btn sec" data-act="lookup">Look up</button>${S.looked ? `<div class="note" style="margin-top:12px"><b>Practice result:</b> Parts A and B active. To check Medicaid, choose Special needs plans on the quote page. These details are made up.</div>` : ''}` : ''}
  <div class="row" style="margin-top:18px"><button class="btn" data-act="viewplans" ${S.fips ? '' : 'disabled'}>View plans</button><button class="btn sec" data-act="needs" data-v="menu" ${S.fips ? '' : 'disabled'}>Add doctors and medications</button></div></div></div>`;
}
let cq = '';
function curResults() {
  const n = norm(cq), w = n.split(/\s+/); if (n.length < 3) return '';
  const r = D.cross.filter(x => { const t = norm(x[1] + ' ' + x[0].replace('-', '')) + ' ' + x[0].toLowerCase(); return w.every(k => t.includes(k)) || t.includes(cq.toLowerCase().trim()); });
  return `<p class="mut">${r.length} ${r.length === 1 ? 'match' : 'matches'}${r.length > 30 ? ', showing 30' : ''}</p>` + r.slice(0, 30).map(x => `<div class="prov"><b>${h(x[1])}</b> <span class="mut">${h(x[0])}</span><br>${x[2] ? `2027: ${h(x[3])} (${h(x[2])})<br><span class="tag g">${h(statusText(x[4]))}</span>` : `<span class="tag r">Ends December 31, 2026</span>`}<div><button class="btn txt sm" data-act="setcur" data-v="${h(x[0])}">Set as current plan</button></div></div>`).join('');
}
function vCurrent() {
  return `<div class="mid"><h1>What happens to the client's 2026 plan?</h1><p class="mut">Search the 2026 plan by name or ID, such as H5216-001. Results come from the CMS 2027 plan crosswalk.</p>${S.cur ? `<div class="card"><h2>Current plan: ${h(S.cur[1])}</h2><p>${S.cur[2] ? `Continues in 2027 as ${h(S.cur[3])} (${h(S.cur[2])}). ${h(statusText(S.cur[4]))}` : 'This plan ends December 31, 2026. The client may qualify for a special enrollment period (code MYT).'}</p><button class="btn txt sm" data-act="clearcur">Remove</button></div>` : ''}<div class="card"><label for="cq">2026 plan</label><input id="cq" autocomplete="off" value="${h(cq)}"><div id="cres" style="margin-top:12px">${D.cross ? curResults() : ''}</div></div></div>`;
}
function vReporting() {
  return `<h1>Reporting</h1><div class="card scroll"><h2>Practice enrollments</h2>${S.sent.length ? `<table><tr><th>Code</th><th>First</th><th>Last</th><th>Carrier</th><th>Plan</th><th>Effective</th><th>Status</th><th>Submitted</th></tr>${S.sent.map(x => `<tr>${x.map(c => `<td>${h(c)}</td>`).join('')}</tr>`).join('')}</table>` : '<p class="mut">Finish a practice application and it will show up here.</p>'}</div>`;
}
function vAgent() {
  const orgs = S.fips ? [...new Set(areaPlans().map(p => p.org))].sort() : [];
  return `<div class="mid"><h1>Agent profile</h1><div class="card"><div class="grid">${inp('agent.name','Name (made up)')}${inp('agent.npn','NPN (made up)')}</div></div><div class="card"><h2>Practice appointments</h2><p>All carriers start as ready to sell. Uncheck one to practice what an agent sees without an appointment.</p>${orgs.length ? orgs.map(o => `<label class="ck"><input type="checkbox" data-act="appt" data-v="${h(o)}" ${S.notAppt.includes(o) ? '' : 'checked'}><span>${h(o)}</span></label>`).join('') : '<p class="mut">Enter a ZIP code first to see its carriers.</p>'}</div></div>`;
}
function vHelp() {
  return `<div class="mid"><h1>What is real here, and what is practice</h1><div class="card"><h2>Real</h2><ul>${(D.meta.real || []).map(x => `<li>${h(x)}</li>`).join('')}</ul></div><div class="card"><h2>Practice or estimated</h2><ul>${(D.meta.practice || []).map(x => `<li>${h(x)}</li>`).join('')}</ul></div><p class="mut">HouseFire logo: <a href="https://openmoji.org/library/emoji-E089/" target="_blank" rel="noopener">OpenMoji</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>.</p><div class="card"><h2>Suggested exercise</h2><ol><li>Enter a ZIP code and choose the county.</li><li>Find a doctor online, confirm the name, then paste it into Search providers and save.</li><li>Look up a drug's spelling online, then paste it into Medications.</li><li>Change the pharmacy on one plan and watch the drug cost move.</li><li>Choose Special needs plans, run the Medicaid check, and see the list filter to that level. It fails now and then on purpose, so try again.</li><li>Compare two plans, then confirm the doctor in the carrier's directory.</li><li>Run the enrollment to the end.</li></ol></div></div>`;
}
function drawModal() {
  const el = $('#modal'), f = document.activeElement?.id, at = document.activeElement?.selectionStart, sc = el.querySelector('.b')?.scrollTop || 0;
  el.innerHTML = PM ? pharmModal() : VM ? verifyModal() : DS ? docModal() : BM ? `<section class="dlg" role="dialog" aria-label="Benefits"><header><h2>${h(planBy(BM).name)}</h2><button class="x" data-act="closemodal" aria-label="Close">×</button></header><div class="b">${benTable(planBy(BM))}</div><footer><button class="btn" data-act="closemodal">Done</button></footer></section>` : '';
  const b = el.querySelector('.b'); if (b) b.scrollTop = sc; if (f) { const n = document.getElementById(f); n?.focus(); try { if (at != null) n.setSelectionRange(at, at); } catch {} }
}
const rxNow = () => loadRx().then(draw).catch(() => toast('Drug and pharmacy data did not load'));
let BM = null, lastView = '';
function draw() {
  const f = document.activeElement, id = f?.id, pos = f?.selectionStart, sc = $('#scroll')?.scrollTop || 0, psc = $('#panel .b')?.scrollTop || 0;
  const key = S.view + S.detail + S.mode + S.en?.step + S.en?.done;
  const V = {start:vStart, quote:vQuote, current:vCurrent, reporting:vReporting, agent:vAgent, help:vHelp, enroll:vEnroll};
  $('#app').innerHTML = `<nav class="rail" aria-label="Main">${NAV.map((n, i) => `${i === 5 ? '<span class="sp"></span>' : ''}<button class="${S.view === n[0] || S.view === 'enroll' && n[0] === 'quote' ? 'on' : ''}" data-act="go" data-v="${n[0]}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n[0]]}</svg>${n[1]}</button>`).join('')}</nav><div class="main"><header class="top"><strong class="brand"><img src="logo.svg" alt="" width="40" height="40">HouseFire</strong>${S.code ? `<span class="chip">Session ${S.code}</span>` : ''}<button class="btn line sm" data-act="needs" data-v="menu">Needs assessment</button><button class="btn txt sm" data-act="reset">Reset session</button></header><div id="scroll">${V[S.view]()}</div></div>`;
  $('#scroll').scrollTop = key === lastView ? sc : 0; lastView = key;
  drawPanel(); if ($('#panel .b')) $('#panel .b').scrollTop = psc;
  if (id) { const n = document.getElementById(id); if (n) { n.focus({preventScroll:true}); try { if (pos != null) n.setSelectionRange(pos, pos); } catch {} } }
  save();
}
const A = {
  seg: (v, el) => { const p = el.dataset.p; if (p === 'enrolledNow') { nq = ''; if (v === 'N') S.cur = null; else if (v === 'Y') setTimeout(() => $('#nowq')?.focus()); } put(p, get(p) === v && !['mode','pharmUse'].includes(p) ? '' : v); if (p === 'pharmUse') { S.ph = {}; if (MD?.d) { MD.freq = v === 'M' ? 3 : 1; MD.qty = qtyFor(doses(MD.d).find(x => x[0] === MD.dose)?.[1], MD.dose, MD.freq); } rxNow(); } if (p === 'mode') S.shown = 30; },
  go: v => { S.view = v === 'quote' && S.en && !S.en.done ? 'enroll' : v; if (S.view !== 'enroll' && S.en?.done) S.en = null; P = null; if (v === 'current' && !D.cross) load('data/crosswalk.json').then(x => { D.cross = x; draw(); }); },
  stab: v => { S.startTab = v; }, needs: v => { P = v; MD = null; }, sec: v => { P = v; MD = null; }, closepanel: () => { P = null; MD = null; },
  viewplans: () => { S.view = 'quote'; S.detail = null; S.mode = S.mode === 'xray' ? 'xray' : 'list'; S.en = null; P = null; S.code ||= Array.from({length:8}, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.random() * 31 | 0]).join(''); },
  lookup: () => { const e = {}; const m = vMbi(S.mbi), d = vDob(S.dob); if (m) e.mbi = m; if (d) e.dob = d; if (!S.consent) e.consent = 'Get permission before a lookup.'; S._e = e; S.looked = !Object.keys(e).length; },
  reset: () => { const keep = S.sent; S = blank(); S.sent = []; P = MD = DS = VM = BM = PM = null; cq = nq = ''; MC = newMc(); drawModal(); toast('Session cleared'); },
  prio: v => { S.prio = S.prio.includes(v) ? S.prio.filter(x => x !== v) : [...S.prio, v]; },
  primary: v => { S.docs.unshift(S.docs.splice(+v, 1)[0]); }, deldoc: v => { S.docs.splice(+v, 1); },
  docsearch: () => { DS = newDS(); if (!D.specs) load('data/specs.json').then(x => { D.specs = x; if (DS) drawModal(); }).catch(() => {}); },
  manual: () => { DS.manual = !DS.manual; DS.err = ''; if (DS.manual) DS.spec = ''; },
  manualsave: () => { if (norm(DS.last).length < 2) { DS.err = 'Type the last name.'; return; } S.docs.push({id:'M' + hash(DS.first + DS.last + DS.addr).toString(36).slice(2, 10), last:DS.last, first:DS.first, spec:DS.spec || 'Specialty not given', locs:DS.addr ? [{addr:DS.addr}] : []}); DS = newDS(); toast('Provider saved'); },
  dsedit: () => { DS.edit = true; }, dsnew: () => { DS.res = null; }, dsmore: () => { DS.n += 20; }, dsexp: v => { DS.exp[v] = !DS.exp[v]; }, dspick: (v, el) => { DS.pick[v] = el.checked; }, dsrun: () => { runDocs().catch(() => { DS.busy = false; DS.err = 'The provider list did not load. Try again.'; drawModal(); }); },
  savedoc: v => { const d = DS.res.find(x => x.id === v), l = d.locs.filter((x, i) => DS.pick[v + '|' + i] !== false); if (!l.length) return toast('Check at least one location'); S.docs.push({id:d.id, last:title(d.last), first:title(d.first), spec:d.spec, locs:l, nets:d.nets}); toast('Provider saved'); },
  rmdoc: v => { S.docs = S.docs.filter(d => d.id !== v); toast('Doctor removed'); }, hideoon: () => { S.hideOon = true; }, bens: v => { BM = v; }, rxdet: v => { S.detail = v; S.dtab = 'rx'; },
  chph: v => { openPharm(v); }, phpref: () => { PM.pref = !PM.pref; PM.pg = 1; }, phall: () => { PM.all = !PM.all; }, phpg: v => { PM.pg = +v; },
  phsel: v => { PM.sel = v === 'MAIL' ? MAIL : PM.list.find(x => x.id === v); },
  phsave: () => { const q = PM, one = q.sel; if (!q.k || q.all) { S.ph = {}; S.phAuto = false; if (one.id === 'MAIL') S.pharmUse = 'M'; else { S.pharmacy = one; S.pharmUse = 'Y'; } } else S.ph[q.k] = one; PM = null; if (one.id === 'MAIL' && S.meds.some(m => m.freq < 3)) { P = 'meds'; MD = null; toast('Mail order needs a 90-day supply for each drug'); } else toast('Pharmacy changed to ' + one.n); },
  closemodal: () => { if (PM) PM = null; else if (VM) VM = null; else if (BM) BM = null; else DS = null; },
  medadd: () => { MD = {q:'', d:null, conds:[], i:-1}; setTimeout(() => $('#drugq')?.focus()); load('data/formulary.json').then(x => { D.fm = x; }).catch(() => {}); load('data/prices.json').then(x => { D.price = x; }).catch(() => {}); if (!D.drugs) load('data/drugs.json').then(x => { D.drugs = x; if (MD && $('#drugq')) drawDrugs(); }).catch(() => toast('The drug list did not load')); },
  medcancel: () => { MD = null; }, medchange: () => { MD.d = null; MD.q = ''; setTimeout(() => $('#drugq')?.focus()); }, drugpick: v => { chooseDrug(MD.list[+v]); },
  cond: v => { const none = v === 'No conditions'; MD.conds = MD.conds.includes(v) ? MD.conds.filter(x => x !== v) : none ? [v] : [...MD.conds.filter(x => x !== 'No conditions'), v]; MD.err = ''; },
  medsave: () => { if (!(+MD.qty > 0)) { MD.err = 'Enter a quantity.'; return; } if (!MD.conds.length) { MD.err = 'Choose a condition, or choose No conditions.'; return; } const m = {name:MD.d[0], brand:!!MD.d[1], rx:doses(MD.d).find(x => x[0] === MD.dose)?.[1], generic:MD.d[2] || '', dose:MD.dose, qty:+MD.qty, freq:+MD.freq, conds:MD.conds, d:MD.d}; if (MD.i >= 0) S.meds[MD.i] = m; else S.meds.push(m); MD = null; S.hideSnpAuto = false; toast('Medication saved'); rxNow(); },
  mededit: v => { const m = anyMail() ? to90(S.meds[+v]) : S.meds[+v]; MD = {...m, conds:[...m.conds], q:'', i:+v}; }, meddel: v => { S.meds.splice(+v, 1); },
  ptype: v => { S.type = v; S.shown = 30; S.f = v === 'snp' && S.mcd ? {'sn:D':true, ['md:' + S.mcd.level]:true} : {}; S.xsel = null; },
  mcset: (v, el) => { const k = el.dataset.p; if (k === 'by' && MC.by !== v) { MC.num = ''; MC.err = ''; } MC[k] = v; }, mcrun: () => { mcRun(); }, mcedit: () => { mcEdit(); }, flt: v => { S.f[v] = !S.f[v]; S.shown = 30; }, clearf: () => { S.f = {}; }, fopen: () => { S.fopen = !S.fopen; }, unauto: () => { S.hideSnpAuto = true; },
  more: () => { S.shown += 30; }, month: v => { S.mo[v] = !(S.mo[v] ?? v === '0'); }, open: v => { S.open[v] = !S.open[v]; }, detail: v => { S.detail = v; S.dtab = 'ben'; }, dtab: v => { S.dtab = v; }, jump: v => { document.getElementById(v)?.scrollIntoView({block:'start'}); return false; },
  back: () => { S.detail = null; if (S.mode === 'compare') S.mode = 'list'; }, xsel: v => { S.xsel = v; }, xtab: v => { S.xtab = v; },
  cmp: v => { if (S.compare.includes(v)) S.compare = S.compare.filter(x => x !== v); else if (S.compare.length > 2) toast('You can compare 3 plans at a time'); else S.compare.push(v); }, cmpclear: () => { S.compare = []; }, compare: () => { S.mode = 'compare'; }, email: () => { toast('Practice only: no email was sent'); },
  verify: v => { const i = v.lastIndexOf('|'); VM = [v.slice(0, i), v.slice(i + 1)]; }, mark: v => { const k = VM.join('|'); if (v) S.verified[k] = v; else delete S.verified[k]; VM = null; },
  enroll: v => { startEnroll(v); }, closeen: () => { S.en = null; S.view = 'quote'; }, step: v => { if (+v <= S.en.max) { clearReal(S.en); S.en.step = +v; S.en.e = +v < S.en.max ? check(+v) : {}; } }, per: v => { S.en.m.per = v; }, revben: () => { BM = S.en.k; },
  next: () => { const n = S.en, c = clearReal(n); // missed items never block; they are only pointed out
    if (c) toast('Removed something that looked like real client information');
    if (n.step < 4) { n.step++; n.max = Math.max(n.max, n.step); n.e = n.step < n.max ? check(n.step) : {}; return; }
    n.miss = STEPS.map((s, i) => Object.keys(check(i)).length); n.e = {};
    const p = planBy(n.k), t = new Date(); n.done = 'DEMO-' + Math.random().toString(36).slice(2, 8).toUpperCase(); S.sent.unshift([n.done, n.a.first || 'Not entered', n.a.last || 'Not entered', p.org, p.name, n.m.eff, 'Practice, not sent', t.toLocaleString()]); },
  appt: v => { S.notAppt = S.notAppt.includes(v) ? S.notAppt.filter(x => x !== v) : [...S.notAppt, v]; },
  setcur: v => { S.cur = D.cross.find(x => x[0] === v); toast('Current plan set'); }, clearcur: () => { S.cur = null; nq = ''; if (P === 'basic') setTimeout(() => $('#nowq')?.focus()); },
  nowpick: v => { const x = nowList().find(y => y[0] + y[1] === v), d = D.now[nowState()]; S.cur = x[5] ? [...x, d.pdp[x[2]]] : x; nq = ''; toast('Current plan set. It will show first in the plan list.'); }
};
document.addEventListener('click', ev => { const el = ev.target.closest('[data-act]'); if (!el || el.disabled) { if (ev.target.id === 'panel') { P = null; MD = null; draw(); } return; } if (A[el.dataset.act](el.dataset.v, el) === false) return; draw(); drawModal(); });
document.addEventListener('input', ev => { const t = ev.target, d = t.dataset;
  if (t.id === 'drugq') { MD.q = t.value; if (D.drugs) drawDrugs(); return; }
  if (t.id === 'cq') { cq = t.value; if (D.cross) $('#cres').innerHTML = curResults(); return; }
  if (t.id === 'nowq') { nq = t.value; nhi = 0; $('#nowlist').innerHTML = nowUl(); t.closest('.fld').scrollIntoView({block:'start'}); return; }
  if (d.ch === 'zip') { const v = t.value.replace(/\D/g, ''); t.value = v; if (v.length === 5) pickZip(v).catch(() => toast('Plan data did not load')).then(() => { S.ph = {}; if (S.phAuto) S.pharmacy = null; draw(); rxNow(); }); else if (S.fips || S.zip.length === 5) { S.zip = v; S.fips = ''; draw(); } else S.zip = v; return; }
  if (d.mc) { MC[d.mc] = t.value; return; }
  if (d.ds && t.tagName === 'INPUT') { DS[d.ds] = t.value; if (d.ds === 'zip') DS.zip = t.value.trim(); return; }
  if (d.pm && t.tagName === 'INPUT') { PM[d.pm] = t.value; if (d.pm === 'q') { PM.pg = 1; drawModal(); } return; }
  if (d.md && t.tagName === 'INPUT') { MD[d.md] = t.value; return; }
  if (d.bind) { put(d.bind, t.type === 'checkbox' ? t.checked : t.value); save(); if (d.re != null && t.type === 'checkbox') draw(); }
});
document.addEventListener('change', ev => { const t = ev.target, d = t.dataset;
  if (d.ch === 'county') { S.fips = t.value; S.compare = []; S.detail = null; (S.fips ? loadPlans() : Promise.resolve()).catch(() => toast('Plan data did not load')).then(() => { S.ph = {}; draw(); rxNow(); }); return; }
  if (d.pm === 'rad') { PM.rad = +t.value; pullPharms(); return; }
  if (d.pm === 'where') { pullPharms(); return; }
  if (d.ds && t.tagName === 'SELECT') { DS[d.ds] = d.ds === 'rad' ? +t.value : t.value; drawModal(); return; }
  if (d.md && t.tagName === 'SELECT') { MD[d.md] = d.md === 'freq' ? +t.value : t.value; MD.qty = qtyFor(doses(MD.d).find(x => x[0] === MD.dose)?.[1], MD.dose, MD.freq); draw(); return; }
  if (d.bind && d.re != null && t.type !== 'checkbox') { put(d.bind, t.value); setTimeout(draw); }
});
document.addEventListener('paste', ev => { const t = ev.target, k = t.dataset?.ds; if (k !== 'first' && k !== 'last') return; const n = splitName(ev.clipboardData.getData('text')); if (!n) return; ev.preventDefault(); if (n[0]) [DS.first, DS.last] = n; else DS[k] = n[1]; drawModal(); });
document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape') { if ($('#modal').innerHTML) A.closemodal(); else if (P) { P = null; MD = null; } else return; draw(); drawModal(); }
  if (ev.target.dataset?.ds && ev.target.tagName === 'INPUT' && ev.key === 'Enter' && !DS.manual) A.dsrun();
  if (ev.target.dataset?.mc && ev.key === 'Enter') { mcRun(); draw(); }
  if (ev.target.dataset?.pm === 'where' && ev.key === 'Enter') pullPharms();
  if (ev.target.id === 'nowq') { const b = [...document.querySelectorAll('#nowlist button')]; if (!b.length) return; if (/Arrow(Down|Up)/.test(ev.key)) { ev.preventDefault(); b[nhi]?.classList.remove('hi'); nhi = (nhi + (ev.key === 'ArrowDown' ? 1 : -1) + b.length) % b.length; b[nhi].classList.add('hi'); b[nhi].scrollIntoView({block:'nearest'}); } if (ev.key === 'Enter') { ev.preventDefault(); b[nhi].click(); } return; }
  if (ev.target.id === 'drugq') { const b = [...document.querySelectorAll('#druglist button')]; if (!b.length) return; if (/Arrow(Down|Up)/.test(ev.key)) { ev.preventDefault(); b[hi]?.classList.remove('hi'); hi = (hi + (ev.key === 'ArrowDown' ? 1 : -1) + b.length) % b.length; b[hi].classList.add('hi'); b[hi].scrollIntoView({block:'nearest'}); } if (ev.key === 'Enter') { ev.preventDefault(); b[Math.max(hi, 0)].click(); } }
});
async function boot(saved) {
  try { [D.zips, D.counties, D.meta, D.nc] = await Promise.all([load('data/zips.json'), load('data/counties.json'), load('data/meta.json'), load('data/nocomm.json')]); }
  catch { $('#app').innerHTML = '<p class="loading">The plan data did not load. Refresh the page to try again.</p>'; return; }
  let s = saved; if (!s?.view) try { s = JSON.parse(localStorage.getItem('housefire-v2')); } catch {}
  if (s?.view) S = {...blank(), ...s, meds: (s.meds || []).filter(m => m.rx)};
  if (S.fips) await loadPlans().catch(() => { S.fips = ''; });
  if (S.en && !planBy(S.en.k)) { S.en = null; S.view = 'quote'; }
  if (S.view === 'current') load('data/crosswalk.json').then(x => { D.cross = x; draw(); });
  draw(); rxNow();
}
{ const hot = window.claude?.hot; hot?.snapshot?.(() => S); if (hot?.ready) hot.ready(boot); else boot(hot?.data); }
