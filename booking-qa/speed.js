/* Speed to lead tab for the SDR dashboard. Loads speed.json (timing rows, call grades and the call review list),
   refreshed hourly. Adds its own tab button and panel so index.html only needs to load this file. */
(() => {
  if (document.getElementById('speed')) return;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const tabs = document.querySelector('.dashboard-tabs');
  const main = document.querySelector('main');
  if (!tabs || !main) return;

  const css = document.createElement('style');
  css.textContent = `
#speed .speed-filters select{max-width:none}
#speed .speed-filters{display:flex;gap:.8rem;align-items:end;flex-wrap:wrap;margin:0 0 1.25rem}
#speed .metrics{margin-bottom:1.25rem}
#speed .metric .number small{font-size:1rem;letter-spacing:0;color:inherit;font-weight:600}
#speed .good{color:#116445}#speed .warn{color:#9a5b12}#speed .bad{color:#a33a1f}
#speed .speed-grid{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:18px;align-items:start}
#speed .speed-grid .performance-table{margin-top:0}
#speed .speed-grid th,#speed .speed-grid td{padding:.62rem .7rem}
#speed td.bar-cell{width:45%;text-align:left}
#speed .hbar{height:12px;border-radius:6px;background:#e4eceb;overflow:hidden}
#speed .hbar i{display:block;height:100%;border-radius:6px}
#speed .pill{display:inline-block;padding:2px 8px;border-radius:999px;font-weight:650;font-size:.8rem}
#speed .speed-filters label{min-width:12rem}
#speed .performance-table td.txt,#speed .performance-table th.txt{text-align:left}
#speed .calls-show{float:right;font-size:.85rem;font-weight:600;color:var(--muted)}
#speed .calls-show select{margin-left:.4rem;border:1px solid #c7d4d7;border-radius:7px;padding:4px 8px;font-size:.85rem;color:var(--navy);background:white}
#speed #speed-calls td{vertical-align:top}
#speed #speed-calls td.txt{white-space:normal;max-width:24rem}
#speed .coach{display:block;margin:.35rem 0 0;padding:0;background:none;font-size:.8rem;color:var(--muted);white-space:normal}
#speed .tagfirst{display:inline-block;margin-left:.35rem;padding:1px 6px;border-radius:4px;background:#e1f1ec;color:#144e48;font-size:.72rem;font-weight:700}
#speed a.hs{font-weight:650;color:var(--teal)}
#speed .pill.muted{background:#eef2f3;color:var(--muted)}
#speed .speed-rank{background:white;border:1px solid var(--border);border-radius:14px;padding:18px 20px;margin:0 0 1.25rem}
#speed .rank-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;margin-bottom:12px}
#speed .rank-grid{display:grid;grid-template-columns:1fr 1fr;gap:22px}
#speed .rank-card h3{margin-bottom:10px}#speed .rank-card h3 small{font-weight:500;color:var(--muted);font-size:.8rem;margin-left:.3rem}
#speed .rk{display:grid;grid-template-columns:30px minmax(110px,11rem) 1fr auto;gap:10px;align-items:center;margin:7px 0;font-size:.9rem}
#speed .rk.sel{background:#eef7f4;border-radius:8px;box-shadow:0 0 0 4px #eef7f4}
#speed .rk .no{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-weight:700;font-size:.8rem;background:#eef2f3;color:var(--muted)}
#speed .rk .no.r1{background:#d68f2e;color:white}#speed .rk .no.r2{background:#9aa4b2;color:white}#speed .rk .no.r3{background:#b5794a;color:white}
#speed .rk .trk{height:20px;border-radius:6px;background:#eef2f3;overflow:hidden;position:relative}
#speed .rk .fill{position:absolute;inset:0 auto 0 0;border-radius:6px;display:flex;align-items:center;justify-content:flex-end;padding-right:6px;color:white;font-weight:700;font-size:.75rem}
#speed .rk .meta{font-size:.78rem;color:var(--muted);white-space:nowrap}
@media(max-width:850px){#speed .rank-grid{grid-template-columns:1fr}}
#speed .book-stats{float:right;font-size:.85rem;font-weight:600;color:var(--muted)}
#speed .book-stats b{color:var(--navy)}
#speed #speed-book td{vertical-align:top}#speed #speed-book td:nth-child(9){min-width:17rem}#speed #speed-book td.txt{white-space:normal;max-width:22rem}
#speed .pill.info{background:#e3eefc;color:#1d4f91}
#speed .pill.good{background:#dcf0e6}#speed .pill.warn{background:#fbefd9}#speed .pill.bad{background:#faeade}
@media(max-width:850px){#speed .speed-grid{grid-template-columns:1fr}}`;
  document.head.append(css);

  const btn = document.createElement('button');
  Object.assign(btn, {id: 'tab-speed', type: 'button', tabIndex: -1, textContent: 'Speed to lead'});
  btn.setAttribute('role', 'tab'); btn.setAttribute('aria-controls', 'speed'); btn.setAttribute('aria-selected', 'false');
  const shiftTab = $('tab-shift');
  tabs.insertBefore(btn, shiftTab || null);

  const panel = document.createElement('section');
  Object.assign(panel, {id: 'speed', tabIndex: 0, hidden: true});
  panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', 'tab-speed');
  panel.innerHTML = `
  <div class="intro"><div><h1>Speed to lead</h1><p class="sub">Warm inbound leads in the 3-100 Trucks queue (any source except FMCSA), from Dec 7. Time from lead creation to the first call by any SDR, counted in shift minutes only (10 p.m.–7 a.m. Philippine time, Mon–Fri). Credit goes to the SDR who called first.</p></div><span class="snapshot" id="speed-updated" role="status">Loading HubSpot snapshot…</span></div>
  <div class="speed-rank" id="speed-rank-box">
    <div class="rank-head"><h2>Call handling rankings</h2><span class="minor" id="speed-rank-note"></span></div>
    <div class="rank-grid">
      <div class="rank-card"><h3>First-call handling <small>avg score /100</small></h3><div id="speed-rank-first"></div></div>
      <div class="rank-card"><h3>Booking QA <small>avg score /100 · passes</small></h3><div id="speed-rank-book"></div></div>
    </div>
  </div>
  <div class="performance-table" tabindex="0" role="region" aria-label="Demo bookings"><table><caption><span id="speed-book-cap">Demo bookings from inbound leads</span><span class="book-stats" id="speed-book-stats"></span></caption>
    <thead><tr><th scope="col" class="txt">Booked (PHT)</th><th scope="col" class="txt">SDR</th><th scope="col" class="txt">Lead / deal</th><th scope="col" class="txt">SAE / owner</th><th scope="col" class="txt">Demo</th><th scope="col" class="txt">Stage</th><th scope="col">First call</th><th scope="col">Booking QA</th><th scope="col" class="txt">Review</th><th scope="col">HubSpot</th></tr></thead>
    <tbody id="speed-book"></tbody></table></div>
  <div class="speed-filters filters"><label>Shift<select id="speed-shift"><option value="">All shifts</option></select></label><label>SDR<select id="speed-rep"><option value="">All SDRs</option></select></label></div>
  <div id="speed-totals" class="metrics"></div>
  <div class="speed-grid">
    <div class="performance-table" tabindex="0" role="region" aria-label="Speed to lead by SDR"><table><caption>By SDR who called first</caption>
      <thead><tr><th scope="col">SDR</th><th scope="col">First calls</th><th scope="col">Within target</th><th scope="col">Median</th><th scope="col">Fastest</th><th scope="col">Slowest</th></tr></thead><tbody id="speed-reps"></tbody><tfoot id="speed-team"></tfoot></table></div>
    <div class="performance-table" tabindex="0" role="region" aria-label="Time to first call"><table><caption>Time to first call</caption>
      <thead><tr><th scope="col">Shift minutes</th><th scope="col">Leads</th><th scope="col">Share</th></tr></thead><tbody id="speed-buckets"></tbody></table></div>
  </div>
  <div class="performance-table" tabindex="0" role="region" aria-label="Call grades"><table><caption id="speed-grades-cap">Call grades</caption>
    <thead id="speed-grades-head"></thead><tbody id="speed-grades"></tbody><tfoot id="speed-grades-foot"></tfoot></table></div>
  <div class="performance-table" tabindex="0" role="region" aria-label="Call review"><table><caption><span id="speed-calls-cap">Call review</span>
    <label class="calls-show">Show <select id="speed-calls-show"><option value="">All calls</option><option value="graded">Graded calls</option><option value="50">50 seconds or longer</option></select></label></caption>
    <thead><tr><th scope="col" class="txt">When (PHT)</th><th scope="col" class="txt">SDR</th><th scope="col" class="txt">Lead</th><th scope="col">Length</th><th scope="col" class="txt">Outcome</th><th scope="col">First call</th><th scope="col">Booking QA</th><th scope="col" class="txt">Review</th><th scope="col">HubSpot</th></tr></thead>
    <tbody id="speed-calls"></tbody></table></div>
  <div class="performance-table" tabindex="0" role="region" aria-label="Leads not called yet" id="speed-waiting-box"><table><caption>Not called by an SDR yet</caption>
    <thead><tr><th scope="col">Current lead owner</th><th scope="col">Leads</th><th scope="col">Longest wait</th></tr></thead><tbody id="speed-waiting"></tbody></table></div>
  <p class="performance-note" id="speed-note"></p>`;
  main.append(panel);

  const fmt = (m) => m == null ? '—' : m < 60 ? (Math.round(m * 10) / 10) + ' min' : Math.floor(m / 60) + ' h ' + String(Math.round(m % 60)).padStart(2, '0') + ' m';
  const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
  const tone = (m, t) => m == null ? '' : m <= t ? 'good' : m <= t * 3 ? 'warn' : 'bad';
  const shiftLabel = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC'});
  let data = null, loading = false;

  function draw() {
    if (!data) return;
    const t = data.targetMin, sel = $('speed-shift').value, repSel = $('speed-rep').value, ri = repSel === '' ? null : Number(repSel);
    const shiftRows = data.rows.filter((r) => !sel || r[0] === sel);
    const rows = ri == null ? shiftRows : shiftRows.filter((r) => r[1] === ri);
    const called = rows.filter((r) => r[3] === 1), waiting = ri == null ? rows.filter((r) => r[3] === 0) : [];
    const within = called.filter((r) => r[2] <= t).length, med = median(called.map((r) => r[2]));
    const pct = (n, d) => d ? Math.round(100 * n / d) + '%' : '—';
    const who = ri == null ? null : data.reps[ri];
    $('speed-totals').innerHTML = (who ? [
      ['First calls', called.length, 'leads ' + esc(who.split(' ')[0]) + ' called first'],
      ['Called within ' + t + ' min', `${within} <small>(${pct(within, called.length)})</small>`, 'of those leads'],
      ['Median time to first call', `<span class="${tone(med, t)}">${fmt(med)}</span>`, 'shift minutes'],
      ['Fastest', fmt(called.length ? Math.min(...called.map((r) => r[2])) : null), 'shift minutes'],
      ['Slowest', `<span class="${tone(called.length ? Math.max(...called.map((r) => r[2])) : null, t)}">${fmt(called.length ? Math.max(...called.map((r) => r[2])) : null)}</span>`, 'shift minutes']
    ] : [
      ['Warm leads', rows.length, 'in the 3-100 Trucks queue'],
      ['Called within ' + t + ' min', `${within} <small>(${pct(within, called.length)})</small>`, 'of leads an SDR called'],
      ['Median time to first call', `<span class="${tone(med, t)}">${fmt(med)}</span>`, 'shift minutes'],
      ['Called by an SDR', `${called.length} <small>(${pct(called.length, rows.length)})</small>`, 'at least one call'],
      ['Not called yet', `<span class="${waiting.length ? 'bad' : ''}">${waiting.length}</span>`, 'no SDR call so far']
    ]).map(([label, num, note]) => `<div class="metric"><div class="label">${label}</div><div class="number">${num}</div><small>${note}</small></div>`).join('');

    const repRows = data.reps.map((name, i) => ({name, i})).filter((x) => ri == null || x.i === ri).map(({name, i}) => { const m = called.filter((r) => r[1] === i).map((r) => r[2]); return {name, m}; })
      .sort((a, b) => (b.m.filter((x) => x <= t).length / (b.m.length || 1)) - (a.m.filter((x) => x <= t).length / (a.m.length || 1)) || b.m.length - a.m.length);
    const pctTone = (w, n) => !n ? '' : w / n >= .8 ? 'good' : w / n >= .5 ? 'warn' : 'bad';
    const line = (name, m) => { const w = m.filter((x) => x <= t).length, md = median(m);
      return `<tr><th scope="row">${esc(name)}</th><td>${m.length}</td><td>${m.length ? `${w} <span class="pill ${pctTone(w, m.length)}">${pct(w, m.length)}</span>` : '—'}</td><td class="${tone(md, t)}">${fmt(md)}</td><td>${fmt(m.length ? Math.min(...m) : null)}</td><td>${fmt(m.length ? Math.max(...m) : null)}</td></tr>`; };
    $('speed-reps').innerHTML = repRows.map((r) => line(r.name, r.m)).join('');
    $('speed-team').innerHTML = ri == null ? line('Team', called.map((r) => r[2])) : '';

    const buckets = [['Within 5 min', 0, 5, '#1f9d6b'], ['5–10 min', 5, 10, '#4dbb8f'], ['10–30 min', 10, 30, '#e0a100'], ['30–60 min', 30, 60, '#e07b1d'], ['1–2 hours', 60, 120, '#d9483b'], ['Over 2 hours', 120, Infinity, '#a33a1f']];
    const counts = buckets.map(([, lo, hi]) => called.filter((r) => (lo === 0 ? r[2] >= 0 : r[2] > lo) && r[2] <= hi).length);
    const max = Math.max(1, ...counts, waiting.length);
    const bar = (n, color) => `<td class="bar-cell"><div class="hbar"><i style="width:${100 * n / max}%;background:${color}"></i></div></td>`;
    $('speed-buckets').innerHTML = buckets.map(([label, , , color], i) => `<tr><th scope="row">${label}</th><td>${counts[i]}</td>${bar(counts[i], color)}</tr>`).join('')
      + `<tr><th scope="row">Not called yet</th><td>${waiting.length}</td>${bar(waiting.length, '#9aa4b2')}</tr>`;

    drawRankings(sel, ri);
    drawBookings(sel, ri);
    drawGrades(sel, ri);
    drawCalls(sel, ri);
    $('speed-waiting-box').hidden = ri != null;
    const groups = ['SDR', 'SAE', 'JAE', 'Unassigned', 'Other'].map((g) => ({g, m: waiting.filter((r) => r[4] === g).map((r) => r[2])})).filter((x) => x.m.length);
    $('speed-waiting').innerHTML = groups.length ? groups.map(({g, m}) => `<tr><th scope="row">${g === 'Other' ? 'Other (not SDR/AE)' : g}</th><td>${m.length}</td><td class="bad">${fmt(Math.max(...m))}</td></tr>`).join('') : '<tr><th scope="row" colspan="3">Every lead in this view has had an SDR call.</th></tr>';
    $('speed-note').textContent = `Target: first call within ${t} shift minutes. A lead created outside the shift starts its clock when the next shift begins and is listed under that shift. Calls with zero duration are not counted. Waiting times for leads not called yet run to the snapshot time. Leads in the 1-2 Trucks queue route to JAEs and are not included. Grades come from the call handling review (first-call rubric out of 100; booking rubric out of 100, passed when qualification and pain are both 3 or more) and cover scored sales conversations only; voicemails, gatekeepers and calls under 50 seconds are not graded. The call review lists every SDR call with a connection (over 0 seconds) on these warm leads; links open HubSpot and need a HubSpot login. Demo bookings are deals on these warm leads with the SDR as Deal Collaborator; the deal owner is the SAE who runs the demo, and the scores are from the booking SDR's graded call on that lead.`;
  }

  function drawRankings(sel, ri) {
    const MIN = 3;
    const g = (data.grades || []).filter((x) => !sel || x[0] === sel);
    const col = (v) => v >= 70 ? '#1f9d6b' : v >= 50 ? '#e0a100' : '#d9483b';
    const board = (idx, extra) => {
      const rows = data.reps.map((name, i) => { const s = g.filter((x) => x[1] === i && x[idx] != null); const avg = s.length ? Math.round(10 * s.reduce((a, x) => a + x[idx], 0) / s.length) / 10 : null; return {name, i, n: s.length, avg, s}; });
      const ranked = rows.filter((r) => r.n >= MIN).sort((a, b) => b.avg - a.avg);
      ranked.forEach((r, k) => { r.rank = k && ranked[k - 1].avg === r.avg ? ranked[k - 1].rank : k + 1; });
      const rest = rows.filter((r) => r.n < MIN).sort((a, b) => (b.avg ?? -1) - (a.avg ?? -1) || b.n - a.n);
      return [...ranked, ...rest].map((r) => {
        const fill = r.avg == null ? '' : `<div class="fill" style="width:${Math.max(10, r.avg)}%;background:${r.rank ? col(r.avg) : '#b8c0cc'}">${r.avg}</div>`;
        const meta = r.n ? `${r.n} scored${extra ? extra(r) : ''}${r.rank ? '' : ' · unranked'}` : 'no scored calls';
        return `<div class="rk${ri === r.i ? ' sel' : ''}"><span class="no ${r.rank && r.rank <= 3 ? 'r' + r.rank : ''}">${r.rank || '\u2013'}</span><span>${esc(r.name)}</span><div class="trk">${fill}</div><span class="meta">${meta}</span></div>`;
      }).join('');
    };
    $('speed-rank-first').innerHTML = board(4);
    $('speed-rank-book').innerHTML = board(5, (r) => ' · ' + r.s.filter((x) => x[6] === 'Passed').length + ' passed');
    const anyRanked = data.reps.some((n, i) => g.filter((x) => x[1] === i && x[4] != null).length >= MIN || g.filter((x) => x[1] === i && x[5] != null).length >= MIN);
    $('speed-rank-note').textContent = (sel ? shiftLabel(sel) + ' shift · ' : 'All shifts since ' + shiftLabel(data.from) + ' · ') + 'ranked once an SDR has ' + MIN + ' scored calls' + (anyRanked ? '' : ' (no one has reached ' + MIN + ' yet; grey bars are unranked averages)');
  }

  function drawBookings(sel, ri) {
    const shiftOf = (iso) => new Date(new Date(iso).getTime() - 14 * 3600000).toISOString().slice(0, 10);
    const list = (data.booked || []).filter((b) => (!sel || shiftOf(b[0]) === sel) && (ri == null || b[1] === ri));
    const when = (iso) => iso ? new Date(iso).toLocaleString('en-US', {timeZone: 'Asia/Manila', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'}) : '\u2014';
    const sc = (v) => v == null ? '\u2014' : `<span class="pill ${v >= 70 ? 'good' : v >= 50 ? 'warn' : 'bad'}">${Math.round(v * 10) / 10}</span>`;
    const ok = (id) => /^\d+$/.test(id);
    const attended = list.filter((b) => b[9] === 'Attended').length, graded = list.filter((b) => b[13] != null);
    const avg = graded.length ? Math.round(10 * graded.reduce((a, b) => a + b[13], 0) / graded.length) / 10 : null;
    $('speed-book-cap').textContent = 'Demo bookings from inbound leads' + (ri == null ? '' : ' \u00b7 ' + data.reps[ri]);
    $('speed-book-stats').innerHTML = `<b>${list.length}</b> booked \u00b7 <b>${attended}</b> attended${list.length ? ' (' + Math.round(100 * attended / list.length) + '%)' : ''} \u00b7 booking QA avg <b>${avg == null ? '\u2014' : avg}</b> \u00b7 <b>${graded.filter((b) => b[14] === 'Passed').length}</b> of ${graded.length} passed`;
    const demoTone = (v) => v === 'Attended' ? 'good' : v === 'No-show' ? 'bad' : v === 'Scheduled' ? 'info' : 'muted';
    $('speed-book').innerHTML = list.length ? list.map((b) => {
      const [created, r, lead, contact, dealId, dealName, owner, role, demoAt, demoStatus, stage, amount, fc, bk, result, callId, coaching, note] = b;
      const leadCell = (ok(contact) ? `<a class="hs" target="_blank" rel="noopener noreferrer" href="https://app.hubspot.com/contacts/243345570/record/0-1/${contact}">${esc(lead || 'Lead')}</a>` : esc(lead))
        + `<span class="coach">${ok(dealId) ? `<a class="hs" target="_blank" rel="noopener noreferrer" href="https://app.hubspot.com/contacts/243345570/record/0-3/${dealId}">${esc(dealName)}</a>` : esc(dealName)}${amount != null ? ' \u00b7 $' + amount + ' MRR' : ''}</span>`;
      const bkCell = bk == null ? '\u2014' : `${sc(bk)} ${result ? `<span class="pill ${result === 'Passed' ? 'good' : 'bad'}">${esc(result)}</span>` : ''}`;
      const review = coaching ? `<span class="coach"><b>Coaching:</b> ${esc(coaching)}</span>` : note ? `<span class="pill muted">Not graded</span><span class="coach">${esc(note)}</span>` : '\u2014';
      return `<tr><td class="txt">${esc(when(created))}</td><td class="txt">${esc(data.reps[r])}</td><td class="txt">${leadCell}</td>`
        + `<td class="txt">${esc(owner)}<span class="coach">${role === 'SAE' ? 'SAE' : 'Deal owner'}</span></td>`
        + `<td class="txt"><span class="pill ${demoTone(demoStatus)}">${esc(demoStatus)}</span><span class="coach">${esc(when(demoAt))}</span></td>`
        + `<td class="txt">${esc(stage)}</td><td>${sc(fc)}</td><td>${bkCell}</td><td class="txt">${review}</td>`
        + `<td>${ok(callId) ? `<a class="hs" target="_blank" rel="noopener noreferrer" href="https://app.hubspot.com/calls/243345570/review/${callId}">Open call</a>` : ''}</td></tr>`;
    }).join('') : '<tr><td class="txt" colspan="10">No SDR-booked demos in this view yet.</td></tr>';
  }

  function drawGrades(sel, ri) {
    const g = (data.grades || []).filter((x) => (!sel || x[0] === sel) && (ri == null || x[1] === ri));
    const avg = (a) => a.length ? Math.round(10 * a.reduce((x, y) => x + y, 0) / a.length) / 10 : null;
    const sc = (v) => v == null ? '—' : `<span class="pill ${v >= 70 ? 'good' : v >= 50 ? 'warn' : 'bad'}">${Math.round(v * 10) / 10}</span>`;
    const res = (v) => v ? `<span class="pill ${v === 'Passed' ? 'good' : 'bad'}">${esc(v)}</span>` : '—';
    if (ri == null) {
      $('speed-grades-cap').textContent = 'Call grades by SDR';
      $('speed-grades-head').innerHTML = '<tr><th scope="col">SDR</th><th scope="col">Scored calls</th><th scope="col">First-call avg</th><th scope="col">Booking avg</th><th scope="col">Booking QA passed</th></tr>';
      const line = (name, m) => { const f = m.map((x) => x[4]).filter((v) => v != null), b = m.filter((x) => x[5] != null);
        return `<tr><th scope="row">${esc(name)}</th><td>${m.length}</td><td>${sc(avg(f))} <small>${f.length ? '(' + f.length + ')' : ''}</small></td><td>${sc(avg(b.map((x) => x[5])))} <small>${b.length ? '(' + b.length + ')' : ''}</small></td><td>${b.length ? b.filter((x) => x[6] === 'Passed').length + ' of ' + b.length : '—'}</td></tr>`; };
      $('speed-grades').innerHTML = data.reps.map((n, i) => ({n, m: g.filter((x) => x[1] === i)})).sort((a, b) => b.m.length - a.m.length).map(({n, m}) => line(n, m)).join('');
      $('speed-grades-foot').innerHTML = line('Team', g);
    } else {
      $('speed-grades-cap').textContent = 'Graded calls by ' + data.reps[ri];
      $('speed-grades-head').innerHTML = '<tr><th scope="col" class="txt">Shift</th><th scope="col" class="txt">Call type</th><th scope="col">Length</th><th scope="col">First-call score</th><th scope="col">Booking score</th><th scope="col">Booking QA</th></tr>';
      $('speed-grades').innerHTML = g.length ? g.slice().reverse().map((x) => `<tr><td class="txt">${esc(shiftLabel(x[0]))}</td><td class="txt">${esc(x[3])}</td><td>${fmt(x[2])}</td><td>${sc(x[4])}</td><td>${sc(x[5])}</td><td>${res(x[6])}</td></tr>`).join('')
        : '<tr><td class="txt" colspan="6">No scored sales conversations for this SDR in this view yet.</td></tr>';
      const f = g.map((x) => x[4]).filter((v) => v != null), b = g.filter((x) => x[5] != null);
      $('speed-grades-foot').innerHTML = g.length ? `<tr><th scope="row" class="txt" colspan="3">Average</th><td>${sc(avg(f))}</td><td>${sc(avg(b.map((x) => x[5])))}</td><td>${b.length ? b.filter((x) => x[6] === 'Passed').length + ' of ' + b.length + ' passed' : '—'}</td></tr>` : '';
    }
  }

  function drawCalls(sel, ri) {
    const show = $('speed-calls-show').value;
    const shiftOf = (iso) => new Date(new Date(iso).getTime() - 14 * 3600000).toISOString().slice(0, 10);
    const list = (data.calls || []).filter((c) => (!sel || shiftOf(c[0]) === sel) && (ri == null || c[1] === ri)
      && (show !== 'graded' || c[8] === 'Scored') && (show !== '50' || c[6] >= 50));
    $('speed-calls-cap').textContent = 'Call review' + (ri == null ? '' : ' · ' + data.reps[ri]) + ' (' + list.length + ' calls)';
    const when = (iso) => new Date(iso).toLocaleString('en-US', {timeZone: 'Asia/Manila', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'});
    const secs = (v) => v >= 60 ? Math.floor(v / 60) + 'm ' + String(v % 60).padStart(2, '0') + 's' : v + 's';
    const sc = (v) => v == null ? '\u2014' : `<span class="pill ${v >= 70 ? 'good' : v >= 50 ? 'warn' : 'bad'}">${Math.round(v * 10) / 10}</span>`;
    const ok = (id) => /^\d+$/.test(id);
    $('speed-calls').innerHTML = list.length ? list.map((c) => {
      const [t0, r, lead, contact, , pipeline, dur, dispo, status, reason, fc, bk, result, coaching, callId, first] = c;
      const leadCell = ok(contact) ? `<a class="hs" target="_blank" rel="noopener noreferrer" href="https://app.hubspot.com/contacts/243345570/record/0-1/${contact}">${esc(lead || 'Lead')}</a>` : esc(lead);
      const bkCell = bk == null ? '\u2014' : `${sc(bk)} ${result ? `<span class="pill ${result === 'Passed' ? 'good' : 'bad'}">${esc(result)}</span>` : ''}`;
      const review = status === 'Scored' ? (coaching ? `<span class="coach"><b>Coaching:</b> ${esc(coaching)}</span>` : 'Scored')
        : `<span class="pill muted">${esc(status)}</span>${reason && status !== 'Under 50s' ? `<span class="coach">${esc(reason)}</span>` : ''}`;
      return `<tr><td class="txt">${esc(when(t0))}</td><td class="txt">${esc(data.reps[r])}</td><td class="txt">${leadCell}${first ? '<span class="tagfirst">1st call</span>' : ''}<span class="coach">${esc(pipeline)}</span></td>`
        + `<td>${secs(dur)}</td><td class="txt">${esc(dispo === '(none)' ? '\u2014' : dispo)}</td><td>${sc(fc)}</td><td>${bkCell}</td><td class="txt">${review}</td>`
        + `<td>${ok(callId) ? `<a class="hs" target="_blank" rel="noopener noreferrer" href="https://app.hubspot.com/calls/243345570/review/${callId}">Open call</a>` : ''}</td></tr>`;
    }).join('') : '<tr><td class="txt" colspan="9">No calls in this view.</td></tr>';
  }

  async function load() {
    if (loading) return; loading = true;
    try {
      const res = await fetch('speed.json', {cache: 'no-store'});
      if (!res.ok) throw new Error(res.status);
      data = await res.json();
      const sel = $('speed-shift'), keep = sel.value, dates = [...new Set(data.rows.map((r) => r[0]))].sort().reverse();
      sel.innerHTML = '<option value="">All shifts since ' + esc(shiftLabel(data.from)) + '</option>' + dates.map((d) => `<option value="${esc(d)}">${esc(shiftLabel(d))} shift</option>`).join('');
      sel.value = dates.includes(keep) ? keep : '';
      const rs = $('speed-rep'), keepRep = rs.value;
      rs.innerHTML = '<option value="">All SDRs</option>' + data.reps.map((n, i) => `<option value="${i}">${esc(n)}</option>`).join('');
      rs.value = keepRep !== '' && Number(keepRep) < data.reps.length ? keepRep : '';
      const at = new Date(data.asOf);
      $('speed-updated').textContent = 'HubSpot snapshot ' + at.toLocaleString('en-US', {timeZone: 'Asia/Manila', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'}) + ' PHT · refreshed hourly';
      draw();
    } catch {
      $('speed-updated').textContent = 'Speed-to-lead data is not published yet. It appears after the next hourly refresh.';
    } finally { loading = false; }
  }
  $('speed-shift').addEventListener('change', draw);
  $('speed-rep').addEventListener('change', draw);
  $('speed-calls-show').addEventListener('change', draw);

  const others = () => [...tabs.querySelectorAll('[role="tab"]')].filter((b) => b !== btn);
  function sync() {
    const on = location.hash === '#speed';
    if (on) {
      for (const b of others()) { b.setAttribute('aria-selected', 'false'); b.tabIndex = -1; const p = $(b.getAttribute('aria-controls')); if (p) p.hidden = true; }
      load();
    }
    panel.hidden = !on; btn.setAttribute('aria-selected', String(on)); btn.tabIndex = on ? 0 : -1;
  }
  btn.addEventListener('click', () => { if (location.hash !== '#speed') history.pushState(null, '', '#speed'); sync(); });
  for (const b of others()) b.addEventListener('click', () => setTimeout(sync, 0));
  window.addEventListener('hashchange', () => setTimeout(sync, 0));
  window.addEventListener('popstate', () => setTimeout(sync, 0));
  setInterval(() => { if (!panel.hidden && document.visibilityState === 'visible') load(); }, 300000);
  sync();
})();
