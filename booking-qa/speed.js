/* Speed to lead tab for the SDR dashboard. Loads speed.json (aggregate rows, no lead names or HubSpot IDs),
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
  <div class="speed-filters filters"><label>Shift<select id="speed-shift"><option value="">All shifts</option></select></label></div>
  <div id="speed-totals" class="metrics"></div>
  <div class="speed-grid">
    <div class="performance-table" tabindex="0" role="region" aria-label="Speed to lead by SDR"><table><caption>By SDR who called first</caption>
      <thead><tr><th scope="col">SDR</th><th scope="col">First calls</th><th scope="col">Within target</th><th scope="col">Median</th><th scope="col">Fastest</th><th scope="col">Slowest</th></tr></thead><tbody id="speed-reps"></tbody><tfoot id="speed-team"></tfoot></table></div>
    <div class="performance-table" tabindex="0" role="region" aria-label="Time to first call"><table><caption>Time to first call</caption>
      <thead><tr><th scope="col">Shift minutes</th><th scope="col">Leads</th><th scope="col">Share</th></tr></thead><tbody id="speed-buckets"></tbody></table></div>
  </div>
  <div class="performance-table" tabindex="0" role="region" aria-label="Leads not called yet"><table><caption>Not called by an SDR yet</caption>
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
    const t = data.targetMin, sel = $('speed-shift').value;
    const rows = data.rows.filter((r) => !sel || r[0] === sel);
    const called = rows.filter((r) => r[3] === 1), waiting = rows.filter((r) => r[3] === 0);
    const within = called.filter((r) => r[2] <= t).length, med = median(called.map((r) => r[2]));
    const pct = (n, d) => d ? Math.round(100 * n / d) + '%' : '—';
    $('speed-totals').innerHTML = [
      ['Warm leads', rows.length, 'in the 3-100 Trucks queue'],
      ['Called within ' + t + ' min', `${within} <small>(${pct(within, called.length)})</small>`, 'of leads an SDR called'],
      ['Median time to first call', `<span class="${tone(med, t)}">${fmt(med)}</span>`, 'shift minutes'],
      ['Called by an SDR', `${called.length} <small>(${pct(called.length, rows.length)})</small>`, 'at least one call'],
      ['Not called yet', `<span class="${waiting.length ? 'bad' : ''}">${waiting.length}</span>`, 'no SDR call so far']
    ].map(([label, num, note]) => `<div class="metric"><div class="label">${label}</div><div class="number">${num}</div><small>${note}</small></div>`).join('');

    const repRows = data.reps.map((name, i) => { const m = called.filter((r) => r[1] === i).map((r) => r[2]); return {name, m}; })
      .sort((a, b) => (b.m.filter((x) => x <= t).length / (b.m.length || 1)) - (a.m.filter((x) => x <= t).length / (a.m.length || 1)) || b.m.length - a.m.length);
    const pctTone = (w, n) => !n ? '' : w / n >= .8 ? 'good' : w / n >= .5 ? 'warn' : 'bad';
    const line = (name, m) => { const w = m.filter((x) => x <= t).length, md = median(m);
      return `<tr><th scope="row">${esc(name)}</th><td>${m.length}</td><td>${m.length ? `${w} <span class="pill ${pctTone(w, m.length)}">${pct(w, m.length)}</span>` : '—'}</td><td class="${tone(md, t)}">${fmt(md)}</td><td>${fmt(m.length ? Math.min(...m) : null)}</td><td>${fmt(m.length ? Math.max(...m) : null)}</td></tr>`; };
    $('speed-reps').innerHTML = repRows.map((r) => line(r.name, r.m)).join('');
    $('speed-team').innerHTML = line('Team', called.map((r) => r[2]));

    const buckets = [['Within 5 min', 0, 5, '#1f9d6b'], ['5–10 min', 5, 10, '#4dbb8f'], ['10–30 min', 10, 30, '#e0a100'], ['30–60 min', 30, 60, '#e07b1d'], ['1–2 hours', 60, 120, '#d9483b'], ['Over 2 hours', 120, Infinity, '#a33a1f']];
    const counts = buckets.map(([, lo, hi]) => called.filter((r) => (lo === 0 ? r[2] >= 0 : r[2] > lo) && r[2] <= hi).length);
    const max = Math.max(1, ...counts, waiting.length);
    const bar = (n, color) => `<td class="bar-cell"><div class="hbar"><i style="width:${100 * n / max}%;background:${color}"></i></div></td>`;
    $('speed-buckets').innerHTML = buckets.map(([label, , , color], i) => `<tr><th scope="row">${label}</th><td>${counts[i]}</td>${bar(counts[i], color)}</tr>`).join('')
      + `<tr><th scope="row">Not called yet</th><td>${waiting.length}</td>${bar(waiting.length, '#9aa4b2')}</tr>`;

    const groups = ['SDR', 'SAE', 'JAE', 'Unassigned', 'Other'].map((g) => ({g, m: waiting.filter((r) => r[4] === g).map((r) => r[2])})).filter((x) => x.m.length);
    $('speed-waiting').innerHTML = groups.length ? groups.map(({g, m}) => `<tr><th scope="row">${g === 'Other' ? 'Other (not SDR/AE)' : g}</th><td>${m.length}</td><td class="bad">${fmt(Math.max(...m))}</td></tr>`).join('') : '<tr><th scope="row" colspan="3">Every lead in this view has had an SDR call.</th></tr>';
    $('speed-note').textContent = `Target: first call within ${t} shift minutes. A lead created outside the shift starts its clock when the next shift begins and is listed under that shift. Calls with zero duration are not counted. Waiting times for leads not called yet run to the snapshot time. Leads in the 1-2 Trucks queue route to JAEs and are not included.`;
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
      const at = new Date(data.asOf);
      $('speed-updated').textContent = 'HubSpot snapshot ' + at.toLocaleString('en-US', {timeZone: 'Asia/Manila', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'}) + ' PHT · refreshed hourly';
      draw();
    } catch {
      $('speed-updated').textContent = 'Speed-to-lead data is not published yet. It appears after the next hourly refresh.';
    } finally { loading = false; }
  }
  $('speed-shift').addEventListener('change', draw);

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
