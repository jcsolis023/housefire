// Needs assessment panel, doctor search, prescriptions.
let P = null;            // open panel section
let DS = null;           // doctor search
let MD = null;           // medication being edited
const CONDS = ['Diabetes','Chronic heart failure','Cardiovascular disease','Chronic lung disease','End-stage renal disease','Condition not listed','No conditions'];
const CSNP = {Diabetes:/diabet/i,'Chronic heart failure':/heart failure/i,'Cardiovascular disease':/cardio/i,'Chronic lung disease':/lung/i,'End-stage renal disease':/renal|ESRD|dialysis/i};
const chronic = () => [...new Set(S.meds.flatMap(m => m.conds))].filter(c => CSNP[c]);

function countyPick() {
  const c = zipCounties(S.zip); if (!S.zip) return '';
  if (S.zip.length === 5 && !zipRec(S.zip)) return `<p class="err">We don't have that ZIP code. Check the number.</p>`;
  return c.length > 1 ? `<div class="fld"><label class="req" for="county">County</label><select id="county" data-ch="county"><option value="">Choose the client's county</option>${c.map(x => `<option value="${x[0]}" ${x[0] === S.fips ? 'selected' : ''}>${h(x[1])}, ${x[2]}</option>`).join('')}</select></div>` : c.length ? `<p class="mut" style="margin-top:8px">${h(zipRec(S.zip)[0])}, ${c[0][2]}: ${h(c[0][1])}</p>` : '';
}
const zipBox = id => `<label class="req" for="${id}">ZIP code</label><input id="${id}" data-ch="zip" inputmode="numeric" maxlength="5" autocomplete="off" value="${h(S.zip)}">`;

