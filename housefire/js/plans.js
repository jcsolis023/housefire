// Plan list, X-ray, details, compare.
const BENS = [['partb','Part B giveback'],['dental','Dental'],['vision','Vision'],['hearing','Hearing'],['otc','OTC'],['transport','Transportation'],['fitness','Fitness'],['chiro','Chiropractic'],['flex','Flex or extra-benefit card'],['more','Additional services']];
const PTYPES = [['mapd','Medicare Advantage with drugs'],['ma','Medicare Advantage only'],['snp','Special needs plans']];
const benText = (p, b) => b === 'partb' ? (p.give == null ? 'Not listed' : p.give > 0 ? `${money(p.give)} a month` : 'None') : otc(p.x?.[b]?.t) || (p.x ? 'Not offered' : 'Not listed');
const hasBen = (p, b) => b === 'partb' ? p.give > 0 : b === 'more' ? !!p.ben?.some(r => /^(Meals|In-home support|Bathroom safety)/.test(r[1])) : !!p.x?.[b]?.on;
const statusText = s => ({'Renewal Plan':'Renewed for 2027.','Renewal Plan with SAR':'Renewed for 2027 with a smaller service area.','Renewal Plan with SAE':'Renewed for 2027 with a larger service area.','Consolidated Renewal Plan':'Renewed for 2027, combined with another plan.','New Plan':'New plan for 2027.','Initial Contract':'New contract for 2027.'}[s] || s || '');
const dedText = p => p.medDedT || money(p.medDed);
const typeOf = p => p.snp ? 'snp' : p.pd ? 'mapd' : 'ma';
const typeTag = p => `${p.type}${p.snp ? ` ${p.snp}-SNP` : ''}`;
const inCount = p => S.docs.filter(d => netOf(p, d).s === 'in').length;

function autoSnp() { const c = chronic(); return S.type === 'snp' && c.length && !S.hideSnpAuto && !S.mcd && !Object.keys(S.f).some(k => /^(md|sn):/.test(k) && S.f[k]) ? c : null; }
function listed() {
  const f = S.f, on = k => f[k], any = pre => Object.keys(f).filter(k => k.startsWith(pre) && f[k]).map(k => k.slice(pre.length));
  const au = autoSnp(), brands = any('br:'), pol = any('po:'), kinds = any('sn:'), lev = any('md:');
  let L = areaPlans().filter(p => typeOf(p) === S.type);
  if (au) L = L.filter(p => p.snp === 'C' && au.some(c => CSNP[c].test(p.snpT + ' ' + p.name)));
  L = L.filter(p => (!on('five') || p.star === 5) && BENS.every(([b]) => !on('b:' + b) || hasBen(p, b)) && (!brands.length || brands.includes(p.org)) && (!kinds.length || kinds.includes(p.snp)) && (!lev.length || p.snp !== 'D' && kinds.includes(p.snp) || lev.some(l => p.md?.includes(l))) && (!on('ppref') || phStatus(p, pharmFor(p)) === 'pref')
    && (!pol.length || pol.some(x => x === 'POS' ? /POS/.test(p.type) : x === 'RPPO' ? /Regional/.test(p.type) : p.type === x))
    && (!any('pr:').length || any('pr:').some(r => premOf(p) != null && (r === '0' ? premOf(p) === 0 : r === '1' ? premOf(p) > 0 && premOf(p) < 30 : r === '2' ? premOf(p) >= 30 && premOf(p) <= 60 : premOf(p) > 60)))
    && (!on('noded') || p.medDed === 0) && (!on('docs') || inCount(p) === S.docs.length) && (!on('appt') || appointed(p)));
  const N = v => v == null ? 1e9 : v, by = {
    prem: (a, b) => N(premOf(a)) - N(premOf(b)), total: (a, b) => N(annual(a)) - N(annual(b)), org: (a, b) => a.org.localeCompare(b.org) || a.name.localeCompare(b.name),
    drug: (a, b) => N(drugCost(a)) - N(drugCost(b)), star: (a, b) => (b.star || 0) - (a.star || 0),
    rec: (a, b) => inCount(b) - inCount(a) || N(annual(a)) - N(annual(b)) || (b.star || 0) - (a.star || 0) || N(a.moop) - N(b.moop)};
  return L.sort(by[S.sort] || by.rec);
}
const NETI = {in: '✓', out: '✕', unk: '?'};
const docBox = (p, d) => { const n = netOf(p, d), w = {in: 'In network', out: 'Not in network', unk: 'Check directory'}[n.s];
  return `<div class="dbox ${n.s}"><button class="dmain" data-act="verify" data-v="${h(p.k)}|${h(d.id)}"><span class="dflag">${NETI[n.s]} ${w}</span><b>${h((d.last + (d.first ? ', ' + d.first : '')).toUpperCase())}</b><span class="small">${h(d.spec)}</span><span class="small dsee">${n.src === 'you' ? 'You checked this' : 'See details'}</span></button><button class="x" data-act="rmdoc" data-v="${h(d.id)}" aria-label="Remove ${h(d.last)}">×</button></div>`; };
