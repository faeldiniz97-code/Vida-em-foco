/* ===== Storage ===== */
const STORAGE_KEYS = {
  metas: 'vida_foco_metas',
  pilares: 'vida_foco_pilares',
  pilaresAvaliacao: 'vida_foco_pilares_avaliacao',
  pilaresIdeais: 'vida_foco_pilares_ideais',
  habitos: 'vida_foco_habitos',
  habitosLog: 'vida_foco_habitos_log',
  estudos: 'vida_foco_estudos',
  estudoMetaSemana: 'vida_foco_estudo_meta_semana',
};

function load(key, defaultValue = null) {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : (defaultValue ?? (key.includes('Log') || key.includes('estudos') ? [] : {}));
  } catch {
    return defaultValue ?? {};
  }
}

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

/* ===== Toasts ===== */
function toast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = message;
  container.appendChild(el);
  requestAnimationFrame(() => el.classList.add('toast-visible'));
  setTimeout(() => {
    el.classList.remove('toast-visible');
    setTimeout(() => el.remove(), 300);
  }, 2800);
}

/* ===== Export / Import ===== */
function exportData() {
  const data = {
    version: 1,
    exportadoEm: new Date().toISOString(),
    metas: load(STORAGE_KEYS.metas, {}),
    pilares: load(STORAGE_KEYS.pilares, []),
    pilaresAvaliacao: load(STORAGE_KEYS.pilaresAvaliacao, {}),
    pilaresIdeais: load(STORAGE_KEYS.pilaresIdeais, {}),
    habitos: load(STORAGE_KEYS.habitos, []),
    habitosLog: load(STORAGE_KEYS.habitosLog, {}),
    estudos: load(STORAGE_KEYS.estudos, []),
    estudoMetaSemana: load(STORAGE_KEYS.estudoMetaSemana, null),
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `vida-em-foco-backup-${hoje()}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  toast('Backup exportado com sucesso.', 'success');
}

function importData(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (data.metas != null) save(STORAGE_KEYS.metas, data.metas);
      if (data.pilares != null) save(STORAGE_KEYS.pilares, data.pilares);
      if (data.pilaresAvaliacao != null) save(STORAGE_KEYS.pilaresAvaliacao, data.pilaresAvaliacao);
      if (data.pilaresIdeais != null) save(STORAGE_KEYS.pilaresIdeais, data.pilaresIdeais);
      if (data.habitos != null) save(STORAGE_KEYS.habitos, data.habitos);
      if (data.habitosLog != null) save(STORAGE_KEYS.habitosLog, data.habitosLog);
      if (data.estudos != null) save(STORAGE_KEYS.estudos, data.estudos);
      if (data.estudoMetaSemana != null) save(STORAGE_KEYS.estudoMetaSemana, data.estudoMetaSemana);
      metas = load(STORAGE_KEYS.metas, { anual: [], mensal: [], semanal: [], diaria: [] });
      pilares = load(STORAGE_KEYS.pilares, PILARES_PADRAO);
      pilaresAvaliacao = load(STORAGE_KEYS.pilaresAvaliacao, {});
      pilaresIdeais = load(STORAGE_KEYS.pilaresIdeais, {});
      habitos = load(STORAGE_KEYS.habitos, []);
      habitos = habitos.map((h, i) => (typeof h === 'string' ? { id: 'h_' + i, nome: h } : { id: h.id || 'h_' + i, nome: h.nome || h }));
      habitosLog = load(STORAGE_KEYS.habitosLog, {});
      estudos = load(STORAGE_KEYS.estudos, []);
      ensureMetasStructure();
      ['anual', 'mensal', 'semanal', 'diaria'].forEach((l) => renderMetasList(l));
      renderPilares();
      renderHabitosList();
      renderHabitos();
      renderEstudos();
      renderDashboard();
      updateEstudoMetaInput();
      toast('Dados importados com sucesso.', 'success');
    } catch (err) {
      toast('Arquivo inválido. Use um backup exportado pelo sistema.', 'error');
    }
  };
  reader.readAsText(file);
}

document.getElementById('btn-export').addEventListener('click', exportData);
document.getElementById('input-import').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (file) importData(file);
  e.target.value = '';
});

/* Modal pilar */
function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) {
    modal.setAttribute('aria-hidden', 'false');
    modal.classList.add('modal-open');
  }
}
function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) {
    modal.setAttribute('aria-hidden', 'true');
    modal.classList.remove('modal-open');
  }
}
document.querySelectorAll('[data-close="modal-pilar"]').forEach((el) => {
  el.addEventListener('click', () => closeModal('modal-pilar'));
});
document.getElementById('form-pilar').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = document.getElementById('input-pilar-nome');
  const nome = input.value.trim();
  if (nome) {
    pilares.push(nome.trim());
    save(STORAGE_KEYS.pilares, pilares);
    input.value = '';
    closeModal('modal-pilar');
    renderPilares();
    toast('Pilar adicionado.');
  }
});
document.getElementById('btn-add-pilar').addEventListener('click', () => {
  document.getElementById('input-pilar-nome').value = '';
  openModal('modal-pilar');
});
document.getElementById('modal-pilar').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal('modal-pilar');
});

/* ===== Datas ===== */
function hoje() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

function semanaAtual() {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const seg = new Date(d.setDate(diff));
  return seg.toISOString().slice(0, 10);
}

function mesAno(dateStr) {
  const d = dateStr ? new Date(dateStr) : new Date();
  return { ano: d.getFullYear(), mes: d.getMonth() };
}

function diasNoMes(ano, mes) {
  return new Date(ano, mes + 1, 0).getDate();
}

function inicioDoMes(ano, mes) {
  return `${ano}-${String(mes + 1).padStart(2, '0')}-01`;
}

function formatoDataBr(str) {
  if (!str) return '';
  const [y, m, d] = str.split('-');
  return `${d}/${m}/${y}`;
}

function nomeMes(mes) {
  const nomes = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  return nomes[mes] || '';
}

/* ===== Navegação ===== */
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const section = btn.dataset.section;
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(section).classList.add('active');
    if (section === 'habitos') renderHabitos();
    if (section === 'dashboard') renderDashboard();
  });
});

document.querySelectorAll('.btn-link').forEach(btn => {
  btn.addEventListener('click', () => {
    const section = btn.dataset.section;
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.querySelector(`.nav-btn[data-section="${section}"]`).classList.add('active');
    document.getElementById(section).classList.add('active');
    if (section === 'habitos') renderHabitos();
    if (section === 'metas') initMetasTabs();
  });
});

/* Data atual na sidebar */
function updateDate() {
  const opts = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
  document.getElementById('currentDate').textContent = new Date().toLocaleDateString('pt-BR', opts);
}
updateDate();

/* ===== METAS ===== */
let metas = load(STORAGE_KEYS.metas, {
  anual: [],
  mensal: [],
  semanal: [],
  diaria: [],
});

function ensureMetasStructure() {
  if (!metas.anual) metas.anual = [];
  if (!metas.mensal) metas.mensal = [];
  if (!metas.semanal) metas.semanal = [];
  if (!metas.diaria) metas.diaria = [];
}

function metaItem(text, id, done, level, subtarefas) {
  const subs = subtarefas || [];
  const subHtml = subs
    .map(
      (s) => `
    <div class="subtarefa-item ${s.done ? 'done' : ''}" data-meta-id="${id}" data-sub-id="${s.id}" data-level="${level}">
      <input type="checkbox" ${s.done ? 'checked' : ''} aria-label="Concluir subtarefa" />
      <span class="subtarefa-text">${escapeHtml(s.text)}</span>
      <button type="button" class="subtarefa-remove btn-icon btn-icon-small" data-meta-id="${id}" data-sub-id="${s.id}" data-level="${level}" aria-label="Remover subtarefa">×</button>
    </div>`
    )
    .join('');
  return `
    <div class="meta-item ${done ? 'done' : ''}" data-id="${id}" data-level="${level}">
      <div class="meta-item-main">
        <input type="checkbox" ${done ? 'checked' : ''} aria-label="Marcar como concluída" />
        <span class="text">${escapeHtml(text)}</span>
        <span class="meta-level-badge">${level}</span>
        <button type="button" class="meta-remove btn-icon btn-icon-small" data-id="${id}" data-level="${level}" aria-label="Remover meta">×</button>
      </div>
      <div class="meta-subtarefas">
        ${subHtml}
        <form class="subtarefa-form" data-meta-id="${id}" data-level="${level}">
          <input type="text" placeholder="+ Adicionar subtarefa" aria-label="Nova subtarefa" />
          <button type="submit">+</button>
        </form>
      </div>
    </div>`;
}

function addSubmeta(level, metaId, text) {
  const meta = (metas[level] || []).find((m) => m.id === metaId);
  if (!meta) return;
  if (!meta.subtarefas) meta.subtarefas = [];
  const subId = 's_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
  meta.subtarefas.push({ id: subId, text, done: false });
  save(STORAGE_KEYS.metas, metas);
  renderMetasList(level);
}

function toggleSubmeta(level, metaId, subId) {
  const meta = (metas[level] || []).find((m) => m.id === metaId);
  if (!meta || !meta.subtarefas) return;
  const sub = meta.subtarefas.find((s) => s.id === subId);
  if (sub) {
    sub.done = !sub.done;
    save(STORAGE_KEYS.metas, metas);
    renderMetasList(level);
  }
}

function removeSubmeta(level, metaId, subId) {
  const meta = (metas[level] || []).find((m) => m.id === metaId);
  if (!meta || !meta.subtarefas) return;
  meta.subtarefas = meta.subtarefas.filter((s) => s.id !== subId);
  save(STORAGE_KEYS.metas, metas);
  renderMetasList(level);
}

function removeMeta(level, id) {
  metas[level] = (metas[level] || []).filter((m) => m.id !== id);
  save(STORAGE_KEYS.metas, metas);
  renderMetasList(level);
  renderMetasSummary();
  toast('Meta removida.');
}

function renderMetasSummary() {
  const el = document.getElementById('metas-summary');
  if (!el) return;
  const level = document.querySelector('.tab-btn.active')?.dataset?.level || 'anual';
  const items = metas[level] || [];
  const done = items.filter((m) => m.done).length;
  el.textContent = items.length ? `${done}/${items.length} concluídas` : '';
  el.style.display = items.length ? 'block' : 'none';
}

function escapeHtml(s) {
  const div = document.createElement('div');
  div.textContent = s;
  return div.innerHTML;
}

function renderMetasList(level) {
  const list = document.getElementById(`metas-${level}`);
  if (!list) return;
  const items = metas[level] || [];
  list.innerHTML = items
    .map((m) => {
      if (!m.subtarefas) m.subtarefas = [];
      return metaItem(m.text, m.id, m.done, level, m.subtarefas);
    })
    .join('');

  list.querySelectorAll('.meta-item').forEach((el) => {
    const id = el.dataset.id;
    const lvl = el.dataset.level;
    const main = el.querySelector('.meta-item-main');
    const checkbox = main.querySelector('input[type="checkbox"]');
    checkbox.addEventListener('change', () => {
      const item = metas[lvl].find((x) => x.id === id);
      if (item) {
        item.done = checkbox.checked;
        save(STORAGE_KEYS.metas, metas);
        el.classList.toggle('done', item.done);
        renderMetasSummary();
      }
    });
    main.querySelector('.meta-remove').addEventListener('click', () => removeMeta(lvl, id));

    el.querySelectorAll('.subtarefa-item').forEach((subEl) => {
      const subId = subEl.dataset.subId;
      const subCb = subEl.querySelector('input[type="checkbox"]');
      subCb.addEventListener('change', () => toggleSubmeta(lvl, id, subId));
      subEl.querySelector('.subtarefa-remove').addEventListener('click', () => removeSubmeta(lvl, id, subId));
    });

    const subForm = el.querySelector('.subtarefa-form');
    subForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = subForm.querySelector('input');
      const text = input.value.trim();
      if (text) {
        addSubmeta(lvl, id, text);
        input.value = '';
      }
    });
  });
  renderMetasSummary();
}

function addMeta(level, text) {
  ensureMetasStructure();
  const id = 'm_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
  metas[level].push({ id, text, done: false, subtarefas: [] });
  save(STORAGE_KEYS.metas, metas);
  renderMetasList(level);
}

['anual', 'mensal', 'semanal', 'diaria'].forEach((level) => {
  const form = document.getElementById(`form-meta-${level}`);
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = form.querySelector('input');
    const text = input.value.trim();
    if (text) {
      addMeta(level, text);
      input.value = '';
    }
  });
});

function initMetasTabs() {
  document.querySelectorAll('.metas-level').forEach((el) => el.classList.remove('active'));
  document.querySelectorAll('.metas-level.active').length === 0 &&
    document.querySelector('.metas-level[data-level="anual"]')?.classList.add('active');

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.classList.remove('active');
    if (btn.dataset.level === 'anual') btn.classList.add('active');
  });
}

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const level = btn.dataset.level;
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.metas-level').forEach((el) => el.classList.remove('active'));
    btn.classList.add('active');
    document.querySelector(`.metas-level[data-level="${level}"]`)?.classList.add('active');
    renderMetasList(level);
    renderMetasSummary();
  });
});

['anual', 'mensal', 'semanal', 'diaria'].forEach((level) => renderMetasList(level));
renderMetasSummary();

/* ===== PILARES DA VIDA ===== */
const PILARES_PADRAO = [
  'Saúde',
  'Carreira / Finanças',
  'Relacionamentos',
  'Crescimento Pessoal',
  'Lazer / Diversão',
  'Espiritualidade / Propósito',
  'Família',
  'Contribuição / Comunidade',
];

let pilares = load(STORAGE_KEYS.pilares, PILARES_PADRAO);
let pilaresAvaliacao = load(STORAGE_KEYS.pilaresAvaliacao, {}); // { 'semanaKey': { 'pilarId': nota 1-5 } }
let pilaresIdeais = load(STORAGE_KEYS.pilaresIdeais, {}); // { 'pilarId': 'meu ideal...' }

function semanaKey() {
  return semanaAtual();
}

function renderPilares() {
  const grid = document.getElementById('pilares-grid');
  const sem = semanaKey();
  const avaliacao = pilaresAvaliacao[sem] || {};

  grid.innerHTML = pilares
    .map((nome, idx) => {
      const id = 'p_' + idx;
      const nomeStr = typeof nome === 'string' ? nome : (nome.nome || nome);
      const nota = avaliacao[id] ?? 0;
      const ideal = pilaresIdeais[id] || '';
      let ratingHtml = '';
      for (let i = 1; i <= 5; i++) {
        ratingHtml += `<span data-pilar="${id}" data-nota="${i}" class="${nota === i ? 'active' : ''}">${i}</span>`;
      }
      return `
        <div class="pilar-card">
          <h4>${escapeHtml(nomeStr)}</h4>
          <div class="rating">${ratingHtml}</div>
          <div class="pilar-ideal-wrap">
            <label for="pilar-ideal-${id}" class="pilar-ideal-label">Meu ideal</label>
            <textarea class="pilar-ideal" id="pilar-ideal-${id}" data-pilar-id="${id}" rows="2" placeholder="Clique para escrever seu ideal para este pilar...">${escapeHtml(ideal)}</textarea>
          </div>
        </div>`;
    })
    .join('');

  grid.querySelectorAll('.rating span').forEach((span) => {
    span.addEventListener('click', () => {
      const pilarId = span.dataset.pilar;
      const nota = parseInt(span.dataset.nota, 10);
      if (!pilaresAvaliacao[sem]) pilaresAvaliacao[sem] = {};
      pilaresAvaliacao[sem][pilarId] = nota;
      save(STORAGE_KEYS.pilaresAvaliacao, pilaresAvaliacao);
      renderPilares();
    });
  });

  grid.querySelectorAll('.pilar-ideal').forEach((textarea) => {
    textarea.addEventListener('input', () => {
      const id = textarea.dataset.pilarId;
      pilaresIdeais[id] = textarea.value.trim();
      save(STORAGE_KEYS.pilaresIdeais, pilaresIdeais);
    });
    textarea.addEventListener('blur', () => {
      const id = textarea.dataset.pilarId;
      pilaresIdeais[id] = textarea.value.trim();
      save(STORAGE_KEYS.pilaresIdeais, pilaresIdeais);
    });
  });
}


document.getElementById('btn-reset-avaliacao').addEventListener('click', () => {
  if (confirm('Resetar avaliação apenas desta semana?')) {
    delete pilaresAvaliacao[semanaKey()];
    save(STORAGE_KEYS.pilaresAvaliacao, pilaresAvaliacao);
    renderPilares();
    toast('Avaliação da semana resetada.');
  }
});

renderPilares();

/* ===== HÁBITOS ===== */
let habitos = load(STORAGE_KEYS.habitos, []);
habitos = habitos.map((h, i) => (typeof h === 'string' ? { id: 'h_' + i, nome: h } : { id: h.id || 'h_' + i, nome: h.nome || h }));
let habitosLog = load(STORAGE_KEYS.habitosLog, {}); // { 'habitoId': { 'YYYY-MM-DD': true } }

let habitosMesAtual = mesAno();

function renderHabitosList() {
  const ul = document.getElementById('habitos-list');
  ul.innerHTML = habitos
    .map((h, idx) => {
      const id = h.id || 'h_' + idx;
      if (!h.id) habitos[idx].id = id;
      const streak = getStreak(id);
      return `
        <li>
          <span>${escapeHtml(h.nome)}${streak > 0 ? ` <span class="streak-badge">${streak} dias</span>` : ''}</span>
          <button type="button" class="btn btn-outline btn-small" data-habito-id="${id}">Remover</button>
        </li>`;
    })
    .join('');

  ul.querySelectorAll('[data-habito-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.habitoId;
      habitos = habitos.filter((x) => (x.id || x) !== id);
      save(STORAGE_KEYS.habitos, habitos);
      if (habitosLog[id]) delete habitosLog[id];
      save(STORAGE_KEYS.habitosLog, habitosLog);
      renderHabitosList();
      renderHabitos();
    });
  });
}

document.getElementById('form-habito').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = e.target.querySelector('input');
  const nome = input.value.trim();
  if (nome) {
    const id = 'h_' + Date.now();
    habitos.push({ id, nome });
    save(STORAGE_KEYS.habitos, habitos);
    input.value = '';
    renderHabitosList();
    renderHabitos();
  }
});

function toggleHabito(habitoId, dateStr) {
  if (!habitosLog[habitoId]) habitosLog[habitoId] = {};
  habitosLog[habitoId][dateStr] = !habitosLog[habitoId][dateStr];
  save(STORAGE_KEYS.habitosLog, habitosLog);
  renderHabitos();
}

function renderHabitos() {
  const { ano, mes } = habitosMesAtual;
  const dias = diasNoMes(ano, mes);
  const inicio = inicioDoMes(ano, mes);

  document.getElementById('habitos-mes-ano').textContent = `${nomeMes(mes)} ${ano}`;

  const nomesEl = document.getElementById('habitos-nomes');
  const gridEl = document.getElementById('habitos-grid');

  nomesEl.innerHTML = habitos.map((h) => `<div class="habitos-nome-item">${escapeHtml(h.nome)}</div>`).join('');

  const colunas = [];
  for (let d = 1; d <= dias; d++) {
    const dateStr = `${ano}-${String(mes + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const diaSem = new Date(ano, mes, d).getDay();
    const label = d === 1 ? `${d}` : d % 5 === 0 ? `${d}` : '';
    colunas.push({ dateStr, label });
  }

  gridEl.innerHTML = colunas
    .map(
      (col) => `
    <div class="habitos-dias">
      <div class="dia-label">${col.label}</div>
      ${habitos
        .map((h) => {
          const id = h.id || h;
          const done = habitosLog[id] && habitosLog[id][col.dateStr];
          return `<div class="habito-celula ${done ? 'done' : 'empty'}" data-habito-id="${id}" data-date="${col.dateStr}"></div>`;
        })
        .join('')}
    </div>`
    )
    .join('');

  gridEl.querySelectorAll('.habito-celula').forEach((cel) => {
    cel.addEventListener('click', () => {
      toggleHabito(cel.dataset.habitoId, cel.dataset.date);
    });
  });
}

document.getElementById('habitos-prev').addEventListener('click', () => {
  let { ano, mes } = habitosMesAtual;
  mes--;
  if (mes < 0) {
    mes = 11;
    ano--;
  }
  habitosMesAtual = { ano, mes };
  renderHabitos();
});

document.getElementById('habitos-next').addEventListener('click', () => {
  let { ano, mes } = habitosMesAtual;
  mes++;
  if (mes > 11) {
    mes = 0;
    ano++;
  }
  habitosMesAtual = { ano, mes };
  renderHabitos();
});

renderHabitosList();
renderHabitos();

/* ===== ESTUDOS ===== */
let estudos = load(STORAGE_KEYS.estudos, []);

function estudosHoje() {
  const h = hoje();
  return estudos.filter((e) => e.data === h).reduce((acc, e) => acc + (e.minutos || 0), 0);
}

function estudosSemana() {
  const inicio = semanaAtual();
  const fim = new Date(inicio);
  fim.setDate(fim.getDate() + 6);
  const fimStr = fim.toISOString().slice(0, 10);
  return estudos
    .filter((e) => e.data >= inicio && e.data <= fimStr)
    .reduce((acc, e) => acc + (e.minutos || 0), 0);
}

function updateEstudoMetaInput() {
  const meta = load(STORAGE_KEYS.estudoMetaSemana, null);
  const input = document.getElementById('estudo-meta-semana');
  if (input) input.value = meta != null && meta !== '' ? meta : '';
}

function renderEstudos() {
  document.getElementById('estudos-hoje-min').textContent = estudosHoje();
  const semanaMin = estudosSemana();
  const metaSemana = parseInt(load(STORAGE_KEYS.estudoMetaSemana, 0), 10) || 0;
  document.getElementById('estudos-semana-min').textContent = metaSemana ? `${semanaMin} / ${metaSemana}` : semanaMin;
  const labelEl = document.getElementById('estudos-semana-label');
  if (labelEl) labelEl.textContent = metaSemana ? 'min' : 'minutos';

  const lista = document.getElementById('estudos-lista');
  const recentes = [...estudos].sort((a, b) => (b.data + (b.hora || '')).localeCompare(a.data + (a.hora || ''))).slice(0, 20);
  lista.innerHTML = recentes
    .map(
      (e) => `
    <li>
      <span class="estudo-materia">${escapeHtml(e.materia)}</span>
      <span class="estudo-meta">${e.minutos} min · ${formatoDataBr(e.data)}</span>
    </li>`
    )
    .join('');
}

document.getElementById('form-estudo').addEventListener('submit', (e) => {
  e.preventDefault();
  const materia = document.getElementById('estudo-materia').value.trim();
  const minutos = parseInt(document.getElementById('estudo-minutos').value, 10) || 0;
  const notas = document.getElementById('estudo-notas').value.trim();
  if (!materia || minutos <= 0) return;

  const now = new Date();
  estudos.push({
    id: 'e_' + Date.now(),
    data: hoje(),
    hora: now.toTimeString().slice(0, 5),
    materia,
    minutos,
    notas: notas || undefined,
  });
  save(STORAGE_KEYS.estudos, estudos);
  document.getElementById('estudo-materia').value = '';
  document.getElementById('estudo-minutos').value = '';
  document.getElementById('estudo-notas').value = '';
  renderEstudos();
});

document.getElementById('estudo-meta-semana').addEventListener('change', (e) => {
  const v = e.target.value.trim();
  const num = v ? parseInt(v, 10) : null;
  save(STORAGE_KEYS.estudoMetaSemana, num);
  renderEstudos();
  renderDashboard();
});
updateEstudoMetaInput();
renderEstudos();

/* ===== DASHBOARD ===== */
function renderDashboard() {
  const tarefasHoje = document.getElementById('dashboard-tarefas-hoje');
  const diarias = (metas.diaria || []).filter((m) => !m.done);
  const diariasTodas = metas.diaria || [];
  const diariasDone = diariasTodas.filter((m) => m.done).length;
  if (diariasTodas.length === 0) {
    tarefasHoje.innerHTML = '<p class="text-muted empty-msg">Nenhuma meta diária. Adicione em Metas → Diárias.</p>';
  } else {
    tarefasHoje.innerHTML = diariasTodas
      .map(
        (m) => `
      <li class="${m.done ? 'done' : ''}" data-id="${m.id}">
        <input type="checkbox" ${m.done ? 'checked' : ''} aria-label="Concluir: ${escapeHtml(m.text)}" />
        <span>${escapeHtml(m.text)}</span>
      </li>`
      )
      .join('');
    tarefasHoje.querySelectorAll('input[type="checkbox"]').forEach((cb, i) => {
      cb.addEventListener('change', () => {
        const item = metas.diaria.find((x) => x.id === diariasTodas[i].id);
        if (item) {
          item.done = cb.checked;
          save(STORAGE_KEYS.metas, metas);
          renderDashboard();
        }
      });
    });
  }

  const habitosHoje = document.getElementById('dashboard-habitos');
  const totalHab = habitos.length;
  const feitosHoje = habitos.filter((h) => habitosLog[h.id] && habitosLog[h.id][hoje()]).length;
  const habitosBar = document.getElementById('dashboard-habitos-bar');
  const habitosFill = document.getElementById('dashboard-habitos-fill');
  if (totalHab === 0) {
    habitosHoje.innerHTML = '<p class="text-muted empty-msg">Nenhum hábito configurado.</p>';
    if (habitosBar) habitosBar.style.display = 'none';
  } else {
    habitosHoje.innerHTML = habitos
      .map((h) => {
        const feito = habitosLog[h.id] && habitosLog[h.id][hoje()];
        const streak = getStreak(h.id);
        return `<div class="dashboard-habito-item"><label><input type="checkbox" ${feito ? 'checked' : ''} data-habito-id="${h.id}" /> ${escapeHtml(h.nome)}</label>${streak > 0 ? ` <span class="streak-badge">${streak} dias</span>` : ''}</div>`;
      })
      .join('');
    habitosHoje.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const id = cb.dataset.habitoId;
        if (!habitosLog[id]) habitosLog[id] = {};
        habitosLog[id][hoje()] = cb.checked;
        save(STORAGE_KEYS.habitosLog, habitosLog);
        renderDashboard();
      });
    });
    if (habitosBar && habitosFill) {
      habitosBar.style.display = 'block';
      const pct = totalHab ? Math.round((feitosHoje / totalHab) * 100) : 0;
      habitosFill.style.width = pct + '%';
    }
  }

  const pilaresPreview = document.getElementById('dashboard-pilares');
  const sem = semanaKey();
  const av = pilaresAvaliacao[sem] || {};
  const avaliados = Object.keys(av).length;
  pilaresPreview.innerHTML = `<p><strong>${avaliados}</strong> / ${pilares.length} pilares avaliados esta semana</p>`;

  const estudoMeta = parseInt(load(STORAGE_KEYS.estudoMetaSemana, 0), 10) || 0;
  const semanaMin = estudosSemana();
  const estudosPreview = document.getElementById('dashboard-estudos');
  estudosPreview.innerHTML = estudoMeta
    ? `<p><strong>${semanaMin}</strong> / ${estudoMeta} min esta semana</p>`
    : `<p><strong>${estudosHoje()}</strong> min hoje · <strong>${semanaMin}</strong> min esta semana</p>`;
  const estudosBar = document.getElementById('dashboard-estudos-bar');
  const estudosFill = document.getElementById('dashboard-estudos-fill');
  if (estudosBar && estudosFill) {
    if (estudoMeta > 0) {
      estudosBar.style.display = 'block';
      const pct = Math.min(100, Math.round((semanaMin / estudoMeta) * 100));
      estudosFill.style.width = pct + '%';
    } else estudosBar.style.display = 'none';
  }
}

function getStreak(habitoId) {
  const log = habitosLog[habitoId] || {};
  let d = new Date();
  let count = 0;
  for (let i = 0; i < 365; i++) {
    const key = d.toISOString().slice(0, 10);
    if (log[key]) count++;
    else break;
    d.setDate(d.getDate() - 1);
  }
  return count;
}

renderDashboard();
