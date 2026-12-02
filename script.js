(() => {
  'use strict';

  const KEY = 'convidados-gta-v1';
  const SEED = [
    'João','Lene','Jaime','Maria','Fiusa','Mariana','Bruno','Bia','Jean','Luan',
    'Duda','Dudu','Lucas','Mulher do Lucas','TMZ','Dzk','Geovana','Xero','Maria Helena','Kenji',
    'Pires','Preto','Souza','Mulher do Souza','José carlos','Paula','Dominique','Isabele','Lidiane','Gabriel',
    'Allana','Júnior','Carol','Maria','Andrilene','Stefano','Beatriz','Renan','Eduarda','Bia',
    'Selma','Jeferson','Juliana'
  ];

  const $ = (s, r = document) => r.querySelector(s);
  const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
  const esc = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  const fresh = () => ({
    event: { name: 'Lista de convidados', date: '' },
    guests: SEED.map(name => ({ id: uid(), name, status: 'pending', plus: false, plusName: '' }))
  });

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && Array.isArray(s.guests)) { s.event = s.event || { name: 'Lista de convidados', date: '' }; return s; }
    } catch (e) {}
    return fresh();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  let state = load();
  let filter = 'all';
  let query = '';
  let editingId = null;

  const el = {
    list: $('#list'), search: $('#search'), chips: $('#chips'),
    nYes: $('#nYes'), nNo: $('#nNo'), nWait: $('#nWait'), nPeople: $('#nPeople'),
    bar: $('#bar'), progressText: $('#progressText'),
    eventName: $('#eventName'), eventDate: $('#eventDate'),
    scrim: $('#scrim'), sheetGuest: $('#sheetGuest'), sheetSettings: $('#sheetSettings'),
    guestInput: $('#guestInput'), guestTitle: $('#guestTitle'), guestHint: $('#guestHint'),
    btnSave: $('#btnSave'), btnDelete: $('#btnDelete'),
    inEvent: $('#inEvent'), inDate: $('#inDate'), fileImport: $('#fileImport'), toast: $('#toast')
  };

  /* ---------- helpers ---------- */
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('on');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => el.toast.classList.remove('on'), 2200);
  }

  function subText(g) {
    if (g.status === 'yes') return g.plus ? (g.plusName ? 'Vai com ' + g.plusName : 'Vai com acompanhante') : 'Confirmado';
    if (g.status === 'no') return 'Não vai';
    return 'Aguardando resposta';
  }

  function matches(g) {
    if (filter !== 'all' && g.status !== filter) return false;
    return !query || norm(g.name).includes(query) || norm(g.plusName || '').includes(query);
  }

  function formatDate(d) {
    if (!d) return '';
    const dt = new Date(d + 'T00:00:00');
    return isNaN(dt) ? '' : dt.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  function tween(node, to) {
    const from = +node.dataset.v || 0;
    node.dataset.v = to;
    if (from === to || matchMedia('(prefers-reduced-motion: reduce)').matches) { node.textContent = to; return; }
    const t0 = performance.now(), dur = 450;
    (function step(t) {
      const p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      node.textContent = Math.round(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ---------- render ---------- */
  function renderHeader() {
    el.eventName.textContent = state.event.name || 'Lista de convidados';
    el.eventDate.textContent = formatDate(state.event.date);
    document.title = state.event.name || 'Lista de convidados';
  }

  function renderStats() {
    const g = state.guests;
    const yes = g.filter(x => x.status === 'yes');
    const no = g.filter(x => x.status === 'no').length;
    const wait = g.length - yes.length - no;
    const plus = yes.filter(x => x.plus).length;
    tween(el.nYes, yes.length); tween(el.nNo, no); tween(el.nWait, wait); tween(el.nPeople, yes.length + plus);
    const answered = yes.length + no;
    el.bar.style.width = (g.length ? answered / g.length * 100 : 0) + '%';
    el.progressText.textContent = g.length
      ? `${answered} de ${g.length} já responderam` + (plus ? ` · ${plus} acompanhante${plus > 1 ? 's' : ''}` : '')
      : '';
  }

  function cardHTML(g, i) {
    const initial = esc((g.name.trim()[0] || '?').toUpperCase());
    return `
    <article class="card enter" style="--i:${Math.min(i, 14)}" data-id="${g.id}" data-status="${g.status}" data-plus="${g.plus}">
      <div class="top">
        <div class="avatar">${initial}</div>
        <div class="who"><h3>${esc(g.name)}</h3><p class="sub">${esc(subText(g))}</p></div>
        <button class="more" data-act="edit" aria-label="Editar ${esc(g.name)}">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
        </button>
      </div>
      <div class="seg">
        <button data-act="yes" class="${g.status === 'yes' ? 'on' : ''}" aria-pressed="${g.status === 'yes'}">Vou</button>
        <button data-act="no" class="${g.status === 'no' ? 'on' : ''}" aria-pressed="${g.status === 'no'}">Não vou</button>
      </div>
      <div class="collapse plus"><div>
        <div class="plus-box">
          <label class="switch">
            <input type="checkbox" data-act="plus" ${g.plus ? 'checked' : ''}>
            <span class="track"></span>Leva acompanhante
          </label>
          <div class="collapse pname"><div>
            <input class="plus-name" type="text" maxlength="40" placeholder="Nome do acompanhante" value="${esc(g.plusName || '')}">
          </div></div>
        </div>
      </div></div>
    </article>`;
  }

  function renderList() {
    const items = state.guests.filter(matches);
    if (!items.length) {
      el.list.innerHTML = `<div class="empty"><b>${state.guests.length ? 'Ninguém por aqui' : 'Lista vazia'}</b>${
        state.guests.length ? 'Nenhum convidado nesse filtro.' : 'Toque no + para adicionar os convidados.'}</div>`;
      return;
    }
    el.list.innerHTML = items.map(cardHTML).join('');
  }

  function syncCard(card, g) {
    card.dataset.status = g.status;
    card.dataset.plus = g.plus;
    $('.sub', card).textContent = subText(g);
    const y = $('[data-act=yes]', card), n = $('[data-act=no]', card);
    y.classList.toggle('on', g.status === 'yes'); y.setAttribute('aria-pressed', g.status === 'yes');
    n.classList.toggle('on', g.status === 'no');  n.setAttribute('aria-pressed', g.status === 'no');
    $('[data-act=plus]', card).checked = g.plus;
  }

  function afterChange(card, g) {
    save();
    renderStats();
    if (card && !matches(g)) { // saiu do filtro atual: some suavemente
      card.classList.add('leaving');
      setTimeout(() => { card.remove(); if (!el.list.children.length) renderList(); }, 300);
    }
  }

  /* ---------- eventos da lista ---------- */
  el.list.addEventListener('click', e => {
    const btn = e.target.closest('[data-act]');
    if (!btn || btn.tagName === 'INPUT') return;
    const card = btn.closest('.card'); if (!card) return;
    const g = state.guests.find(x => x.id === card.dataset.id); if (!g) return;
    const act = btn.dataset.act;

    if (act === 'edit') return openGuest(g);
    if (act === 'yes' || act === 'no') {
      g.status = g.status === act ? 'pending' : act;
      if (g.status !== 'yes') { g.plus = false; g.plusName = ''; $('.plus-name', card).value = ''; }
      if (navigator.vibrate) navigator.vibrate(12);
      syncCard(card, g); afterChange(card, g);
    }
  });

  el.list.addEventListener('change', e => {
    if (e.target.dataset.act !== 'plus') return;
    const card = e.target.closest('.card');
    const g = state.guests.find(x => x.id === card.dataset.id);
    g.plus = e.target.checked;
    if (!g.plus) { g.plusName = ''; $('.plus-name', card).value = ''; }
    syncCard(card, g); afterChange(card, g);
    if (g.plus) setTimeout(() => $('.plus-name', card).focus(), 380);
  });

  el.list.addEventListener('input', e => {
    if (!e.target.classList.contains('plus-name')) return;
    const card = e.target.closest('.card');
    const g = state.guests.find(x => x.id === card.dataset.id);
    g.plusName = e.target.value.trim();
    $('.sub', card).textContent = subText(g);
    save();
  });

  el.list.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.classList.contains('plus-name')) e.target.blur();
  });

  /* ---------- busca e filtros ---------- */
  el.search.addEventListener('input', () => { query = norm(el.search.value.trim()); renderList(); });
  el.chips.addEventListener('click', e => {
    const c = e.target.closest('.chip'); if (!c) return;
    filter = c.dataset.f;
    el.chips.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === c));
    renderList();
  });

  /* ---------- sheets ---------- */
  function openSheet(sheet) {
    el.scrim.classList.add('on');
    sheet.classList.add('open'); sheet.setAttribute('aria-hidden', 'false');
  }
  function closeSheets() {
    el.scrim.classList.remove('on');
    [el.sheetGuest, el.sheetSettings].forEach(s => { s.classList.remove('open'); s.setAttribute('aria-hidden', 'true'); });
    document.activeElement && document.activeElement.blur();
  }
  el.scrim.addEventListener('click', closeSheets);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheets(); });

  function openGuest(g) {
    editingId = g ? g.id : null;
    el.guestTitle.textContent = g ? 'Editar convidado' : 'Adicionar convidados';
    el.guestHint.textContent = g ? 'Mude o nome ou exclua da lista.' : 'Um nome por linha. Dá pra colar vários de uma vez.';
    el.guestInput.rows = g ? 1 : 4;
    el.guestInput.value = g ? g.name : '';
    el.btnSave.textContent = g ? 'Salvar' : 'Adicionar';
    el.btnDelete.hidden = !g;
    openSheet(el.sheetGuest);
    setTimeout(() => el.guestInput.focus(), 350);
  }
  $('#btnAdd').addEventListener('click', () => openGuest(null));

  el.btnSave.addEventListener('click', () => {
    const raw = el.guestInput.value;
    if (editingId) {
      const name = raw.replace(/\s+/g, ' ').trim();
      if (!name) return toast('Digite um nome');
      state.guests.find(x => x.id === editingId).name = name;
      save(); closeSheets(); renderList(); renderStats(); return toast('Nome atualizado');
    }
    const names = raw.split('\n').map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (!names.length) return toast('Digite pelo menos um nome');
    names.forEach(name => state.guests.push({ id: uid(), name, status: 'pending', plus: false, plusName: '' }));
    save(); closeSheets(); renderList(); renderStats();
    toast(names.length === 1 ? 'Convidado adicionado' : names.length + ' convidados adicionados');
    setTimeout(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }), 150);
  });

  el.btnDelete.addEventListener('click', () => {
    const g = state.guests.find(x => x.id === editingId); if (!g) return;
    if (!confirm(`Excluir "${g.name}" da lista?`)) return;
    state.guests = state.guests.filter(x => x.id !== editingId);
    save(); closeSheets(); renderList(); renderStats(); toast('Convidado excluído');
  });

  /* ---------- opções ---------- */
  $('#btnSettings').addEventListener('click', () => {
    el.inEvent.value = state.event.name || '';
    el.inDate.value = state.event.date || '';
    openSheet(el.sheetSettings);
  });
  $('#btnDone').addEventListener('click', () => {
    state.event.name = el.inEvent.value.trim() || 'Lista de convidados';
    state.event.date = el.inDate.value;
    save(); renderHeader(); closeSheets();
  });

  function summary() {
    const g = state.guests;
    const line = x => x.name + (x.status === 'yes' && x.plus ? ` (+ ${x.plusName || 'acompanhante'})` : '');
    const yes = g.filter(x => x.status === 'yes'), no = g.filter(x => x.status === 'no'), wait = g.filter(x => x.status === 'pending');
    const people = yes.length + yes.filter(x => x.plus).length;
    const d = formatDate(state.event.date);
    return [
      `🌴 *${state.event.name}*` + (d ? ` – ${d}` : ''),
      '',
      `✅ *Vão (${yes.length})*`, ...yes.map(line), '',
      `❌ *Não vão (${no.length})*`, ...no.map(x => x.name), '',
      `⏳ *Sem resposta (${wait.length})*`, ...wait.map(x => x.name), '',
      `👥 Total de pessoas confirmadas: ${people}`
    ].join('\n');
  }

  $('#btnWhats').addEventListener('click', () => window.open('https://wa.me/?text=' + encodeURIComponent(summary()), '_blank'));
  $('#btnCopy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(summary()); }
    catch (e) {
      const t = document.createElement('textarea'); t.value = summary(); document.body.appendChild(t);
      t.select(); document.execCommand('copy'); t.remove();
    }
    toast('Resumo copiado');
  });

  $('#btnExport').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'convidados-backup.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Backup salvo');
  });
  $('#btnImport').addEventListener('click', () => el.fileImport.click());
  el.fileImport.addEventListener('change', async () => {
    const f = el.fileImport.files[0]; if (!f) return;
    try {
      const s = JSON.parse(await f.text());
      if (!s || !Array.isArray(s.guests)) throw 0;
      state = { event: s.event || state.event, guests: s.guests.map(x => ({
        id: x.id || uid(), name: String(x.name || '?'), status: ['yes','no'].includes(x.status) ? x.status : 'pending',
        plus: !!x.plus && x.status === 'yes', plusName: String(x.plusName || '') })) };
      save(); renderHeader(); renderList(); renderStats(); closeSheets(); toast('Backup carregado');
    } catch (e) { toast('Arquivo inválido'); }
    el.fileImport.value = '';
  });

  $('#btnReset').addEventListener('click', () => {
    if (!confirm('Zerar todas as respostas? Os nomes continuam na lista.')) return;
    state.guests.forEach(g => { g.status = 'pending'; g.plus = false; g.plusName = ''; });
    save(); renderList(); renderStats(); closeSheets(); toast('Respostas zeradas');
  });

  /* ---------- início ---------- */
  renderHeader(); renderList(); renderStats();
})();
