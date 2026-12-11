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
    if (v === 'school') { sui.q = ''; $('schoolQ').value = ''; sui.open = null; renderSchools(); }
    if (v !== 'home') { say(''); $('ptitle').textContent = TITLES[v]; if (v === 'asset') { asset.render(); asset.focus(); } if (v === 'incidents') inc.render(); }
    try { window.scrollTo(0, 0); } catch {}
  }
  document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => show(b.dataset.open)));
  $('back').addEventListener('click', () => { say(''); show('home'); });

  const kommunen = [...new Set(CC.schools.map(s => s.kommune))];
  const kommuneKuerzel = { Neuss: 'NE', Jüchen: 'JU', Grevenbroich: 'GV', Kaarst: 'KA', Meerbusch: 'ME' };
  const sui = { k: '', q: '', open: null, selected: new Set() };
  try { const l = localStorage.getItem('cc-kommune'); if (l && kommunen.includes(l)) sui.k = l; } catch {}
  function renderSchools() {
    const all = CC.findSchools(sui.q).filter(s => !sui.k || s.kommune === sui.k).sort((a, b) => a.label.localeCompare(b.label, 'de'));
    $('chips').innerHTML = ['', ...kommunen].map(k => `<button type="button" class="chip" data-k="${esc(k)}" aria-label="${k ? esc(k) : 'Alle Kommunen'}" title="${k ? esc(k) : 'Alle Kommunen'}" aria-pressed="${sui.k === k}">${k ? esc(kommuneKuerzel[k] || k) : 'Alle'}</button>`).join('');
    $('slist').innerHTML = all.length ? all.map(s => {
      const phone = String(s.phone || s.telefon || s.telefonnummer || s.phoneNumber || '').replace(/[^+\d]/g, '');
      const selected = sui.selected.has(s.index);
      const tel = `<svg class="choice-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.2-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.8 2.1z"/></svg>`;
      return `<div class="srow ${selected ? 'is-selected' : ''}"><button type="button" class="smain" data-i="${s.index}" aria-expanded="${sui.open === s.index}"><span class="txt">${sui.k ? '' : `<span class="k">${esc(s.kommune)}</span>`}<span class="nm">${esc(s.label)}</span><span class="ad">${esc(s.address)}</span></span><span aria-hidden="true">${sui.open === s.index ? '▾' : '›'}</span></button>${sui.open === s.index ? `<div class="schoice"><button type="button" class="cc-btn cc-primary ${selected ? 'is-added' : ''}" data-add="pickup" data-i="${s.index}" aria-pressed="${selected}">${selected ? '<span aria-hidden="true">✓</span>Hinzugefügt' : '<svg class="choice-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Hinzufügen'}</button>${phone ? `<a class="cc-btn call-btn" href="tel:${esc(phone)}" aria-label="Anrufen bei ${esc(s.label)}"><span>${tel}</span>Anrufen</a>` : `<button type="button" class="cc-btn call-btn" disabled title="Für diese Schule ist noch keine Telefonnummer hinterlegt">${tel}Anrufen</button>`}</div>` : ''}</div>`;
    }).join('') : '<p class="sempty">Keine Schule gefunden.</p>';
    const n = sui.selected.size;
    $('schoolSelection').hidden = !n;
    $('selectionCount').textContent = `${n} ${n === 1 ? 'Schule' : 'Schulen'} ausgewählt`;
    $('createRoute').textContent = `Route erstellen (${n})`;
  }
  $('chips').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; sui.k = b.dataset.k; sui.open = null; try { localStorage.setItem('cc-kommune', sui.k); } catch {} renderSchools(); });
  $('schoolQ').addEventListener('input', () => { sui.q = $('schoolQ').value; sui.open = null; renderSchools(); });
  $('slist').addEventListener('click', e => {
    const m = e.target.closest('.smain'); if (m) { const i = Number(m.dataset.i); sui.open = sui.open === i ? null : i; renderSchools(); return; }
    const a = e.target.closest('[data-add]'); if (!a) return;
    const i = Number(a.dataset.i);
    if (sui.selected.has(i)) sui.selected.delete(i); else sui.selected.add(i);
    renderSchools();
  });
  $('createRoute').addEventListener('click', () => {
    const selected = [...sui.selected];
    if (!selected.length) return;
    let added = 0;
    selected.forEach(i => { if (CC.addSchool(i, 'pickup').ok) added++; });
    sui.selected.clear(); sui.open = null; renderSchools(); show('home');
    say(`${added} ${added === 1 ? 'Schule' : 'Schulen'} zur Route hinzugefügt.`, 'ok');
  });
  renderSchools();

  const startLabel = () => { const o = CC.START_OPTIONS.find(x => x[0] === CC.state.prefs.start); return CC.state.prefs.start === 'custom' ? (CC.state.prefs.custom || 'Eigene Adresse') : (o ? o[1] : 'Aktueller Standort'); };
  function render() {
    const route = CC.state.route, n = route.length;
    $('cnt').textContent = n ? `${n} Stopp${n === 1 ? '' : 's'}` : '';
    $('routeList').innerHTML = n ? route.map((s, i) => `<div class="stop ${s.done ? 'done' : ''}"><span class="num">${i + 1}</span><span class="txt"><span class="nm">${esc(s.name)}</span><span class="ad">${esc(s.address || 'Keine Adresse hinterlegt')}</span>${(s.devices || []).map(d => `<span class="dev">${esc(d.name || 'Gerät')} (${esc(d.assetTag || 'ohne Asset Tag')})${d.incidents && d.incidents.length ? ' · ' + d.incidents.map(x => esc(x.incidentReference || x.incidentId)).join(', ') : ''}</span>`).join('')}</span><span class="tag ${s.type === 'jamf' ? 'g' : ''}">${esc(CC.typeLabel(s.type))}</span>
      <span class="acts"><button type="button" class="ic" data-act="up" data-i="${i}" aria-label="Nach oben">↑</button><button type="button" class="ic" data-act="down" data-i="${i}" aria-label="Nach unten">↓</button><button type="button" class="ic" data-act="done" data-i="${i}" aria-label="Erledigt umschalten">${s.done ? '↶' : '✓'}</button><button type="button" class="ic rm" data-act="rm" data-i="${i}" aria-label="Entfernen">×</button></span></div>`).join('') : '<p class="empty">Noch keine Stopps. Wähle oben einen Weg.</p>';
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
    else if (a === 'csv') { const r = CC.exportCsv(); say(r.message, r.ok ? 'ok' : 'error'); }
    else if (a === 'share') { const r = await CC.shareRoute(); say(r.message, r.ok ? 'ok' : 'error'); }
    else if (a === 'clear') { CC.clearRoute(); say('Route geleert.', 'ok'); }
    else if (a === 'apple' || a === 'google') openMaps(a);
  }
  $('home').addEventListener('click', act); $('bar').addEventListener('click', act);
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