function drawPanel() {
  const el = $('#panel'); if (!P) { el.innerHTML = ''; return; }
  const secs = {
    basic:['Basic information', () => S.zip ? `${S.zip}${S.looked ? ', practice lookup done' : ', lookup not done'}` : 'Add a ZIP code'],
    docs:['My doctors', () => S.docs.length ? `${S.docs.length} saved: ${S.docs.map(d => d.last).join(', ')}` : 'None saved'],
    meds:['Medications and pharmacy', () => (S.meds.length ? `${S.meds.length} saved` : 'None saved') + (pharmFor() ? `, ${pharmFor().n}` : '')],
    usage:['Usage and priorities', () => S.usage || S.prio.length ? [S.usage, ...S.prio].filter(Boolean).join(', ') : 'Not answered'],
    sep:['Enrollment period', () => S.sep || 'Not answered']};
  let body;
  if (P === 'menu') body = `<div class="menu">${Object.entries(secs).map(([k, v]) => `<button data-act="sec" data-v="${k}"><b>${v[0]}</b><span>${h(v[1]())}</span></button>`).join('')}</div>`;
  if (P === 'basic') body = `${zipBox('nz')}${countyPick()}
    <p class="note" style="margin-top:14px">The lookup is pretend. Use a Medicare number that starts with DEMO.</p>
    ${inp('mbi','Medicare number',{ph:'DEMO1234567',err:S._e?.mbi})}${inp('dob','Date of birth',{ph:'mm/dd/yyyy',err:S._e?.dob})}
    ${chk('consent','The client gave permission to look up their eligibility (practice)',{err:S._e?.consent})}
    <button class="btn sec" data-act="lookup">Look up</button>${S.looked ? `<div class="note" style="margin-top:12px"><b>Practice result:</b> Parts A and B active. To check Medicaid, choose Special needs plans on the quote page. These details are made up.</div>` : ''}
    ${ask('enrolledNow','Is the client in a Medicare Advantage or Part D plan now?',YN)}${S.enrolledNow === 'Y' ? curPick() : ''}`;
  if (P === 'docs') body = `${S.docs.length ? S.docs.map((d, i) => provCard(d, i)).join('') : `<h3>No saved providers</h3><p class="mut">Find the doctor online first, confirm the spelling, then paste the name into the search.</p>`}<button class="btn" data-act="docsearch">Search providers</button>`;
  if (P === 'meds') body = medPanel();
  if (P === 'usage') body = `${ask('usage','How often does the client use care?',['Rarely','Occasionally','Frequently','Unknown'])}
    <h3>Most important benefits (choose up to 3)</h3>${['See any provider','Frequent traveler','Vision','Flex card','Transportation','Keep my doctors','Dental','Hearing','OTC items'].map(x => `<label class="ck"><input type="checkbox" data-act="prio" data-v="${x}" ${S.prio.includes(x) ? 'checked' : ''} ${!S.prio.includes(x) && S.prio.length > 2 ? 'disabled' : ''}><span>${x}</span></label>`).join('')}`;
  if (P === 'sep') body = `${sel('sep','Which enrollment period fits this client?',PERIODS.map(x => x[1]).concat(SEPS.map(x => `SEP ${x[0]}: ${x[1]}`)),{none:'Not sure yet'})}<p class="mut small" style="margin-top:10px">You will confirm this again in the application.</p>`;
  el.innerHTML = `<section class="slide" role="dialog" aria-label="Needs assessment"><header>${P === 'menu' ? '' : `<button class="btn txt" data-act="sec" data-v="menu">Back</button>`}<h2>${P === 'menu' ? 'Needs assessment' : secs[P][0]}</h2><button class="btn txt" data-act="reset">New session</button><button class="x" data-act="closepanel" aria-label="Close">×</button></header><div class="b">${body}</div><footer><button class="btn" data-act="viewplans" ${S.fips ? '' : 'disabled'}>View all plans</button></footer></section>`;
}
// ---- current plan: what the client is in now. Part D plans can be picked here, but are never plans to sell.
let nq = '', nhi = 0;
const nowState = () => S.fips && D.counties[S.fips][1];
function loadNow() { const st = nowState(); if (!st || D.now[st]) return; load(`data/current/${st}.json`).then(x => { D.now[st] = x; draw(); }).catch(() => toast('The current plan list did not load')); }
function nowList() { const d = D.now[nowState()]; return d ? [...(d.c[S.fips] || []), ...(d.c['*'] || [])].sort((a, b) => a - b).map(i => d.p[i]) : []; }
function nowHits() {
  const w = norm(nq.replace(/-/g, ' ')).split(/\s+/).filter(Boolean); if (norm(nq).length < 2) return null;
  return nowList().filter(x => { const t = ' ' + norm((x[1] + ' ' + x[0] + (x[2] === x[0] ? ' ' + x[3] : '')).replace(/[-()]/g, ' ')); return w.every(k => t.includes(' ' + k)); });
}
function nowUl() {
  const r = nowHits(); if (!r) return '';
  const names = r.map(x => x[1]);
  return r.length ? `<ul>${r.map((x, i) => `<li><button data-act="nowpick" data-v="${h(x[0] + x[1])}" class="${i === nhi ? 'hi' : ''}">${h(x[1])}${names.indexOf(x[1]) !== names.lastIndexOf(x[1]) || !x[1].includes(x[0]) ? ` <span class="small">${h(x[0])}</span>` : ''}</button></li>`).join('')}</ul>` : `<p class="err">No plan in ${h(D.counties[S.fips][0])} matches. Check the spelling, or try the company name.</p>`;
}
function curPick() {
  if (!S.fips) return `<p class="mut">Enter the ZIP code${S.zip.length === 5 && zipRec(S.zip) ? ' and county' : ''} above to search plans in the client's area.</p>`;
  if (S.cur) return `<div class="fld"><span class="lab">Current plan</span><div class="prov"><b>${h(S.cur[1])}</b> <span class="mut small">${h(S.cur[0])}</span><br><span class="small">${h(curNext())}</span><div><button class="btn txt sm" style="padding-left:0" data-act="clearcur">Change plan</button></div></div></div>`;
  loadNow();
  return `<div class="fld ta"><label for="nowq">Search by plan name</label><input id="nowq" autocomplete="off" placeholder="Start typing the plan name" value="${h(nq)}"><div id="nowlist">${nowUl()}</div></div>`;
}
const curPlan = () => S.cur?.[2] ? areaPlans().find(isCur) : null;
function curNext() { // what the client's plan does in 2027
  const c = S.cur; if (!c[2]) return 'This plan ends December 31, 2026.';
  if (c[5]) return c[2] === c[0] ? 'This is a Part D drug plan. It continues in 2027.' : `This is a Part D drug plan. It becomes ${c[3]} in 2027.`;
  if (S.fips && !curPlan()) return `This plan isn't offered in ${D.counties[S.fips][0]} for 2027.`;
  return c[4] === 'New Plan' || c[4] === 'Initial Contract' ? 'This plan is new for 2027.' : c[2] === c[0] ? 'This plan continues in 2027.' : `This plan becomes ${c[3]} in 2027.`;
}
const provCard = (d, i) => `<div class="prov"><b>${h(d.last.toUpperCase())}${d.first ? ', ' + h(d.first.toUpperCase()) : ''}</b> ${i === 0 ? '<span class="tag g">Primary provider</span>' : ''}<br>${h(d.spec)}<br><span class="mut small">${h(d.locs[0]?.addr || '')}${d.locs.length > 1 ? `, and ${d.locs.length - 1} more` : ''}</span><div class="row">${i ? `<button class="btn txt sm" data-act="primary" data-v="${i}">Make primary</button>` : ''}<button class="btn txt sm" data-act="deldoc" data-v="${i}">Remove</button></div></div>`;

