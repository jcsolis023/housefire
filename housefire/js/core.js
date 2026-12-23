// Shared state, helpers and data loading.
const PLAN_YEAR = 2027, OOP_CAP = 2400;
const blank = () => ({
  view:'start', startTab:'zip', zip:'', fips:'', mbi:'', dob:'', consent:false, looked:false, enrolledNow:'',
  docs:[], meds:[], pharmUse:'', pharmacy:null, ph:{}, hideOon:false, lis:'', lisLevel:'0', usage:'', prio:[], sep:'',
  type:'mapd', sort:'rec', mode:'list', f:{}, shown:30, open:{}, mo:{}, compare:[],
  detail:null, dtab:'ben', xsel:null, xtab:'x', cur:null, verified:{}, hideSnpAuto:false, code:'',
  en:null, mcd:null, sent:[], notAppt:[], agent:{name:'Practice Agent', npn:'00000000'}
});
let S = blank();
const D = {zips:null, counties:null, plans:{}, docs:{}, drugs:null, cross:null, now:{}, nc:null, meta:{}, fm:null, price:null, pnet:null};
const $ = q => document.querySelector(q);
const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = (n, d) => n == null ? 'Not listed' : '$' + Number(n).toLocaleString('en-US', {minimumFractionDigits: d ?? (n % 1 ? 2 : 0), maximumFractionDigits: 2});
const get = p => p.split('.').reduce((o, k) => o?.[k], S);
const put = (p, v) => { const k = p.split('.'), l = k.pop(); let o = S; for (const x of k) o = o[x] ??= {}; o[l] = v; };
const hash = s => { let x = 2166136261; for (const c of s) x = Math.imul(x ^ c.charCodeAt(0), 16777619); x ^= x >>> 15; x = Math.imul(x, 2246822507); return ((x ^ x >>> 13) >>> 0) / 4294967296; };
const cache = {};
const load = u => cache[u] ??= fetch(u).then(r => { if (!r.ok) throw Error(u + ' ' + r.status); return r.json(); }).catch(e => { delete cache[u]; throw e; });
const save = () => { try { localStorage.setItem('housefire-v2', JSON.stringify(S)); } catch {} };
let toastT; const toast = t => { $('#toast').textContent = t; clearTimeout(toastT); toastT = setTimeout(() => $('#toast').textContent = '', 3200); };

