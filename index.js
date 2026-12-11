/* Campus Cruiser – Variante 1: Einstieg über Karten */
(() => {
  'use strict';
  const CC = window.CC, esc = CC.esc, $ = id => document.getElementById(id);
  const ui = { view: 'home', legs: null, startOpen: false };
  const TITLES = { school: 'Schule wählen', asset: 'Asset Tag eingeben', incidents: 'Incidents übernehmen' };
  function say(text, type) { const m = $('msg'); m.textContent = text || ''; m.className = 'msg ' + (type || 'info'); m.hidden = !text; }

  const asset = CCFlows.createAsset({ el: $('assetBox'), ownInput: true, say, onAdded: () => show('home') });
  const inc = CCFlows.createIncidents({ el: $('incBox'), say, helperHref: 'jamf-incidents-helper.html', onDone: () => show('home') });

  function show(v) {
    ui.view = v;
    $('home').hidden = v !== 'home'; $('panel').hidden = v === 'home';
    $('bar').hidden = v !== 'home';
    for (const [k, id] of [['school', 'pSchool'], ['asset', 'pAsset'], ['incidents', 'pInc']]) $(id).hidden = v !== k;
    if (v === 'school') { sui.q = ''; $('schoolQ').value = ''; renderSchools(); }
    if (v !== 'home') { say(''); $('ptitle').textContent = TITLES[v]; if (v === 'asset') { asset.render(); asset.focus(); } if (v === 'incidents') inc.render(); }
    try { window.scrollTo(0, 0); } catch {}
  }
  document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => show(b.dataset.open)));
  $('back').addEventListener('click', () => { say(''); show('home'); });

  const kommunen = [...new Set(CC.schools.map(s => s.kommune))];
  const kommuneKuerzel = { Neuss: 'NE', Jüchen: 'JU', Grevenbroich: 'GV', Kaarst: 'KA', Meerbusch: 'ME' };
  const sui = { k: '', q: '', selected: new Set() };
  try { const l = localStorage.getItem('cc-kommune'); if (l && kommunen.includes(l)) sui.k = l; } catch {}
  function schoolIsClosed(index, now = new Date()) {
    const hours = String(CC.schools[Number(index)]?.hours || '').replace(/\s*\(Angabe 2025\/26\)/g, '');
    if (!hours) return null;
    const dayNumbers = { So: 0, Mo: 1, Di: 2, Mi: 3, Do: 4, Fr: 5, Sa: 6 };
    const today = now.getDay(), currentMinutes = now.getHours() * 60 + now.getMinutes();
    let hasSchedule = false, opensLaterToday = false, hasEndedToday = false;
    for (const segment of hours.split(';')) {
      const ranges = [...segment.matchAll(/(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/g)];
      if (!ranges.length) continue;
      const dayText = segment.slice(0, ranges[0].index);
      const days = new Set();
      for (const match of dayText.matchAll(/(So|Mo|Di|Mi|Do|Fr|Sa)(?:\s*[–-]\s*(So|Mo|Di|Mi|Do|Fr|Sa))?/g)) {
        const from = dayNumbers[match[1]], to = match[2] ? dayNumbers[match[2]] : from;
        if (match[2]) {
          let d = from;
          while (true) { days.add(d); if (d === to) break; d = (d + 1) % 7; }
        } else days.add(from);
      }
      if (!days.size) continue;
      hasSchedule = true;
      if (!days.has(today)) continue;
      if (/1\.\s*Mi im Monat/.test(segment) && (today !== 3 || now.getDate() > 7)) continue;
      for (const range of ranges) {
        const start = Number(range[1]) * 60 + Number(range[2]);
        const end = Number(range[3]) * 60 + Number(range[4]);
        if (currentMinutes < start) opensLaterToday = true;
        if (currentMinutes >= end) hasEndedToday = true;
        if (currentMinutes >= start && currentMinutes < end) return false;
      }
    }
    if (!hasSchedule) return null;
    if (opensLaterToday && !hasEndedToday) return false;
    return true;
  }
  function renderSchools() {
    const all = CC.findSchools(sui.q).filter(s => !sui.k || s.kommune === sui.k).sort((a, b) => a.label.localeCompare(b.label, 'de'));
    $('chips').innerHTML = ['', ...kommunen].map(k => `<button type="button" class="chip" data-k="${esc(k)}" aria-label="${k ? esc(k) : 'Alle Kommunen'}" title="${k ? esc(k) : 'Alle Kommunen'}" aria-pressed="${sui.k === k}">${k ? esc(kommuneKuerzel[k] || k) : 'Alle'}</button>`).join('');
    $('slist').innerHTML = all.length ? all.map(s => {
      const phone = String(s.phone || s.telefon || s.telefonnummer || s.phoneNumber || '').replace(/[^+\d]/g, '');
      const email = String(s.email || s.eMail || '').trim();
      const selected = sui.selected.has(s.index);
      const tel = `<svg class="choice-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.2-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.8 2.1z"/></svg>`;
      const mailIcon = '<svg class="choice-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v14H3zM3 6l9 7 9-7"/></svg>';
      const hours = s.hours || 'bitte telefonisch abfragen';
      const closed = schoolIsClosed(s.index);
      return `<div class="srow ${selected ? 'is-selected' : ''}"><button type="button" class="smain" data-select="${s.index}" aria-pressed="${selected}"><span class="select-mark" aria-hidden="true">${selected ? '✓' : ''}</span><span class="txt">${sui.k ? '' : `<span class="k">${esc(s.kommune)}</span>`}<span class="nm">${esc(s.label)}</span><span class="ad">${esc(s.address)}</span><span class="hours" data-school-hours="${s.index}" title="${closed === true ? 'Die angegebenen Öffnungszeiten sind überschritten.' : ''}"><b>Sekretariat:</b> ${esc(hours)} <svg class="hours-alert" data-hours-alert aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${closed === true ? '' : 'hidden'}><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg></span></span></button><div class="schoice">${email ? `<a class="cc-btn email-btn" href="mailto:${esc(email)}" aria-label="E-Mail an ${esc(s.label)}"><span>${mailIcon}</span>E-Mail</a>` : `<button type="button" class="cc-btn email-btn" disabled title="Für diese Schule ist keine E-Mail-Adresse hinterlegt">${mailIcon}E-Mail</button>`}${phone ? `<a class="cc-btn call-btn" href="tel:${esc(phone)}" aria-label="Anrufen bei ${esc(s.label)}"><span>${tel}</span>Anrufen</a>` : `<button type="button" class="cc-btn call-btn" disabled title="Für diese Schule ist noch keine Telefonnummer hinterlegt">${tel}Anrufen</button>`}</div></div>`;
    }).join('') : '<p class="sempty">Keine Schule gefunden.</p>';
    const n = sui.selected.size;
    $('schoolSelection').hidden = !n;
    $('selectionCount').textContent = `${n} ${n === 1 ? 'Schule' : 'Schulen'} ausgewählt`;
    $('createRoute').textContent = `Route erstellen (${n})`;
  }
  $('chips').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; sui.k = b.dataset.k; try { localStorage.setItem('cc-kommune', sui.k); } catch {} renderSchools(); });
  $('schoolQ').addEventListener('input', () => { sui.q = $('schoolQ').value; renderSchools(); });
  window.setInterval(() => {
    document.querySelectorAll('[data-school-hours]').forEach(el => {
      const closed = schoolIsClosed(el.dataset.schoolHours);
      const alert = el.querySelector('[data-hours-alert]');
      if (alert) alert.hidden = closed !== true;
      el.title = closed === true ? 'Die angegebenen Öffnungszeiten sind überschritten.' : '';
    });
  }, 60000);
  $('slist').addEventListener('click', e => {
    const m = e.target.closest('[data-select]'); if (!m) return;
    const i = Number(m.dataset.select);
    if (sui.selected.has(i)) sui.selected.delete(i); else sui.selected.add(i);
    renderSchools();
  });
  $('createRoute').addEventListener('click', () => {
    const selected = [...sui.selected];
    if (!selected.length) return;
    let added = 0;
    selected.forEach(i => { if (CC.addSchool(i, 'pickup').ok) added++; });
    sui.selected.clear(); renderSchools(); show('home');
    say(`${added} ${added === 1 ? 'Schule' : 'Schulen'} zur Route hinzugefügt.`, 'ok');
  });
  renderSchools();

  const startLabel = () => { const o = CC.START_OPTIONS.find(x => x[0] === CC.state.prefs.start); return CC.state.prefs.start === 'custom' ? (CC.state.prefs.custom || 'Eigene Adresse') : (o ? o[1] : 'Aktueller Standort'); };
  function render() {
    const route = CC.state.route, n = route.length;
    $('cnt').textContent = n ? `${n} Stopp${n === 1 ? '' : 's'}` : '';
    $('routeList').innerHTML = n ? route.map((s, i) => {
      const devices = (s.devices || []).map(d => `<span class="dev">${esc(d.name || 'Gerät')} (${esc(d.assetTag || 'ohne Asset Tag')})${d.incidents && d.incidents.length ? ' · ' + d.incidents.map(x => esc(x.incidentReference || x.incidentId)).join(', ') : ''}</span>`).join('');
      const controls = s.type === 'pickup'
        ? `<button type="button" class="ic rm school-remove" data-act="rm" data-i="${i}" aria-label="Aus Route entfernen">×</button>`
        : `<button type="button" class="ic" data-act="up" data-i="${i}" aria-label="Nach oben">↑</button><button type="button" class="ic" data-act="down" data-i="${i}" aria-label="Nach unten">↓</button><button type="button" class="ic" data-act="done" data-i="${i}" aria-label="Erledigt umschalten">${s.done ? '↶' : '✓'}</button><button type="button" class="ic rm" data-act="rm" data-i="${i}" aria-label="Entfernen">×</button>`;
      const note = s.type === 'pickup' ? `<label class="stop-note"><span>Notiz</span><textarea rows="1" maxlength="400" data-note="${i}" placeholder="Notiz zur Schule">${esc(s.note || '')}</textarea></label>` : '';
      const type = s.type === 'pickup' ? '' : `<span class="tag ${s.type === 'jamf' ? 'g' : ''}">${esc(CC.typeLabel(s.type))}</span>`;
      return `<div class="stop ${s.type === 'pickup' ? 'school-stop ' : ''}${s.done ? 'done' : ''}"><span class="num">${i + 1}</span><div class="txt"><span class="nm">${esc(s.name)}</span><span class="ad">${esc(s.address || 'Keine Adresse hinterlegt')}</span>${devices}${note}</div>${type}<span class="acts ${s.type === 'pickup' ? 'school-acts' : ''}">${controls}</span></div>`;
    }).join('') : '<p class="empty">Noch keine Stopps. Wähle oben einen Weg.</p>';
    $('tools').hidden = !n;
    document.querySelectorAll('.maps button').forEach(b => b.disabled = !n);
    $('startLbl').textContent = startLabel();
    const se = $('startEdit'); se.hidden = !ui.startOpen; $('startBtn').setAttribute('aria-expanded', String(ui.startOpen));
    $('startBtn').textContent = ui.startOpen ? 'Fertig' : 'Ändern';
    if (ui.startOpen) {
      const cur = CC.state.prefs.start, sub = { current: 'Per GPS vom Gerät', custom: 'Straße, PLZ, Ort eingeben' };
      se.innerHTML = CC.START_OPTIONS.map(o => `<button type="button" class="sopt" role="radio" aria-checked="${cur === o[0]}" data-start="${esc(o[0])}"><span class="radio"></span><span><b>${esc(o[1])}</b>${sub[o[0]] ? `<small>${sub[o[0]]}</small>` : ''}</span></button>`).join('')
        + (cur === 'custom' ? `<input class="cc-input" id="startCustom" placeholder="Straße Nr., PLZ Ort" value="${esc(CC.state.prefs.custom)}" style="min-height:50px" autocomplete="street-address">` : '');
    }
    const lg = $('legs'); lg.hidden = !ui.legs;
    if (ui.legs) lg.innerHTML = ui.legs.map((l, i) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">Etappe ${i + 1}/${ui.legs.length}: Stopp ${l.from}–${l.to} ↗</a>`).join('');
  }
  function openMaps(kind) {
    try {
      const legs = CC.mapsLegs(kind);
      if (legs.length === 1) { window.location.assign(legs[0].url); return; }
      ui.legs = legs; render(); say('Die Route passt nicht in einen Karten-Link. Öffne die Etappen nacheinander.', 'info');
    } catch (e) { say(e.message, 'error'); }
  }
  async function act(e) {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act, i = Number(b.dataset.i);
    if (a === 'up') CC.moveStop(i, -1); else if (a === 'down') CC.moveStop(i, 1);
    else if (a === 'done') CC.toggleDone(i); else if (a === 'rm') CC.removeStop(i);
    else if (a === 'sort') { const r = CC.sortRoute(); say(r.message, r.ok ? 'ok' : 'error'); }
    else if (a === 'pdf') { const r = CC.exportPdf(); say(r.message, r.ok ? 'ok' : 'error'); }
    else if (a === 'share') { const r = await CC.shareRoute(); say(r.message, r.ok ? 'ok' : 'error'); }
    else if (a === 'clear') { CC.clearRoute(); say('Route gelöscht.', 'ok'); }
    else if (a === 'apple' || a === 'google') openMaps(a);
  }
  $('home').addEventListener('click', act); $('bar').addEventListener('click', act);
  $('routeList').addEventListener('input', e => {
    const field = e.target.closest('[data-note]'); if (!field) return;
    CC.setStopNote(Number(field.dataset.note), field.value);
  });
  $('startBtn').addEventListener('click', () => { ui.startOpen = !ui.startOpen; render(); });
  $('startEdit').addEventListener('click', e => {
    const b = e.target.closest('[data-start]'); if (!b) return;
    const v = b.dataset.start; CC.setStart(v);
    if (v !== 'custom') { ui.startOpen = false; render(); } else { const f = $('startCustom'); if (f) f.focus(); }
  });
  $('startEdit').addEventListener('change', e => { if (e.target.id === 'startCustom') CC.setStart('custom', e.target.value); });
  CC.on(() => { ui.legs = null; render(); });

  render();
  try { const p = CC.readHandoff(); if (p) { CC.setPending(p); show('incidents'); } }
  catch (e) { say('Incident-Übergabe fehlgeschlagen: ' + (e.message || e), 'error'); }
})();