// ---- doctor search
const DTYPES = [['name','Doctor name'],['nameaddr','Doctor name and address'],['fac','Hospital, facility or medical group'],['spec','Specialty'],['addr','Address'],['npi','NPI']];
const newDS = () => ({t:'name', first:'', last:'', addr:'', city:'', fac:'', spec:'', npi:'', zip:S.zip, rad:25, res:null, sort:'near', fs:'', fg:'', fc:'', n:20, busy:false, err:'', edit:false, exp:{}, pick:{}, manual:false, specs:[], cities:[]});
const title = s => s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase());
async function nearDocs() {
  const o = zipRec(DS.zip), near = {}, pre = new Set();
  for (const z in D.zips) { const m = miles(o, D.zips[z]); if (m <= DS.rad) { near[z] = m; pre.add(z.slice(0, 2)); } }
  const out = new Map();
  await Promise.all([...pre].map(async k => {
    let f; try { f = await load(`data/docs/${k}.json`); } catch { return; }
    for (const r of f.d) {
      const locs = r[6].map(i => f.l[i]).filter(l => near[l[4]] != null).map(l => ({fac: l[0], addr: `${l[1]}, ${l[2]}, ${l[3]} ${l[4]}`, city: l[2], mi: near[l[4]]}));
      if (!locs.length) continue;
      const e = out.get(r[0]); if (e) e.locs.push(...locs); else out.set(r[0], {id: String(r[0]), last: r[1], first: r[2], mid: r[3], g: r[4], spec: title(f.s[r[5]]), locs, nets: f.n ? f.n[r[7]] || [] : null});
    }
  }));
  for (const d of out.values()) d.locs.sort((a, b) => a.mi - b.mi);
  return [...out.values()];
}
const norm = s => (s || '').normalize('NFD').toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();
function splitName(s) { // "Dr. Jane Q. Smith, MD" or "Smith, Jane"
  let t = s.replace(/\b(dr|doctor|prof|mr|mrs|ms)\b\.?/gi, ' ').replace(/,?\s*\b(m\.?d|d\.?o|ph\.?d|n\.?p|p\.?a(-c)?|facc|facs|faafp|facp|dpm|od|dds|fnp(-c|-bc)?|aprn|rn|jr|sr|ii|iii)\b\.?/gi, ' ').trim();
  if (t.includes(',') && t.split(',')[1].trim()) { const [l, f] = t.split(','); return [f.trim().split(/\s+/)[0], l.trim()]; }
  const w = t.replace(/,/g, ' ').split(/\s+/).filter(Boolean); return !w.length ? null : w.length < 2 ? ['', w[0]] : [w[0], w[w.length - 1]];
}
async function runDocs() {
  const q = DS; q.err = '';
  if (!zipOk(q.zip)) q.err = 'Enter a valid ZIP code to search near.';
  else if (/^name/.test(q.t) && norm(q.last).length < 2 && norm(q.first).length < 2) q.err = 'Type at least 2 letters of the first or last name.';
  else if (q.t === 'nameaddr' && !q.addr && !q.city) q.err = 'Add a street or a city, or search by name only.';
  else if (q.t === 'fac' && norm(q.fac).length < 2) q.err = 'Type at least 2 letters of the facility name.';
  else if (q.t === 'spec' && !q.spec) q.err = 'Choose a specialty.';
  else if (q.t === 'addr' && !q.addr && !q.city) q.err = 'Type a street or city.';
  else if (q.t === 'npi' && !/^\d{10}$/.test(q.npi.trim())) q.err = 'An NPI has 10 digits.';
  if (q.err) return drawModal();
  q.busy = true; drawModal();
  const all = await nearDocs(), f = norm(q.first), l = norm(q.last), a = norm(q.addr), c = norm(q.city), g = norm(q.fac);
  q.res = all.filter(d => {
    if (/^name/.test(q.t) && !(norm(d.last).startsWith(l) && norm(d.first).startsWith(f))) return false;
    if (/addr/.test(q.t) && !d.locs.some(x => norm(x.addr).includes(a) && norm(x.city).includes(c))) return false;
    if (q.t === 'fac' && !d.locs.some(x => norm(x.fac).includes(g))) return false;
    if (q.t === 'spec' && d.spec !== title(q.spec)) return false;
    if (q.t === 'npi' && d.id !== q.npi.trim()) return false;
    return true;
  });
  q.busy = false; q.fs = q.fg = q.fc = ''; q.n = 20; drawModal();
}
const tally = (list, key) => { const m = {}; for (const d of list) for (const v of [].concat(key(d))) m[v] = (m[v] || 0) + 1; return Object.entries(m).sort((a, b) => b[1] - a[1]); };
function docModal() {
  const q = DS, r = q.res; let left;
  const bind = (k, l, x = {}) => `<div class="fld"><label for="ds-${k}">${l}</label><input id="ds-${k}" data-ds="${k}" autocomplete="off" value="${h(q[k])}" ${x.m ? `inputmode="${x.m}"` : ''}></div>`;
  if (q.manual) left = `<h3>Add a provider by hand</h3><p class="mut small">Use this when the doctor is real and confirmed online but doesn't come up in the search.</p><div class="grid">${bind('first','First name')}${bind('last','Last name')}${bind('spec','Specialty')}${bind('addr','Office address')}</div>${q.err ? `<p class="err">${q.err}</p>` : ''}<div class="row" style="margin-top:14px"><button class="btn" data-act="manualsave">Save provider</button><button class="btn txt" data-act="manual">Back to search</button></div>`;
  else if (!r) left = `<div class="fld"><label for="ds-t">Search by</label><select id="ds-t" data-ds="t">${DTYPES.map(x => `<option value="${x[0]}" ${x[0] === q.t ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></div>
    ${/^name/.test(q.t) ? `<p class="mut small" style="margin-top:10px">Paste the full name into either box and it will split into first and last.</p><div class="grid">${bind('first','First name')}${bind('last','Last name')}</div>` : ''}
    ${/addr/.test(q.t) ? `<div class="grid">${bind('addr','Street')}${bind('city','City')}</div>` : ''}${q.t === 'fac' ? bind('fac','Hospital, facility or group name') : ''}
    ${q.t === 'spec' ? `<label for="ds-spec">Specialty</label><select id="ds-spec" data-ds="spec"><option value="">Choose</option>${(D.specs || []).map(s => `<option value="${h(s)}" ${s === q.spec ? 'selected' : ''}>${h(title(s))}</option>`).join('')}</select>` : ''}${q.t === 'npi' ? bind('npi','NPI',{m:'numeric'}) : ''}
    ${q.edit ? `<div class="grid">${bind('zip','Search near ZIP',{m:'numeric'})}<div class="fld"><label for="ds-rad">Miles</label><select id="ds-rad" data-ds="rad">${[5,10,15,25,50,100].map(x => `<option ${x === +q.rad ? 'selected' : ''}>${x}</option>`).join('')}</select></div></div>` : `<p style="margin:14px 0">Searching within ${q.rad} miles of ZIP ${h(q.zip)} <button class="btn txt sm" data-act="dsedit">Edit</button></p>`}
    ${q.err ? `<p class="err">${h(q.err)}</p>` : ''}<div class="row" style="margin-top:12px"><button class="btn" data-act="dsrun" ${q.busy ? 'disabled' : ''}>${q.busy ? 'Searching…' : 'Search'}</button><button class="btn txt" data-act="manual">Add by hand</button></div>`;
  else {
    const specs = tally(r, d => d.spec), cities = tally(r, d => [...new Set(d.locs.map(l => title(l.city)))]);
    let list = r.filter(d => (!q.fs || d.spec === q.fs) && (!q.fg || d.g === q.fg) && (!q.fc || d.locs.some(l => title(l.city) === q.fc)));
    list.sort(q.sort === 'near' ? (a, b) => a.locs[0].mi - b.locs[0].mi || a.last.localeCompare(b.last) : (a, b) => (q.sort === 'az' ? 1 : -1) * (a.last + a.first).localeCompare(b.last + b.first));
    left = `<div class="row sb"><b>${list.length.toLocaleString()} ${list.length === 1 ? 'provider' : 'providers'}</b><button class="btn txt sm" data-act="dsnew">New search</button></div>
    <div class="grid"><div><label for="ds-sort">Sort</label><select id="ds-sort" data-ds="sort">${[['near','Nearest'],['az','Name A to Z'],['za','Name Z to A']].map(x => `<option value="${x[0]}" ${x[0] === q.sort ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></div>
    <div><label for="ds-fs">Specialty</label><select id="ds-fs" data-ds="fs"><option value="">All</option>${specs.map(x => `<option value="${h(x[0])}" ${x[0] === q.fs ? 'selected' : ''}>${h(x[0])} (${x[1]})</option>`).join('')}</select></div>
    <div><label for="ds-fg">Gender</label><select id="ds-fg" data-ds="fg">${[['','All'],['F','Female'],['M','Male']].map(x => `<option value="${x[0]}" ${x[0] === q.fg ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></div>
    <div><label for="ds-fc">City</label><select id="ds-fc" data-ds="fc"><option value="">All</option>${cities.map(x => `<option value="${h(x[0])}" ${x[0] === q.fc ? 'selected' : ''}>${h(x[0])} (${x[1]})</option>`).join('')}</select></div></div><div style="margin-top:14px">
    ${list.slice(0, q.n).map(d => { const has = S.docs.some(x => x.id === d.id), ex = q.exp[d.id]; return `<div class="prov"><div class="row sb"><div style="flex:1"><b>${h(d.last)}, ${h(d.first)} ${h(d.mid)}</b><br>${h(d.spec)}<br><span class="mut small">${d.locs[0].fac ? h(d.locs[0].fac) + '<br>' : ''}${h(d.locs[0].addr)}, ${d.locs[0].mi.toFixed(1)} mi</span></div><button class="btn sm ${has ? 'sec' : ''}" data-act="savedoc" data-v="${h(d.id)}" ${has ? 'disabled' : ''}>${has ? 'Saved' : 'Save provider'}</button></div>
      ${d.locs.length > 1 ? `<button class="btn txt sm" data-act="dsexp" data-v="${h(d.id)}">${ex ? 'Hide locations' : `+ ${d.locs.length - 1} more ${d.locs.length === 2 ? 'location' : 'locations'}`}</button>${ex ? d.locs.map((l, i) => `<label class="ck small"><input type="checkbox" data-act="dspick" data-v="${h(d.id)}|${i}" ${q.pick[d.id + '|' + i] === false ? '' : 'checked'}><span>${h(l.addr)}, ${l.mi.toFixed(1)} mi</span></label>`).join('') : ''}` : ''}</div>`; }).join('')}
    ${list.length > q.n ? `<button class="btn sec" data-act="dsmore">Show more</button>` : ''}${list.length ? '' : `<p>No one matched. Check the spelling, try the last name only, or search a wider area.</p><button class="btn sec" data-act="manual">Add by hand</button>`}</div>`;
  }
  return `<section class="dlg" role="dialog" aria-label="Search providers"><header><h2>Search providers</h2><button class="x" data-act="closemodal" aria-label="Close">×</button></header><div class="b two"><div>${left}</div><div><h3 style="margin-top:0">Saved providers</h3>${S.docs.map(provCard).join('') || '<p class="mut">None saved yet.</p>'}</div></div><footer><button class="btn" data-act="closemodal">Done</button></footer></section>`;
}

// ---- medications
const onMail = () => S.pharmUse === 'M', anyMail = () => onMail() || Object.values(S.ph).some(x => x.id === 'MAIL'); // mail order for every plan, or for at least one
function medPanel() {
  const m = MD; let ed = '';
  if (m) {
    const d = m.d;
    ed = `<div class="card" style="background:var(--s2)">${!d ? `<div class="ta"><label for="drugq">Medication name</label><input id="drugq" autocomplete="off" placeholder="Start typing, or paste the name" value="${h(m.q)}"><div id="druglist"></div></div>` : `<div class="row sb"><b>${h(d[0])}</b><button class="btn txt sm" data-act="medchange">Change</button></div>${d[2] ? `<p class="mut small">Brand name for ${h(d[2])}</p>` : ''}
    <label for="md-dose">Dosage</label><select id="md-dose" data-md="dose">${doses(d).map(x => `<option ${x[0] === m.dose ? 'selected' : ''}>${h(x[0])}</option>`).join('')}</select>
    <div class="grid"><div><label for="md-qty">Quantity per refill${unitOf(m.dose)}</label><input id="md-qty" data-md="qty" inputmode="numeric" value="${h(m.qty)}"></div><div>${anyMail() ? '<span class="lab">Supply</span><p style="padding-top:9px">90 days, mail order</p></div></div>' : `<label for="md-freq">Refill</label><select id="md-freq" data-md="freq">${[1,2,3,6,12].map(x => `<option value="${x}" ${x === +m.freq ? 'selected' : ''}>Every ${x === 1 ? 'month' : x + ' months'}</option>`).join('')}</select></div></div>`}
    <h3>Is it taken for any of these conditions? *</h3>${CONDS.map(c => `<label class="ck"><input type="checkbox" data-act="cond" data-v="${c}" ${m.conds.includes(c) ? 'checked' : ''}><span>${c}</span></label>`).join('')}${m.err ? `<p class="err">${h(m.err)}</p>` : ''}
    <div class="row" style="margin-top:12px"><button class="btn" data-act="medsave">Save medication</button></div>`}<button class="btn txt" data-act="medcancel">Cancel</button></div>`;
  }
  const c = chronic();
  return `${c.length ? `<div class="note">This client may qualify for a chronic condition plan (C-SNP): ${c.join(', ')}.</div>` : ''}
  <div class="fld" style="margin-bottom:12px"><span class="lab" style="margin-top:0">How will the client fill prescriptions?</span><div class="seg" role="group">${[['Y','Retail pharmacy'],['M','Mail order, 90 days']].map(x => `<button type="button" aria-pressed="${(onMail() ? 'M' : 'Y') === x[0]}" data-act="seg" data-p="pharmUse" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>${onMail() ? '<p class="mut small" style="margin:6px 0 0">Each drug has to be entered as a 90-day supply. Plans then quote their 90-day mail order cost.</p>' : ''}</div>
  ${S.meds.map((x, i) => `<div class="prov"><b>${h(x.name)}</b><br>${h(x.dose)}<br><span class="mut small">${h(x.qty)} every ${x.freq === 1 ? 'month' : x.freq + ' months'}</span>${anyMail() && x.freq < 3 ? '<br><span class="tag y">Needs a 90-day supply</span>' : ''}<div class="row"><button class="btn ${anyMail() && x.freq < 3 ? '' : 'txt'} sm" data-act="mededit" data-v="${i}">${anyMail() && x.freq < 3 ? 'Change to 90 days' : 'Edit'}</button><button class="btn txt sm" data-act="meddel" data-v="${i}">Delete</button></div></div>`).join('')}
  ${ed || `<button class="btn" data-act="medadd">Add medication</button>`}
  ${!onMail() ? `<div class="prov" style="margin-top:8px">${S.pharmacy ? `<b>${h(S.pharmacy.n)}</b><br><span class="mut small">${h(S.pharmacy.a || '')}</span>` : '<span class="mut">None chosen yet</span>'}<div class="row"><button class="btn txt sm" data-act="chph" data-v="">${S.pharmacy ? 'Change pharmacy' : 'Choose a pharmacy'}</button></div></div>` : ''}
  ${ask('lis','Does the client get Extra Help?',[['Y','Yes'],['N','No'],['U',"I don't know"]])}${S.lis === 'Y' ? sel('lisLevel','Copay level',[['0','$0'],['1','$1.65 to $5.00'],['2','$5.00 to $14.40']],{none:false}) : ''}`;
}
function drugMatches(q) {
  const n = norm(q); if (n.length < 2) return [];
  const a = [], b = []; for (const d of D.drugs) { const t = norm(d[0]); if (t.startsWith(n)) a.push(d); else if (t.includes(' ' + n) || norm(d[2]).startsWith(n)) b.push(d); }
  const by = (x, y) => x[1] - y[1] || x[0].length - y[0].length || x[0].localeCompare(y[0]); return a.sort(by).concat(b.sort(by)).slice(0, 40);
}
let hi = -1;
function drawDrugs() {
  const q = MD.q, r = MD.list = drugMatches(q), n = q.trim().length; hi = -1;
  $('#druglist').innerHTML = n < 2 ? '' : r.length ? `<ul>${r.map((d, i) => { const k = d[0].toLowerCase().indexOf(q.trim().toLowerCase()); return `<li><button data-act="drugpick" data-v="${i}">${k < 0 ? h(d[0]) : h(d[0].slice(0, k)) + '<mark>' + h(d[0].slice(k, k + n)) + '</mark>' + h(d[0].slice(k + n))}${d[2] ? ` <span class="small">(${h(d[2])})</span>` : ''}</button></li>`; }).join('')}</ul>` : `<p class="err">No drug matches. Look up the correct spelling online, then paste it here.</p>`;
}
const doses = d => d[3].flatMap(([f, ss]) => ss.map(([s, rx]) => [`${s} ${f}`, rx]));
const unitOf = dose => /tablet|capsule|lozenge/.test(dose || '') ? '' : /patch|system/.test(dose || '') ? ' (patches)' : /inject|pen|syringe|cartridge|solution|suspension|syrup|liquid/.test(dose || '') ? ' (mL)' : /cream|ointment|gel|lotion|powder/.test(dose || '') ? ' (grams)' : ' (units)';
const qtyFor = (rx, dose, months) => { const q = D.price?.[rx]?.[1]; return /tablet|capsule/.test(dose) ? 30 * months : Math.max(1, Math.round((q ?? (/inject|pen|syringe/.test(dose) ? 3 : 30)) * months)); };
function chooseDrug(d) {
  const all = doses(d), at = /^atorvastatin$/i.test(d[0]), x = at && all.find(x => /^20 /.test(x[0])) || all.find(x => D.fm?.rx[x[1]]) || all[0], freq = at || anyMail() ? 3 : 1;
  Object.assign(MD, {d, dose: x[0], freq, qty: qtyFor(x[1], x[0], freq)});
}