const oonOk = p => /PPO|PFFS|POS/.test(p.type);
const docRow = p => `${S.docs.length && !S.hideOon && oonOk(p) && S.docs.some(d => netOf(p, d).s === 'out') ? `<div class="tip"><span>This ${h(p.type.split(' ')[0])} plan can cover doctors outside its network, usually at a higher cost to the client.</span><button class="x" data-act="hideoon" aria-label="Dismiss">×</button></div>` : ''}${S.docs.length ? `<div class="dboxes">${S.docs.map(d => docBox(p, d)).join('')}</div>` : ''}<button class="btn txt sm" data-act="docsearch">+ ${S.docs.length ? 'Add another doctor' : 'Find in-network doctors'}</button>`;
const dedNote = p => !p.pd ? 'No drug coverage' : p.rxDed && lisOf(p) != null ? '$0 with Extra Help' : p.rxDed == null ? 'Not listed' : p.rxDed === 0 ? '$0' : `${money(p.rxDed)}${p.rx?.dedFree?.length ? ` (doesn't apply to tier ${p.rx.dedFree.join(', ').replace(/, (\d)$/, ' and $1')} drugs)` : ''}`;
const need90Note = L => `<div class="unk"><b>Mail order needs a 90-day supply.</b> Update ${h(L.map(m => m.name).join(', '))} to get a mail order price.</div><button class="btn sm" data-act="needs" data-v="meds">Update medications</button>`;
function phRow(p) {
  if (!p.pd) return '<span class="mut">This plan has no drug coverage.</span>';
  if (!S.meds.length) return '<button class="btn txt sm" data-act="needs" data-v="meds">Add medications and pharmacy</button>';
  if (!ready()) return '<span class="mut">Loading drug and pharmacy data…</span>';
  const ph = pharmFor(p), st = phStatus(p, ph), r = drugPlan(p), n9 = need90(p), sv = r && !n9.length && st !== 'unk' ? saver(p, r) : null;
  return `<div class="phr"><div class="row" style="gap:8px"><b class="phn">${h(ph?.n || 'No pharmacy chosen')}</b>${phTag(st)}<button class="btn txt sm chph" data-act="chph" data-v="${h(p.k)}">Change Pharmacy</button></div>
  ${!r ? '<span class="mut">Drug costs are not listed for this plan.</span>' : n9.length ? need90Note(n9) : `<div><b class="big">${money(Math.round(r.total))}</b> estimated drug cost a year</div><button class="btn txt sm" style="padding-left:0" data-act="rxdet" data-v="${h(p.k)}">${r.listed} of ${S.meds.length} ${S.meds.length === 1 ? 'drug' : 'drugs'} covered</button>
  ${st === 'no' ? '<div class="out"><b>This plan doesn\'t accept this pharmacy.</b> The client would pay full price here.</div>' : ''}
  ${sv && sv.save > 0 ? `<div class="in"><b>✓ Save ${money(sv.save)} a year with ${h(sv.who.join(', ').replace(/, ([^,]*)$/, ' or $1'))}</b></div>` : sv ? '<div class="in">✓ Already the lowest-cost pharmacy choice</div>' : ''}
  ${r.miss.length ? `<div class="unk small">No price on file for ${h(r.miss.join(', '))}, so the real cost is higher.</div>` : ''}`}</div>`;
}
const BI = {partb:'<path d="M4 7h16v10H4z"/><circle cx="12" cy="12" r="2.5"/>',dental:'<path d="M7 3c-3 0-4 3-3 6 1 2 1 4 1.500 7S7 21 8 21s1.500-6 4-6 3 6 4 6 2-2 2.500-5S19 11 20 9c1-3 0-6-3-6-2 0-3 1.500-5 1.500S9 3 7 3z"/>',vision:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',hearing:'<path d="M7 10a5 5 0 0 1 10 0c0 4-4 4-4 8a3 3 0 0 1-5 2M10 10a2 2 0 0 1 4 0c0 2-2 2-2 4"/>',otc:'<path d="M5 8h14l-1 12H6zM9 8a3 3 0 0 1 6 0"/>',transport:'<path d="M3 16v-4l3-6h12l3 6v4zM3 12h18"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',fitness:'<path d="M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12"/>'};
const benTile = (p, b) => { const on = hasBen(p, b), t = b === 'partb' ? (p.give > 0 ? money(p.give * 12) + ' a year' : 'None') : benText(p, b); return `<div class="bt ${on ? '' : 'off'}"><svg viewBox="0 0 24 24" aria-hidden="true">${BI[b]}</svg><b>${{partb:'Part B giveback',otc:'OTC',transport:'Rides'}[b] || BENS.find(x => x[0] === b)[1]}</b><span>${h(t)}</span></div>`; };
const enrollBtn = p => appointed(p) ? `<button class="btn sm" data-act="enroll" data-v="${h(p.k)}">Enroll</button>` : `<button class="btn sm" disabled>Not appointed to sell</button>`;
// Non-commissionable plans, only where a published 2027 carrier list names the plan in this county.
const ncOf = p => { const e = (D.nc.m[p.k] || []).find(x => x[1] === D.counties[S.fips][1] || Array.isArray(x[1]) && x[1].includes(S.fips)); return e ? D.nc.src[e[0]] : null; };
const NCTAG = ' <span class="tag nc">Non-commissionable</span>';
const NCORG = /^(Humana|Aetna Medicare( [FH]IDE)?|HealthSpring|Blue Cross and Blue Shield of Kansas)$/;
const commText = p => { const s = ncOf(p); return s ? `<b class="unk">Non-commissionable</b> for coverage starting on or after ${h(s[1])}.<br><span class="mut small">Source: ${h(s[0])}</span>` : D.nc.part.includes(p.k) ? 'Partial commission. HealthSpring pays 75% of the standard rate.' : NCORG.test(p.org) ? `Not on ${h(p.org)}'s published 2027 non-commissionable list.` : '<span class="mut">No published 2027 list found for this carrier. Check with the carrier.</span>'; };
const isCur = p => S.cur && S.cur[2] === p.id.slice(0, 9);

const starRow = p => p.star ? `<span class="stars" role="img" aria-label="${p.star} out of 5 stars">${[1,2,3,4,5].map(i => `<i class="${p.star >= i ? 'f' : p.star >= i - .5 ? 'hf' : ''}">★</i>`).join('')}</span> <span class="small mut">${p.star}</span>` : `<span class="mut small">${p.starNote || 'Star rating not listed'}</span>`;
const longId = p => p.id.replace(/-(\d+)$/, (m, x) => p.id.split('-').length > 2 ? '-' + x.padStart(3, '0') : m);
function planCard(p) { // one compact row; opens to the full card
  const a = annual(p), u = dirOf(p), has = S.meds.length && p.pd, op = !!S.open[p.k], pr = premOf(p), nc = has && ready() ? S.meds.filter(m => !coverage(p, m)).length : 0;
  const row = `<div class="pr" data-act="open" data-v="${h(p.k)}"><div class="pn"><button class="pname" id="pn-${h(p.k)}" data-act="open" data-v="${h(p.k)}" aria-expanded="${op}">${h(p.name)} (${h(typeTag(p))})</button>${isCur(p) ? ' <span class="tag g">Current plan</span>' : ''}${appointed(p) ? '' : '<span class="tag o">Not appointed</span>'}${ncOf(p) ? NCTAG : ''}${p.san ? '<span class="tag r">Under CMS sanction</span>' : ''}<div class="pm">${starRow(p)} <span class="mut">${PLAN_YEAR} ${h(longId(p))}</span></div><div class="dchips"><span class="pm mut">${h(p.org)}</span></div></div>
  <div class="pc"><i>Monthly premium</i><b>${money(pr, 2)}</b>${pr !== p.prem ? '<small>with Extra Help</small>' : ''}${p.give > 0 ? `<small class="in">Giveback up to ${money(p.give)}</small>` : ''}</div>
  <div class="pc"><i>Annual cost</i><b>${a == null ? (has && need90(p).length ? 'Needs 90-day' : 'Not listed') : money(Math.round(a))}</b>${has ? '<small>with drugs</small>' : ''}${has && nc ? `<small class="out">${nc} ${nc === 1 ? 'drug' : 'drugs'} not covered</small>` : ''}</div>
  <div class="pc"><i>Copays</i><span>Primary <b>${h(p.pcp || 'not listed')}</b></span><span>Specialist <b>${h(p.spec || 'not listed')}</b></span></div>
  <div class="pc"><i>Max out of pocket</i><span>In-network <b>${money(p.moop)}</b></span>${p.moopC ? `<span>Combined <b>${money(p.moopC)}</b></span>` : ''}</div><span class="chev" aria-hidden="true">${op ? '▴' : '▾'}</span></div>`;
  return `<article class="plan ${op ? 'op' : ''} ${S.compare.includes(p.k) ? 'sel' : ''}">${row}${op ? `<div class="pb"><div class="rows">
   <div class="rw"><span>Deductibles</span><div>Medical ${h(dedText(p))}<br>Drug ${h(dedNote(p))}</div></div>
   ${p.md ? `<div class="rw"><span>Medicaid levels</span><div>${p.md.map(lvName).join(', ')} <span class="mut small">(estimated, confirm with the carrier)</span></div></div>` : ''}
   <div class="rw"><span>Commission</span><div>${commText(p)}</div></div>
   <div class="rw"><span>More benefits</span><div><div class="bts">${Object.keys(BI).map(b => benTile(p, b)).join('')}</div><button class="btn txt sm" style="padding-left:0" data-act="bens" data-v="${h(p.k)}">See all benefits</button></div></div>
   <div class="rw"><span>Pharmacy</span><div>${phRow(p)}</div></div>
   <div class="rw"><span>Doctors</span><div>${docRow(p)}</div></div>
  </div>
  <div class="foot"><label class="ck" style="margin:0"><input type="checkbox" data-act="cmp" data-v="${h(p.k)}" ${S.compare.includes(p.k) ? 'checked' : ''}><span>Compare or email</span></label><div class="r">${u ? `<a class="btn line sm" href="${h(u[2])}" target="_blank" rel="noopener">Provider directory</a>` : ''}<button class="btn go sm" data-act="detail" data-v="${h(p.k)}">Details</button>${enrollBtn(p)}</div></div></div>` : ''}</article>`;
}
const kv = r => r.map(x => `<div><dt>${h(x[0])}</dt><dd>${h(x[1])}</dd></div>`).join('');

// The client's current plan always leads the list, whatever filters or plan type are on.
function curCard() {
  const c = S.cur; if (!c) return ''; const p = curPlan(); if (p) return planCard(p);
  const d = c[5] ? c[6] : null;
  return `<article class="plan curp"><div class="pr" style="cursor:default"><div class="pn"><b>${h(d ? d[0] : c[1])}</b> <span class="tag g">Current plan</span>${D.nc.pdp[c[2]] != null ? NCTAG : ''}<div class="pm">${d && +d[4] ? starRow({star:+d[4]}) + ' ' : ''}<span class="mut">${c[2] ? PLAN_YEAR : 2026} ${h(c[2] || c[0])}</span></div>${d ? `<div class="pm mut">${h(d[1])}</div>` : ''}</div>
  ${d ? `<div class="pc"><i>Monthly premium</i><b>${money(d[2], 2)}</b></div><div class="pc"><i>Annual cost</i><b>${d[2] == null ? 'Not listed' : money(Math.round(d[2] * 12))}</b><small>premium only</small></div><div class="pc wide">Drug coverage only. Drug deductible <b>${money(d[3])}</b>${c[2] !== c[0] ? `<br>${h(curNext())}` : ''}</div>` : `<div class="pc wide" style="grid-column:2/-1">${h(curNext())} The client needs to choose a new plan for 2027.</div>`}</div></article>`;
}
function vQuote() {
  if (!S.fips) return `<div class="card narrow"><h1>Where does the client live?</h1>${zipBox('qz')}${countyPick()}</div>`;
  if (S.detail) return vDetail();
  if (S.mode === 'compare') return vCompare();
  const all = areaPlans(), L = listed(), cp = curPlan(), rest = cp ? L.filter(p => p !== cp) : L, base = all.filter(p => typeOf(p) === S.type), au = autoSnp(), orgs = [...new Set(base.map(p => p.org))].sort(), cn = D.counties[S.fips];
  const ck = (k, l) => `<label class="ck"><input type="checkbox" data-act="flt" data-v="${h(k)}" ${S.f[k] ? 'checked' : ''}><span>${h(l)}</span></label>`;
  const head = `<div class="row sb" style="margin-bottom:10px"><h1 style="margin:0;font-size:25px">Plans for ${h(S.zip)} <span class="mut" style="font-size:18px;font-weight:500">${L.length} ${L.length === 1 ? 'result' : 'results'}, ${h(cn[0])}, ${cn[1]}</span></h1><div class="row" style="gap:8px"><button class="chip" data-act="needs" data-v="basic">ZIP ${h(S.zip)}</button><button class="chip" data-act="needs" data-v="meds">${S.meds.length} ${S.meds.length === 1 ? 'medication' : 'medications'}</button><button class="chip" data-act="needs" data-v="docs">${S.docs.length} ${S.docs.length === 1 ? 'doctor' : 'doctors'}</button></div></div>`;
  const tool = `<div class="row" style="margin-bottom:10px"><div>${seg('mode', [['list','List'],['xray','X-ray']])}</div>
   <div class="row" style="gap:8px;flex-wrap:nowrap"><label for="${fid('sort')}" style="margin:0;white-space:nowrap">Sort by</label>${sel('sort','',[['rec','Recommended'],['prem','Monthly premium'],['total','Estimated total cost'],['org','Company'],...(S.meds.length ? [['drug','Estimated drug cost']] : []),['star','Star rating']],{none:false}).replace(/<label[^>]*><\/label>/, '')}</div></div>
   ${au ? `<div class="note">Showing chronic condition plans that match the medication list: ${au.join(', ')}. <button class="btn txt sm" data-act="unauto">Remove filters</button></div>` : ''}`;
  const cntOf = t => all.filter(p => typeOf(p) === t).length, chain = S.meds.length && ready() ? pharmFor(null) : null;
  const side = `<aside class="filters ${S.fopen ? 'open' : ''}"><button class="btn sec" data-act="fopen">${S.fopen ? 'Hide filters' : 'Plan type and filters'}</button><div>
   <fieldset class="fbox"><legend>Plan type</legend>${PTYPES.map(t => `<label class="ck"><input type="radio" name="ptype" id="pt-${t[0]}" data-act="ptype" data-v="${t[0]}" ${S.type === t[0] ? 'checked' : ''}><span>${t[1]} <span class="mut">(${cntOf(t[0])})</span></span></label>`).join('')}</fieldset>
   <div class="fbox"><h2>Filters</h2>
   ${S.type === 'snp' ? `<h3>Special needs type</h3>${ck('sn:D','D-SNP')}${ck('sn:C','C-SNP')}${base.some(p => p.snp === 'I') ? ck('sn:I','I-SNP') : ''}<h3>Medicaid level</h3>${LEVELS.map(l => ck('md:' + l[0], l[1])).join('')}` : ''}
   <h3>Features</h3>${ck('five','5-star plan')}${BENS.map(b => ck('b:' + b[0], b[1])).join('')}
   ${chain && S.type !== 'ma' ? `<h3>Preferred pharmacy</h3>${ck('ppref', chain.n)}` : ''}
   <h3>Company</h3>${orgs.map(o => ck('br:' + o, o)).join('')}
   <h3>Premium</h3>${ck('pr:0','$0')}${ck('pr:1','Under $30')}${ck('pr:2','$30 to $60')}${ck('pr:3','Over $60')}
   <h3>Policy type</h3>${['HMO','PPO','POS','RPPO','PFFS'].map(x => ck('po:' + x, x)).join('')}
   <h3>Other</h3>${ck('noded','No medical deductible')}${S.docs.length ? ck('docs','All saved doctors in network') : ''}${S.notAppt.length ? ck('appt','Appointed only') : ''}
   <button class="btn txt sm" data-act="clearf">Clear filters</button></div></div></aside>`;
  const mc = S.type === 'snp' ? mcBox() : '', lv = S.type === 'snp' && Object.keys(S.f).some(k => k.startsWith('md:') && S.f[k]) ? '<p class="mut small">CMS doesn\'t publish which Medicaid levels each D-SNP takes. These matches are estimated from the plan\'s name and filing, so confirm with the carrier.</p>' : '';
  if (S.mode === 'xray') return head + `<div class="quote">${side}<div>${tool}${mc}${lv}${S.cur && !cp ? `<div class="plist" style="margin-bottom:12px">${curCard()}</div>` : ''}${vXray(cp ? [cp, ...rest] : L)}</div></div>`;
  return head + `<div class="quote">${side}<div>${tool}${mc}${lv}${rest.length || S.cur ? `<div class="plist"><div class="ph" aria-hidden="true"><span>Plan</span><span>Monthly premium</span><span>Annual cost</span><span>Copays</span><span>Max out of pocket</span><span></span></div>${curCard()}${rest.slice(0, S.shown).map(planCard).join('')}</div>` : ''}${rest.length ? '' : `<div class="card"><h2>${base.length ? 'No plans match these filters' : 'No plans of this type in this county'}</h2><p class="mut">${base.length ? 'Clear some filters to see more.' : 'CMS lists none here for 2027. Try another plan type.'}</p></div>`}${rest.length > S.shown ? `<button class="btn sec" data-act="more">Show more plans (${rest.length - S.shown} left)</button>` : ''}<p class="mut small" style="margin-top:14px">${h(D.meta.note || '')}</p></div></div>${tray()}`;
}
function tray() {
  if (!S.compare.length) return '';
  return `<div class="tray">${[0,1,2].map(i => { const p = planBy(S.compare[i]); return `<div class="slot">${p ? `<span>${h(p.name)}</span><button class="x" data-act="cmp" data-v="${h(p.k)}" aria-label="Remove">×</button>` : '<span class="mut">Add a plan</span>'}</div>`; }).join('')}<button class="btn" data-act="compare" ${S.compare.length > 1 ? '' : 'disabled'}>Compare</button><button class="btn sec" data-act="email">Email</button><button class="btn txt" data-act="cmpclear">Cancel</button></div>`;
}
const SPLIT = ['Costs','Outpatient care','Inpatient care','Extra benefits','Drug coverage'];
const otc = t => typeof t === 'string' ? t.replace(/over[- ]the[- ]counter( items)?/gi, 'OTC') : t;
function rowsOf(p) {
  const r = [['Costs','Monthly premium',money(p.prem)],...(p.lp != null ? [['Costs','Monthly premium with full Extra Help',money(p.lp)]] : []),['Costs','Part B giveback',benText(p,'partb')],['Costs','Medical deductible',dedText(p)],['Costs','Most you pay in network',money(p.moop)],...(p.moopC ? [['Costs','Most you pay, in and out of network',money(p.moopC)]] : [])];
  r.push(...(p.ben || []).map(x => x.map(otc)));
  if (p.pd) { r.push(['Drug coverage','Drug deductible',money(p.rxDed)],['Drug coverage','Yearly out-of-pocket limit',money(OOP_CAP)]);
    const L4 = ['Preferred pharmacy','Standard pharmacy','Preferred mail order','Standard mail order'], one = v => typeof v === 'string' ? v : money(v);
    for (const t of p.rx?.tiers || []) for (const [i, d] of [[0,'30'],[1,'90']]) r.push(['Drug coverage', `Tier ${t.t}, ${t.n}, ${d}-day supply`, L4.map((l, j) => t.c[j][i] == null ? '' : `${l} ${one(t.c[j][i])}`).filter(Boolean).join(', ') || 'Not offered']); }
  else r.push(['Drug coverage','Prescription drugs','This plan has no Part D drug coverage']);
  return r;
}
function benTable(p) { const R = rowsOf(p); return SPLIT.map(s => { const x = R.filter(r => r[0] === s); return x.length ? `<div class="card" id="sec-${s.split(' ')[0]}"><h2>${s}</h2><dl class="kv">${x.map(r => `<div><dt>${h(r[1])}</dt><dd>${h(r[2])}${r[3] ? `<br><span class="mut small">Out of network: ${h(r[3])}</span>` : ''}</dd></div>`).join('')}</dl></div>` : ''; }).join(''); }
const MON = ['January','February','March','April','May','June','July','August','September','October','November','December'];
function drugTab(p) {
  if (!p.pd) return `<div class="card"><h2>No drug coverage</h2><p>This plan doesn't include Part D. The client can't add a separate drug plan to most HMO and PPO plans.</p></div>`;
  if (!S.meds.length) return `<div class="card"><h2>No medications saved</h2><button class="btn" data-act="needs" data-v="meds">Add medications</button></div>`;
  if (!ready()) return '<div class="card"><p>Loading drug data…</p></div>';
  const r = drugPlan(p); if (!r) return `<div class="card"><p>Drug costs aren't listed for this plan, so no estimate is possible.</p></div>`;
  const ph = pharmFor(p), st = phStatus(p, ph), n9 = need90(p), lim = (c, m) => [c.pa && 'Prior authorization', c.st && 'Step therapy', c.ql && (m.freq >= 3 && c.qd < 90 ? `Limit ${+(c.ql * 90 / c.qd).toFixed(1)} every 90 days` : `Limit ${c.ql} every ${c.qd} days`), c.ql && m.qty > c.ql * m.freq * 30 / c.qd + .01 && 'Over the limit, needs an exception'].filter(Boolean).join(', ') || 'None';
  const phone = `<div><dt>Pharmacy</dt><dd>${h(ph?.n || 'None chosen')} ${phTag(st)} <button class="btn txt sm" data-act="chph" data-v="${h(p.k)}">Change Pharmacy</button></dd></div>`;
  if (n9.length) return `<div class="card"><dl class="kv">${phone}</dl></div><div class="card">${need90Note(n9)}</div>`;
  const tc = l => { const s = l.s; if (!s) return 'Not listed'; const days = s.x === 3 ? 90 : 30; return `${typeof s.v === 'string' ? s.v + ' of the price' : money(s.v)} for ${days} days${s.swap ? `<br><span class="mut small">This tier isn't offered ${r.mail ? 'by mail, so retail cost is shown' : 'at retail, so mail cost is shown'}</span>` : l.m.freq >= 3 && s.x === 1 ? '<br><span class="mut small">Only filled 30 days at a time</span>' : ''}`; };
  return `<div class="note">Coverage, tiers, limits and copays come from this plan's 2027 drug list filed with CMS. Drug prices are the average Medicare plan price in fall 2026, so treat dollar amounts as estimates.${r.lis != null ? ' Extra Help is included, so the client pays the lower of the plan\'s cost and the Extra Help copay.' : ''}${p.bd && r.lis != null ? ' On this plan the state pays that copay, so covered drugs are $0.' : ''}</div>
  <div class="card"><dl class="kv">${kv([['Estimated drug cost for the year', money(Math.round(r.total))], ['Premiums for the year', premOf(p) == null ? 'Not listed' : money(premOf(p) * 12)], ['Drug deductible', dedNote(p)]])}${phone}<div><dt>How it's filled</dt><dd>${r.mail ? 'Mail order, 90-day supply' : 'Retail pharmacy'}</dd></div></dl></div>
  <div class="card scroll"><table><tr><th>Drug</th><th>Covered</th><th>Tier</th><th>Plan's cost for this tier</th><th>Limits</th><th>Average full price</th></tr>${r.L.map(l => { const m = l.m, c = coverage(p, m), f = l.full; return `<tr><td>${h(m.name)}<br><span class="mut small">${h(m.dose)}, ${h(m.qty)} per refill</span></td><td class="${c ? 'in' : 'out'}"><b>${c ? 'Yes' : 'No'}</b></td><td>${c ? `${c.t}, ${h(p.rx.tiers.find(t => t.t === c.t)?.n || '')}` : 'Not on the drug list'}</td><td>${c ? tc(l) : ''}</td><td>${c ? h(lim(c, m)) : ''}</td><td>${f == null ? 'Not available' : money(f, 2) + ' a refill'}</td></tr>`; }).join('')}</table></div>
  <h2 style="margin-top:20px">Cost by month</h2>${r.rows.map(x => { const op = S.mo[x.mo] ?? x.mo === 0; return `<section class="mon"><button class="monh" id="mo-${x.mo}" data-act="month" data-v="${x.mo}" aria-expanded="${op}"><b>${MON[x.mo]}</b><span>${money(x.total, 2)}</span><i aria-hidden="true">${op ? '▴' : '▾'}</i></button>${op ? `<table><tr><th>Drug</th><th>Client's cost</th><th>Coverage period</th></tr>${x.items.map(t => `<tr><td>${h(t.m.name)} <span class="mut small">${h(t.m.dose)}</span></td><td>${t.cost == null ? 'No price on file' : money(t.cost, 2)}</td><td>${t.phase}</td></tr>`).join('')}<tr class="tot"><td>Total for ${MON[x.mo]}</td><td>${money(x.total, 2)}</td><td></td></tr></table>` : ''}</section>`; }).join('')}`;
}
function vDetail() {
  const p = planBy(S.detail); if (!p) { S.detail = null; return vQuote(); }
  const dl = dirOf(p);
  return `<button class="btn txt" data-act="back">Back to plans</button><div class="row sb" style="margin:6px 0 14px"><div><span class="tag">${h(typeTag(p))}</span>${ncOf(p) ? NCTAG : ''}<h1 style="margin-top:6px">${h(p.name)}</h1><span class="mut">${h(p.org)}, ${h(longId(p))}, ${PLAN_YEAR}</span> ${starRow(p)}</div>${enrollBtn(p)}</div>
  ${p.was ? `<p class="note">In 2026 this plan was called ${h(p.was)}. ${h(statusText(p.st))}</p>` : p.st ? `<p class="mut">Crosswalk status for 2027: ${h(statusText(p.st))}</p>` : ''}
  ${S.docs.length ? `<div class="dboxes" style="margin-bottom:14px">${S.docs.map(d => docBox(p, d)).join('')}</div>` : ''}
  <div class="tabs"><button class="${S.dtab === 'ben' ? 'on' : ''}" data-act="dtab" data-v="ben">Benefits</button><button class="${S.dtab === 'rx' ? 'on' : ''}" data-act="dtab" data-v="rx">Drug cost</button></div>
  ${S.dtab === 'rx' ? drugTab(p) : `<div class="detail"><div class="anch">${SPLIT.map(s => `<button data-act="jump" data-v="sec-${s.split(' ')[0]}">${s}</button>`).join('')}</div><div>${p.snpT ? `<div class="card"><h2>Who can join</h2><p>${h(p.snpT)}</p></div>` : ''}${benTable(p)}<p class="mut small">Summary of costs filed with CMS. Limits, prior approval and exact amounts are in the carrier's Evidence of Coverage.${dl ? ` <a href="${dl[2]}" target="_blank" rel="noopener">${dl[1]} provider directory</a>` : ''}</p></div></div>`}`;
}
function vCompare() {
  const P3 = S.compare.map(planBy).filter(Boolean), M = P3.map(p => { const m = {}; for (const r of rowsOf(p)) m[r[0] + '|' + r[1]] = r[2]; return m; }), keys = []; 
  for (const s of SPLIT) for (const m of M) for (const k in m) if (k.startsWith(s + '|') && !keys.includes(k)) keys.push(k);
  let last = '';
  return `<button class="btn txt" data-act="back">Back to plans</button><h1>Compare plans</h1><div class="card scroll"><table style="min-width:${220 + 220 * P3.length}px"><tr><th style="width:200px"></th>${P3.map(p => `<th style="color:var(--ink)"><b style="font-size:17px">${h(p.name)}</b><br><span class="mut">${h(p.org)}, ${h(p.id)}</span><br>${starRow(p)}<div style="margin-top:8px">${enrollBtn(p)}</div></th>`).join('')}</tr>
  <tr><th>Annual cost</th>${P3.map(p => `<td>${annual(p) == null ? 'Not listed' : money(Math.round(annual(p)))}</td>`).join('')}</tr>${S.docs.map(d => `<tr><th>${h(d.first)} ${h(d.last)}</th>${P3.map(p => { const n = netOf(p, d); return `<td class="${n.s}">${netText(n)}</td>`; }).join('')}</tr>`).join('')}
  ${keys.map(k => { const [s, l] = k.split('|'), top = s !== last ? `<tr><td colspan="${P3.length + 1}"><h3 style="margin:12px 0 0">${s}</h3></td></tr>` : ''; last = s; return `${top}<tr><th>${h(l)}</th>${M.map(m => `<td>${h(m[k] || 'Not listed')}</td>`).join('')}</tr>`; }).join('')}</table></div>`;
}
function vXray(L) {
  if (!L.length) return `<div class="card"><h2>No plans match</h2></div>`;
  const p = L.find(x => x.k === S.xsel) || L[0], F = [['Prescription drugs', p.pd], ['Hospital and medical', true], ...BENS.map(b => [b[1], b[0] === 'partb' ? (p.give == null ? null : p.give > 0) : p.x ? hasBen(p, b[0]) : null])], d = S.meds.length && p.pd ? drugPlan(p) : null;
  const x = `<div class="card"><h2>Coverage</h2><dl class="kv"><div><dt>Doctors</dt><dd>${S.docs.length ? S.docs.map(d => { const n = netOf(p, d); return `<span class="${n.s}">${h(d.last)}: ${netText(n)}</span>`; }).join('<br>') : 'None saved'}</dd></div><div><dt>Drugs</dt><dd>${!p.pd ? 'No drug coverage' : S.meds.map(m => { const c = coverage(p, m); return `<span class="${c ? 'in' : 'out'}">${h(m.name)}: ${c ? 'covered, tier ' + c.t : 'not covered'}</span>`; }).join('<br>') || 'None saved'}</dd></div><div><dt>Pharmacy</dt><dd>${h(pharmFor(p)?.n || 'None chosen')} ${phTag(phStatus(p, pharmFor(p)))}</dd></div></dl></div>
   <div class="card"><h2>Cost overview</h2><dl class="kv">${kv([['Premiums for the year', premOf(p) == null ? 'Not listed' : money(premOf(p) * 12)], ['Drugs (estimate)', d && need90(p).length ? 'Needs 90-day drugs' : d ? money(Math.round(d.total)) : S.meds.length ? 'Not available' : 'No drugs saved'], ['Total', annual(p) == null ? 'Not listed' : money(Math.round(annual(p)))], ['Most you pay in network', money(p.moop)]])}</dl></div>
   <div class="card"><h2>What's included</h2><div class="grid">${F.map(f => `<div style="padding:6px 0"><span class="${f[1] == null ? 'unk' : f[1] ? 'in' : 'out'}"><b>${f[1] == null ? '?' : f[1] ? '✓' : '✗'}</b></span> ${f[0]}</div>`).join('')}</div></div>`;
  return `<div class="xray"><div class="xl">${L.slice(0, S.shown).map(q => `<button class="${q === p ? 'on' : ''}" data-act="xsel" data-v="${h(q.k)}"><b>${h(q.name)}</b>${isCur(q) ? ' <span class="tag g">Current plan</span>' : ''}${ncOf(q) ? NCTAG : ''}<br><span class="mut small">${money(premOf(q))} a month, ${annual(q) == null ? 'cost not listed' : money(Math.round(annual(q))) + ' a year'}</span><br>${starRow(q)}</button>`).join('')}${L.length > S.shown ? '<button class="btn sec" data-act="more">Show more</button>' : ''}</div>
  <div><div class="row sb"><h2>${h(p.name)}</h2>${enrollBtn(p)}</div><div class="tabs">${[['x','X-ray'],['ben','Benefits'],['rx','Drug cost']].map(t => `<button class="${S.xtab === t[0] ? 'on' : ''}" data-act="xtab" data-v="${t[0]}">${t[1]}</button>`).join('')}</div>${S.xtab === 'x' ? x : S.xtab === 'ben' ? benTable(p) : drugTab(p)}</div></div>`;
}
let VM = null;
function verifyModal() {
  const [k, id] = VM, p = planBy(k), d = S.docs.find(x => x.id === id), n = netOf(p, d), u = dirOf(p);
  const why = n.src === 'you' ? 'You recorded this after checking the directory.' : n.s === 'unk' ? (d.nets ? `${h(p.org)}'s network isn't loaded in this simulator, so we can't tell. Check the carrier's directory, then record what you find.` : 'This doctor was added by hand, so there is nothing to match against. Check the carrier\'s directory, then record what you find.') : n.s === 'in' ? `${h(p.org)} lists this doctor in this plan's 2027 network, as of ${h(D.meta.netDate || '')}.` : `${h(p.org)} doesn't list this doctor in this plan's 2027 network, as of ${h(D.meta.netDate || '')}.`;
  return `<section class="dlg s" role="dialog" aria-label="Check network"><header><h2>Is this doctor in network?</h2><button class="x" data-act="closemodal" aria-label="Close">×</button></header><div class="b"><div class="dbox ${n.s}"><div class="dmain"><span class="dflag">${NETI[n.s]} ${netText(n)}</span><b>${h((d.first + ' ' + d.last).toUpperCase())}</b><span class="small">${h(d.spec)}</span></div></div><p style="margin-top:12px"><b>${h(p.name)}</b> <span class="mut">(${h(longId(p))})</span></p><p>${why}</p>
  <p class="mut small">Networks change daily and can differ by office. Confirm the office location with the carrier before you quote a client.</p>
  ${u ? `<p><a href="${h(u[2])}" target="_blank" rel="noopener">Open the ${h(u[1])} directory</a></p>` : ''}
  <h3>What did the directory say?</h3><div class="row"><button class="btn go" data-act="mark" data-v="in">In network</button><button class="btn sec" data-act="mark" data-v="out">Out of network</button>${n.src === 'you' ? '<button class="btn txt" data-act="mark" data-v="">Undo my answer</button>' : ''}</div></div></section>`;
}

// ---- change pharmacy: every pharmacy near the client that the plan accepts
let PM = null;
function openPharm(k) {
  const p = k ? planBy(k) : null, cur = pharmFor(p);
  PM = {k, where: S.zip, zip: S.zip, rad: 25, q: '', pref: false, pg: 1, sel: cur, all: !k || !Object.keys(S.ph).length, list: null, err: ''};
  pullPharms();
}
function findPlace(s) { // ZIP code, or "Orange, VA"
  s = s.trim(); if (/^\d{5}$/.test(s)) return zipRec(s) ? s : null;
  const m = /^(.+?)[,\s]+([a-z]{2})$/i.exec(s); if (!m) return null;
  const c = norm(m[1]), t = m[2].toUpperCase(); return Object.keys(D.zips).find(z => D.zips[z][1] === t && norm(D.zips[z][0]) === c) || null;
}
function pullPharms() {
  const q = PM, z = findPlace(q.where); q.pg = 1;
  if (!z) { q.err = 'Enter a 5-digit ZIP code, or a city and state like Orange, VA.'; drawModal(); return; }
  q.err = ''; q.zip = z; q.list = null; drawModal();
  Promise.all([nearPharms(z, q.rad), D.pnet || load('data/pharmnets.json').then(x => { D.pnet = x; })]).then(([l]) => { if (PM === q && q.zip === z) { q.list = l; drawModal(); } }).catch(() => { q.err = 'The pharmacy list did not load. Try again.'; q.list = []; drawModal(); });
}
function pharmRows() {
  const q = PM, p = q.k ? planBy(q.k) : null, n = norm(q.q);
  let L = (q.list || []).filter(x => !p || phStatus(p, x) !== 'no'); const total = L.length;
  if (n) L = L.filter(x => norm(x.n).includes(n)); if (q.pref && p) L = L.filter(x => phStatus(p, x) === 'pref');
  const ms = p ? phStatus(p, MAIL) : 'std', mail = ms !== 'no' && (!q.pref || ms === 'pref') && (!n || 'mail order'.includes(n));
  return {p, L: mail ? [MAIL, ...L] : L, total};
}
const PER = 8;
function pharmModal() {
  const q = PM, {p, L, total} = pharmRows(), pages = Math.max(1, Math.ceil(L.length / PER)), pg = q.pg = Math.min(q.pg, pages), noPref = p && D.pnet && p.nx != null && !D.pnet.pref[p.nx];
  const nums = [...new Set([1, pg - 1, pg, pg + 1, pages].filter(x => x > 0 && x <= pages))].sort((a, b) => a - b);
  const one = x => { const st = p ? phStatus(p, x) : ''; return `<label class="phl ${q.sel?.id === x.id ? 'on' : ''}"><input type="radio" name="ph" data-act="phsel" data-v="${x.id}" id="ph-${x.id}" ${q.sel?.id === x.id ? 'checked' : ''}><span><b>${h(x.n)}</b> ${phTag(st)}<br><span class="mut small">${x.id === 'MAIL' ? 'Delivered to the client' : `${h(x.a)} (${x.mi < .05 ? 'in this ZIP code' : `about ${x.mi.toFixed(1)} miles away`})`}</span></span></label>`; };
  return `<section class="dlg m" role="dialog" aria-label="Change pharmacy"><header class="bar"><h2>Change pharmacy</h2><button class="x" data-act="closemodal" aria-label="Close">×</button></header><div class="b">
  <p>${p ? `Pharmacies accepted by <b>${h(p.name)}</b>` : 'All pharmacies near the client. Each plan shows whether it accepts the one you choose.'}</p>
  <div class="phf"><div class="fld"><label for="pm-where">City and state, or ZIP code</label><input id="pm-where" data-pm="where" autocomplete="off" value="${h(q.where)}"></div><div class="fld"><label for="pm-rad">Radius</label><select id="pm-rad" data-pm="rad">${[5,10,15,25,50,100].map(x => `<option value="${x}" ${x === q.rad ? 'selected' : ''}>${x} miles</option>`).join('')}</select></div><div class="fld"><label for="pm-q">Filter by name</label><input id="pm-q" data-pm="q" autocomplete="off" placeholder="Such as Walgreens" value="${h(q.q)}"></div></div>
  ${p ? `<label class="ck"><input type="checkbox" id="pm-pref" data-act="phpref" ${q.pref ? 'checked' : ''}><span>Preferred pharmacies only${noPref ? ' <span class="mut small">(this plan has no preferred retail pharmacies, so the price is the same at each one)</span>' : ''}</span></label>` : ''}
  ${q.err ? `<p class="err">${h(q.err)}</p>` : ''}
  <div id="phlist">${!q.list ? '<p class="mut">Finding pharmacies…</p>' : `<p class="mut small">${L.length.toLocaleString()} ${L.length === 1 ? 'choice' : 'choices'}${L.length < total ? ` of ${total.toLocaleString()}` : ''} within ${q.rad} miles of ${h(D.zips[q.zip][0])} ${q.zip}</p>${L.slice((pg - 1) * PER, pg * PER).map(one).join('') || '<p>No pharmacy matches. Clear the name, turn off preferred only, or widen the radius.</p>'}
  ${pages > 1 ? `<div class="pgs"><button data-act="phpg" data-v="${pg - 1}" ${pg < 2 ? 'disabled' : ''}>Back</button>${nums.map((x, i) => `${i && x - nums[i - 1] > 1 ? '<span>…</span>' : ''}<button class="${x === pg ? 'on' : ''}" data-act="phpg" data-v="${x}" ${x === pg ? 'aria-current="page"' : ''}>${x}</button>`).join('')}<button data-act="phpg" data-v="${pg + 1}" ${pg >= pages ? 'disabled' : ''}>Next</button></div>` : ''}`}</div></div>
  <footer>${p ? `<label class="ck" style="margin:0 auto 0 0"><input type="checkbox" id="pm-all" data-act="phall" ${q.all ? 'checked' : ''}><span>Use for every plan</span></label>` : ''}<button class="btn sec" data-act="closemodal">Cancel</button><button class="btn" data-act="phsave" ${q.sel ? '' : 'disabled'}>Save pharmacy</button></footer></section>`;
}