// ---- form pieces
const seg = (path, opts) => `<div class="seg" role="group">${opts.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<button type="button" aria-pressed="${get(path) === v}" data-act="seg" data-p="${path}" data-v="${h(v)}">${h(l)}</button>`; }).join('')}</div>`;
const YN = [['Y','Yes'],['N','No']];
const fid = p => 'f-' + p.replace(/\W/g, '-');
const inp = (path, label, o = {}) => `<div class="fld ${o.err ? 'bad' : ''}"><label class="${o.req ? 'req' : ''}" for="${fid(path)}">${h(label)}</label><input id="${fid(path)}" data-bind="${path}" value="${h(get(path))}" ${o.ph ? `placeholder="${h(o.ph)}"` : ''} ${o.re ? 'data-re' : ''} ${o.mode ? `inputmode="${o.mode}"` : ''} ${o.max ? `maxlength="${o.max}"` : ''} autocomplete="off">${o.err ? `<p class="err">${h(o.err)}</p>` : ''}</div>`;
const sel = (path, label, opts, o = {}) => `<div class="fld ${o.err ? 'bad' : ''}"><label class="${o.req ? 'req' : ''}" for="${fid(path)}">${h(label)}</label><select id="${fid(path)}" data-bind="${path}" data-re>${o.none === false ? '' : `<option value="">${h(o.none || 'Choose')}</option>`}${opts.map(x => { const [v, l] = Array.isArray(x) ? x : [x, x]; return `<option value="${h(v)}" ${String(get(path)) === String(v) ? 'selected' : ''}>${h(l)}</option>`; }).join('')}</select>${o.err ? `<p class="err">${h(o.err)}</p>` : ''}</div>`;
const chk = (path, text, o = {}) => `<label class="ck"><input type="checkbox" id="${fid(path)}" data-bind="${path}" data-re ${get(path) ? 'checked' : ''}><span>${o.html ? text : h(text)}</span></label>${o.err ? `<p class="err">${h(o.err)}</p>` : ''}`;
const ask = (path, label, opts, o = {}) => `<div class="fld"><span class="lab ${o.req ? 'req' : ''}">${h(label)}</span>${seg(path, opts)}${o.err ? `<p class="err">${h(o.err)}</p>` : ''}</div>`;

// ---- safety checks: refuse anything shaped like real client data
const isDate = s => { const m = /^(\d\d)\/(\d\d)\/(\d{4})$/.exec(s || ''); if (!m) return null; const d = new Date(+m[3], m[1] - 1, +m[2]); return d.getMonth() === m[1] - 1 && d.getDate() === +m[2] ? d : null; };
const vMbi = v => !v ? 'Medicare number is required.' : /^DEMO[A-Z0-9]{0,8}$/i.test(v.trim()) ? '' : 'Use a made-up number that starts with DEMO, such as DEMO1234567. Real Medicare numbers are blocked in training.';
const vPhone = v => /^\D*(\d{3}\D*)?555\D*01\d\d\D*$/.test(v || '') ? '' : v ? 'Use a practice number that ends in 555-0100 to 555-0199. Real phone numbers are blocked in training.' : 'Phone number is required.';
const vMail = v => !v || /^[^@\s]+@example\.com$/i.test(v) ? '' : 'Use an address that ends in @example.com. Real email addresses are blocked in training.';
const vDob = v => { const d = isDate(v); return !v ? 'Date of birth is required.' : !d || d > new Date() || d.getFullYear() < 1900 ? 'Enter a past date as mm/dd/yyyy.' : ''; };

// ---- places
const zipRec = z => D.zips?.[z];
const zipOk = z => /^\d{5}$/.test(z) && !!zipRec(z);
const zipCounties = z => (zipRec(z)?.[4] || []).map(f => [f, D.counties[f][0], D.counties[f][1]]);
const miles = (a, b) => { const r = Math.PI / 180, q = Math.sin((b[2]-a[2])*r/2)**2 + Math.cos(a[2]*r)*Math.cos(b[2]*r)*Math.sin((b[3]-a[3])*r/2)**2; return 7918 * Math.asin(Math.sqrt(q)); };
async function pickZip(z) {
  S.zip = z; const c = zipCounties(z); S.fips = c.length === 1 ? c[0][0] : c.some(x => x[0] === S.fips) ? S.fips : '';
  S.shown = 30; S.compare = []; S.detail = null; S.xsel = null;
  if (S.fips) await loadPlans();
}
async function loadPlans() { const st = D.counties[S.fips][1]; D.plans[st] ??= await load(`data/plans/${st}.json`); }
const areaPlans = () => { if (!S.fips) return []; const p = D.plans[D.counties[S.fips][1]]; return p ? (p.counties[S.fips] || []).map(i => p.plans[i]) : []; };
const planBy = k => areaPlans().find(p => p.k === k);

// ---- network status, from the provider directories carriers must publish for Medicare Plan Finder.
// p.dn = the plan's network ids, d.nets = the networks the doctor is listed in.
const DIRS = [
  [/humana/i, 'Humana', 'https://www.humana.com/finder/medical?customerId=1'],
  [/united|uhc|aarp/i, 'UnitedHealthcare', 'https://connect.werally.com/plans/uhc'],
  [/aetna/i, 'Aetna', 'https://health.aetna.com/ahpublic/medicare-direct/'],
  [/wellcare/i, 'Wellcare', 'https://my.wellcare.com/x/findaprovider/medicare/en/default/location'],
  [/healthspring/i, 'HealthSpring', 'https://healthspring-search.phynd.com/select-a-location?radius=20'],
  [/anthem/i, 'Anthem', 'https://mproducer.anthem.com/searchdirectory/provider?locale=en_US'],
  [/zing/i, 'Zing Health', 'https://www.myzinghealth.com/search-provider']];
// The trainer's links come first, then the directory link the plan filed with CMS.
const dirOf = p => DIRS.find(d => d[0].test(p.org + ' ' + p.name)) || (/^https?:\/\//.test(p.dir || '') ? [null, p.org, p.dir] : null);
function netOf(p, d) {
  const v = S.verified[p.k + '|' + d.id]; if (v) return {s: v, src: 'you'};
  if (!p.dn || !d.nets) return {s: 'unk', src: 'none'};
  return {s: d.nets.some(n => p.dn.includes(n)) ? 'in' : 'out', src: 'dir'};
}
const netText = n => ({in: 'In network', out: 'Out of network', unk: 'Check directory'}[n.s]) + (n.src === 'you' ? ' (you checked)' : '');

// ---- pharmacies: which ones each plan accepts, and at which price level, from the CMS pharmacy network file
const MAIL = {id: 'MAIL', n: 'Mail order'};
const pharmFor = p => (p && S.ph[p.k]) || (S.pharmUse === 'M' ? MAIL : S.pharmacy);
function phStatus(p, ph) { // pref, std, no, or '' when nothing is chosen
  if (!ph) return ''; if (p.nx == null || !D.pnet) return 'unk';
  if (ph.id === 'MAIL') return {P: 'pref', S: 'std'}[D.pnet.mail[p.nx]] || 'no';
  const f = parseInt(ph.v[p.nx], 16); return f & 1 ? (f & 2 ? 'pref' : 'std') : 'no';
}
const PHT = {pref: 'Preferred', std: 'Standard', no: 'Not accepted', unk: 'Not listed'};
const phTag = s => s ? `<span class="tag ${{pref: 'g', std: 'b', no: 'r', unk: ''}[s]}">${PHT[s]}</span>` : '';
const nearCache = {};
function nearPharms(zip, rad) {
  return nearCache[zip + '|' + rad] ??= (async () => {
    const o = zipRec(zip), near = {}, pre = new Set(), out = [];
    for (const z in D.zips) { const m = miles(o, D.zips[z]); if (m <= rad) { near[z] = m; pre.add(z.slice(0, 2)); } }
    await Promise.all([...pre].map(async k => { let f; try { f = await load(`data/pharm/${k}.json`); } catch (e) { if (/ 404$/.test(e.message)) return; throw e; } for (const r of f.p) if (near[r[5]] != null) out.push({id: String(r[0]), n: r[1], a: `${r[2]}, ${r[3]}, ${r[4]} ${r[5]}`, v: f.c[r[6]], mi: near[r[5]]}); }));
    return out.sort((a, b) => a.mi - b.mi || a.n.localeCompare(b.n));
  })().catch(e => { delete nearCache[zip + '|' + rad]; throw e; });
}
let hood = {zip: '', list: []}; // pharmacies within 25 miles of the client, for the savings hint
async function loadRx() { // formularies, prices and nearby pharmacies, only once there is a drug to price
  if (!S.meds.length || !S.fips) return;
  await Promise.all([load('data/formulary.json').then(x => { D.fm = x; }), load('data/prices.json').then(x => { D.price = x; }), load('data/pharmnets.json').then(x => { D.pnet = x; })]);
  if (hood.zip !== S.zip) hood = {zip: S.zip, list: await nearPharms(S.zip, 25)};
  if (!S.pharmacy && S.pharmUse !== 'M') { S.pharmacy = hood.list.find(x => /^(cvs|walgreens|walmart|publix|kroger|rite aid|costco|sam'?s|safeway|albertsons|h-?e-?b|meijer|giant|wegmans|food lion|harris teeter|winn.dixie|hy-?vee|shoprite|target|ralphs|vons|fred meyer|navarro)\b/i.test(x.n)) || hood.list.find(x => !/long.?term|specialty|infusion|\bltc\b|genoa|dispensary|clinic|hospital|oncology|rheumat/i.test(x.n)) || hood.list[0] || MAIL; S.phAuto = true; }
}

// ---- drug coverage and cost: plan's own formulary, tiers, copays and deductible; average 2026 price
const ready = () => !!(D.fm && D.price && D.pnet);
function coverage(p, m) { // tier and limits, or null when the plan's formulary doesn't list it
  const r = D.fm?.rx[m.rx]; if (!r || p.fx == null) return null;
  const c = r[1][p.fx]; if (c === '.') return null;
  const x = D.fm.codes[r[0]['ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'.indexOf(c)]];
  return {t: x[0], pa: x[1], st: x[2], ql: x[3], qd: x[4]};
}
const fillPrice = m => { const u = D.price?.[m.rx]?.[0]; return u == null ? null : u * m.qty; };
const isInsulin = m => /insulin/i.test(m.name + ' ' + (m.generic || ''));
const share = (row, k, long) => { const g = row?.c[k]; if (!g) return null; return long && g[1] != null ? {v: g[1], x: 3} : g[0] != null ? {v: g[0], x: 1} : g[1] != null ? {v: g[1], x: 3} : null; };
const to90 = m => m.freq >= 3 ? m : {...m, qty: m.qty * 3 / m.freq, freq: 3};
const isMail = p => pharmFor(p)?.id === 'MAIL';
const need90 = p => isMail(p) ? S.meds.filter(m => m.freq < 3) : []; // mail order is quoted on 90-day fills only
// D-SNP members have Medicaid, so they get Extra Help. Returns the copay level, or null.
const lisOf = p => S.lis === 'Y' ? S.lisLevel : p.snp === 'D' && S.mcd?.level !== 'QDWI' ? '1' : null;
function tierShare(p, c, m, k) { // the plan's own copay or coinsurance for this drug's tier and refill size
  const row = p.rx.tiers.find(t => t.t === c.t), long = m.freq >= 3;
  for (const j of [k, k ^ 1, k ^ 2]) { const s = share(row, j, long); if (s) return {...s, j, swap: (j ^ k) > 1}; }
  return null;
}
const typeIdx = (p, ph) => (ph?.id === 'MAIL' ? 2 : 0) + (phStatus(p, ph) === 'pref' ? 0 : 1);
function drugPlan(p, level) { // level overrides the pharmacy type, to price the alternatives
  if (!p.rx?.tiers?.length || !ready() || p.fx == null) return null;
  const ph = pharmFor(p), mail = level ? level[0] === 'm' : ph?.id === 'MAIL', st = level ? level.slice(1) : phStatus(p, ph) || 'std', k = (mail ? 2 : 0) + (st === 'pref' ? 0 : 1), lis = lisOf(p);
  let ded = lis != null ? 0 : p.rxDed || 0, oop = 0, total = 0; const rows = [], miss = [];
  const L = S.meds.map(x => { const m = mail ? to90(x) : x, c = coverage(p, m); return {m, c: st === 'no' ? null : c, listed: !!c, full: fillPrice(m), s: c && tierShare(p, c, m, k)}; });
  for (const l of L) if (l.full == null) miss.push(l.m.name);
  for (let i = 0; i < 12; i++) {
    let pay = 0, un = 0; const items = [];
    for (const {m, c, full, s} of L) {
      if (i % m.freq) { items.push({m, cost: 0, phase: 'No refill this month'}); continue; }
      if (!c) { un += full || 0; items.push({m, cost: full, phase: 'Not covered, full price'}); continue; }
      const f = full ?? Infinity; let phase = 'Initial', d = 0, y = 0;
      if (oop >= OOP_CAP) phase = 'Catastrophic';
      else {
        if (ded > 0 && !isInsulin(m) && !(p.rx.dedFree || []).includes(c.t) && full != null) { d = Math.min(ded, f); ded -= d; if (d) phase = 'Deductible'; }
        const rest = f - d, v = s?.v;
        y = d + (rest <= 0 ? 0 : v == null ? (full == null ? 0 : rest) : typeof v === 'string' ? (full == null ? 0 : rest * parseFloat(v) / 100) : Math.min(rest, v * Math.max(1, m.freq / s.x)));
        if (isInsulin(m)) y = Math.min(y, 35 * m.freq);
        // Extra Help: the client pays the lower of the plan's cost and the Extra Help copay. On some D-SNPs the state pays that copay too.
        if (lis != null) y = p.bd ? 0 : Math.min(y, lis === '0' ? 0 : lis === '1' ? (m.brand ? 5 : 1.65) : (m.brand ? 14.4 : 5));
        y = Math.min(y, OOP_CAP - oop); oop += y;
      }
      pay += y; items.push({m, cost: y, phase});
    }
    total += pay + un; rows.push({mo: i, items, total: pay + un});
  }
  return {total, rows, L, miss, listed: L.filter(l => l.listed).length, st, mail, lis};
}
const drugCost = p => !S.meds.length ? 0 : need90(p).length ? null : drugPlan(p)?.total ?? null;
// People who qualify for a D-SNP get Extra Help, so those plans show the premium after it.
const premOf = p => p.lp != null && S.mcd?.level !== 'QDWI' ? p.lp : p.prem;
const annual = p => { const d = p.pd ? drugCost(p) : 0; const m = premOf(p); return m == null || d == null ? null : m * 12 + d; };
function saver(p, r) { // cheapest other way to fill the same drugs
  const near = hood.zip === S.zip ? hood.list.filter(x => parseInt(x.v[p.nx], 16) & 2) : [], opt = [];
  if (near.length) opt.push([drugPlan(p, 'rpref').total, [...new Set(near.map(x => x.n.split(/ #| Pharmacy|\d/)[0].trim()))].slice(0, 2)]);
  const ms = D.pnet.mail[p.nx]; if (ms) opt.push([drugPlan(p, ms === 'P' ? 'mpref' : 'mstd').total, ['mail order']]);
  if (!opt.length) return null; const lo = Math.min(...opt.map(o => o[0]));
  return {save: Math.max(0, Math.round(r.total - lo)), who: opt.filter(o => o[0] < lo + 1).flatMap(o => o[1])};
}
const appointed = p => !S.notAppt.includes(p.org);
const isSnp = p => !!p.snp;
