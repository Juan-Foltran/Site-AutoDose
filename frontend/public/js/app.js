import { config } from '../config.js';
import { fetchResource } from './api.js';
import { dailyWithdrawals, filterHistory, historyStatus, historyStatuses, isActiveSlot, isConfiguredSlot, slotName, sortSchedules, units } from './data.js';
import { withdrawalChart } from './charts.js';

const $ = (selector) => document.querySelector(selector);
const resources = ['slots', 'schedules', 'history'];
const state = Object.fromEntries(resources.map((name) => [name, { data: null, error: null, updated: null }]));
const views = {
  overview: ['Seu acompanhamento', 'Medicamentos, horários e retiradas. Tudo ao seu alcance.'],
  medications: ['Seus medicamentos', 'Consulte os três compartimentos e suas quantidades disponíveis.'],
  schedules: ['Seus horários', 'Consulte os horários e as quantidades cadastradas no dispensador.'],
  history: ['Histórico de movimentações', 'Acompanhe as movimentações registradas pelo dispensador.'],
};
let currentView = 'overview';
let days = 7;
let page = 1;
let refreshing = false;
let lastAttempt = null;
let appliedFilters = { slot: '', status: '', start: '', end: '' };
const pageSize = 10;
const number = (value) => value.toLocaleString('pt-BR');
const clock = (date) => date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

function element(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function icon(name, className = 'icon') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#i-${name}`);
  svg.append(use);
  return svg;
}

function empty(title, description, iconName = 'info') {
  const box = element('div', 'empty-state');
  box.append(icon(iconName), element('strong', '', title), element('p', '', description));
  return box;
}

function errorBox(message) {
  const box = element('div', 'error-state');
  const retry = element('button', 'button', 'Tentar novamente');
  retry.type = 'button';
  retry.disabled = refreshing;
  retry.addEventListener('click', refresh);
  box.append(element('p', '', message), retry);
  return box;
}

function renderResource(selector, name, render) {
  const container = $(selector);
  const resource = state[name];
  container.replaceChildren();
  container.setAttribute('aria-busy', String(refreshing));
  if (resource.data === null) {
    container.append(resource.error ? errorBox(resource.error) : element('div', 'loading-state', 'Buscando os registros…'));
    return;
  }
  if (resource.error) {
    container.append(element('p', 'stale-notice', `Exibindo a última consulta, de ${clock(resource.updated)}. Os dados podem ter mudado.`), errorBox(resource.error));
  }
  render(container, resource.data);
}

function medicationName(id) {
  return slotName(state.slots.data ?? [], id);
}

function addNameNotice(container) {
  if (!state.slots.error) return;
  container.append(element('p', 'dependency-notice', state.slots.data
    ? 'Os nomes dos medicamentos são da última consulta disponível.'
    : 'Os nomes estão indisponíveis. Os registros estão identificados pelo compartimento.'));
}

const scheduleTimeLabel = (time) => time.length === 8 && !time.endsWith(':00') ? time : time.slice(0, 5);

function scheduleCards(schedules) {
  const grid = element('div', 'schedule-slot-grid');
  const sorted = sortSchedules(schedules);
  for (let id = 1; id <= 3; id++) {
    const card = element('article', 'schedule-slot');
    const title = element('h3', '', medicationName(id));
    title.id = `schedule-slot-${id}`;
    card.setAttribute('aria-labelledby', title.id);
    card.append(element('p', 'schedule-slot-label', `Compartimento ${id}`), title);
    const rows = sorted.filter((row) => row.slot_id === id);
    if (rows.length) {
      const list = element('ul', 'schedule-slot-times');
      for (const row of rows) {
        const item = element('li');
        const time = element('time', '', scheduleTimeLabel(row.scheduled_time));
        time.dateTime = row.scheduled_time;
        item.append(time, element('span', '', units(row.dose_quantity)));
        list.append(item);
      }
      card.append(list);
    } else {
      card.append(element('p', 'schedule-slot-empty', 'Sem horários cadastrados'));
    }
    grid.append(card);
  }
  return grid;
}

function renderSchedules() {
  renderResource('#schedules-content', 'schedules', (container, schedules) => {
    addNameNotice(container);
    const list = scheduleCards(schedules);
    const note = element('p', 'schedule-footnote');
    note.append(icon('info'), document.createTextNode('Horários exibidos como cadastrados no dispensador.'));
    container.append(list, note);
  });
}

function renderSlots() {
  const count = state.slots.data?.filter(isConfiguredSlot).length;
  $('#slot-count').textContent = count === undefined ? '3 compartimentos' : `${count} de 3 cadastrados`;
  renderResource('#slots-content', 'slots', (container, slots) => {
    const grid = element('div', 'medication-grid');
    for (let id = 1; id <= 3; id++) {
      const slot = slots.find((row) => row.id === id);
      const configured = slot && isConfiguredSlot(slot);
      const active = configured && isActiveSlot(slot);
      const card = element('article', `medication${configured ? '' : ' unregistered'}`);
      const top = element('div', 'medication-top');
      const pill = element('span', 'pill-icon');
      pill.append(icon('pill'));
      top.append(pill, element('span', 'compartment-label', `Compartimento ${id}`));
      let caption = configured ? 'Slot inativo' : 'Aguardando cadastro no dispensador';
      if (active) caption = slot.quantity === 0 ? 'Sem estoque disponível' : 'Quantidade disponível';
      card.append(top, element('h3', '', slot?.slot_name ?? 'Slot não configurado'), element('p', 'medication-caption', caption));
      if (active) {
        const bottom = element('div', `medication-bottom${slot.quantity === 0 ? ' empty-stock' : ''}`);
        bottom.append(element('span', 'quantity', number(slot.quantity)), element('span', 'quantity-label', slot.quantity === 1 ? 'unidade' : 'unidades'));
        card.append(bottom);
      }
      grid.append(card);
    }
    container.append(grid);
  });
}

function renderWithdrawals() {
  const detailsOpen = Boolean($('#withdrawals-content details')?.open);
  renderResource('#withdrawals-content', 'history', (container, history) => {
    const buckets = dailyWithdrawals(history, days);
    const total = buckets.reduce((sum, row) => sum + row.quantity, 0);
    const summary = element('div', 'chart-summary');
    summary.append(element('strong', '', number(total)), element('span', '', `unidades em ${days} dias · ${units(buckets.at(-1).quantity)} hoje`));
    container.append(summary);
    if (!total) {
      container.append(empty('Nenhuma retirada neste período', 'Os registros de retirada aparecerão no gráfico quando estiverem disponíveis.', 'history'));
      return;
    }
    container.append(withdrawalChart(buckets));
    const legend = element('p', 'chart-legend');
    legend.append(element('span', 'legend-dot'), document.createTextNode('Hoje em azul escuro'));
    const details = element('details', 'chart-details');
    details.open = detailsOpen;
    const table = element('table');
    table.append(element('caption', '', `Unidades retiradas nos últimos ${days} dias`));
    const head = element('thead');
    const heading = element('tr');
    for (const label of ['Data', 'Unidades retiradas']) {
      const th = element('th', '', label);
      th.scope = 'col';
      heading.append(th);
    }
    head.append(heading);
    const body = element('tbody');
    for (const row of buckets) {
      const tr = element('tr');
      tr.append(element('td', '', new Date(`${row.date}T12:00:00`).toLocaleDateString('pt-BR')), element('td', '', number(row.quantity)));
      body.append(tr);
    }
    table.append(head, body);
    details.append(element('summary', '', 'Consultar valores em tabela'), table);
    container.append(legend, details);
  });
}

function renderStock() {
  renderResource('#stock-content', 'slots', (container, rows) => {
    const slots = rows.filter(isActiveSlot);
    if (!slots.length) {
      container.append(empty('Nenhum medicamento cadastrado', 'O estoque será exibido após o cadastro dos compartimentos.', 'box'));
      return;
    }
    const list = element('ul', 'stock-list');
    const maximum = Math.max(1, ...slots.map((slot) => slot.quantity));
    for (const slot of [...slots].sort((a, b) => a.id - b.id)) {
      const li = element('li');
      const label = element('div', 'stock-label');
      label.append(element('span', '', slot.slot_name), element('strong', slot.quantity === 0 ? 'empty-stock' : '', units(slot.quantity)));
      const track = element('span', 'stock-track');
      track.setAttribute('aria-hidden', 'true');
      const bar = element('span', 'stock-bar');
      bar.style.width = `${slot.quantity / maximum * 100}%`;
      track.append(bar);
      li.append(label, track);
      list.append(li);
    }
    container.append(list, element('p', 'stock-footnote', 'Comparação entre as quantidades atuais dos compartimentos.'));
  });
}

function populateMedicationFilter() {
  if ($('#filter-drawer').open) return;
  const select = $('#slot-filter');
  const selected = select.value;
  const all = element('option', '', 'Todos os medicamentos');
  all.value = '';
  select.replaceChildren(all);
  const configuredIds = (state.slots.data ?? []).filter(isConfiguredSlot).map((slot) => slot.id);
  const ids = new Set([...configuredIds, ...(state.history.data ?? []).map((row) => row.slot_id)]);
  if (appliedFilters.slot) ids.add(Number(appliedFilters.slot));
  for (const id of [...ids].sort()) {
    const option = element('option', '', `${medicationName(id)} (compartimento ${id})`);
    option.value = String(id);
    select.append(option);
  }
  if ([...select.options].some((option) => option.value === selected)) select.value = selected;
}

function renderHistory() {
  renderResource('#history-content', 'history', (container, history) => {
    const filters = currentView === 'history' ? appliedFilters : {};
    const rows = filterHistory(history, filters);
    const isFull = currentView === 'history';
    container.append(element('p', 'history-count', isFull
      ? `${rows.length} ${rows.length === 1 ? 'registro encontrado' : 'registros encontrados'}`
      : `${Math.min(rows.length, 5)} ${rows.length === 1 ? 'movimentação recente' : 'movimentações recentes'}`));
    if (!rows.length) {
      container.append(empty(history.length ? 'Nenhuma movimentação para estes filtros' : 'Nenhuma movimentação registrada',
        history.length ? 'Experimente outro período ou limpe os filtros para consultar todos os registros.' : 'Quando o dispensador registrar uma movimentação, ela aparecerá aqui.', 'history'));
      return;
    }
    addNameNotice(container);
    const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
    page = Math.min(page, totalPages);
    const shown = isFull ? rows.slice((page - 1) * pageSize, page * pageSize) : rows.slice(0, 5);
    const list = element('ul', 'history-list');
    list.setAttribute('aria-label', 'Movimentações do dispensador');
    for (const row of shown) {
      const item = element('li', 'history-row');
      const medicine = element('div', 'history-medicine');
      const pill = element('span', 'table-pill');
      pill.append(icon('pill'));
      const description = element('div');
      description.append(element('span', 'history-name', medicationName(row.slot_id)),
        element('span', 'history-meta', `${units(row.quantity_removed)} · Compartimento ${row.slot_id}`));
      medicine.append(pill, description);
      const date = new Date(row.occurred_at);
      const time = element('time', 'history-date');
      time.dateTime = row.occurred_at;
      time.append(element('span', '', date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })),
        element('span', 'history-hour', `às ${clock(date)}`));
      const status = historyStatus(row.status);
      const badge = element('span', `history-status history-status-${status.tone}`);
      badge.append(icon(status.icon), element('span', '', status.label));
      item.append(medicine, time, badge);
      list.append(item);
    }
    container.append(list);
    if (isFull && totalPages > 1) {
      const pagination = element('div', 'pagination');
      pagination.append(element('span', '', `Página ${page} de ${totalPages}`));
      const buttons = element('div');
      for (const [label, delta, disabled] of [['Anterior', -1, page === 1], ['Próxima', 1, page === totalPages]]) {
        const button = element('button', 'button button-secondary', label);
        button.disabled = disabled;
        button.dataset.page = String(delta);
        button.addEventListener('click', () => {
          page += delta;
          renderHistory();
          const next = $(`[data-page="${delta}"]:not(:disabled)`) ?? $('.pagination button:not(:disabled)');
          next?.focus();
        });
        buttons.append(button);
      }
      pagination.append(buttons);
      container.append(pagination);
    }
  });
}

function render() {
  renderSlots();
  renderSchedules();
  renderWithdrawals();
  renderStock();
  populateMedicationFilter();
  renderHistory();
}

function updateDates() {
  const now = new Date();
  const date = now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  $('#today').textContent = date.charAt(0).toUpperCase() + date.slice(1);
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  $('#timezone').textContent = `Fuso: ${timezone}`;
}

async function refresh() {
  if (refreshing) return;
  refreshing = true;
  $('#refresh').disabled = true;
  $('#sync-message').textContent = 'Atualizando os registros…';
  for (const selector of ['#slots-content', '#schedules-content', '#history-content', '#stock-content', '#withdrawals-content']) {
    $(selector).setAttribute('aria-busy', 'true');
  }
  const results = await Promise.allSettled(resources.map((name) => fetchResource(name, config)));
  lastAttempt = new Date();
  results.forEach((result, index) => {
    const resource = state[resources[index]];
    if (result.status === 'fulfilled') {
      resource.data = result.value;
      resource.updated = lastAttempt;
      resource.error = null;
    } else {
      resource.error = result.reason.message;
    }
  });
  refreshing = false;
  $('#refresh').disabled = false;
  const errors = resources.filter((name) => state[name].error).length;
  const connection = $('#connection');
  connection.dataset.state = errors ? 'error' : 'ok';
  connection.replaceChildren(element('span', 'status-dot'), document.createTextNode(errors === 3 ? 'Sem conexão com os dados' : errors ? 'Dados parcialmente disponíveis' : 'API conectada'));
  $('#sync-message').textContent = errors ? `Última tentativa às ${clock(lastAttempt)}. ${errors === 3 ? 'Não foi possível atualizar os dados.' : 'Algumas informações não puderam ser atualizadas.'}` : `Dados atualizados às ${clock(lastAttempt)}`;
  updateDates();
  render();
}

function navigate(focus = false) {
  const requested = window.location.hash.slice(1);
  currentView = Object.hasOwn(views, requested) ? requested : 'overview';
  const [title, description] = views[currentView];
  document.title = `${title} · AutoDose`;
  $('#page-title').textContent = title;
  $('#page-description').textContent = description;
  for (const section of document.querySelectorAll('[data-views]')) {
    section.hidden = !section.dataset.views.split(' ').includes(currentView);
  }
  for (const link of document.querySelectorAll('[data-nav]')) {
    if (link.dataset.nav === currentView) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (currentView !== 'history' && $('#filter-drawer').open) $('#filter-drawer').close();
  $('#open-filters').hidden = currentView !== 'history';
  $('#history-link').hidden = currentView === 'history';
  $('#history-title').textContent = currentView === 'history' ? 'Histórico de movimentações' : 'Movimentações recentes';
  page = 1;
  renderSchedules();
  renderHistory();
  if (focus) $('#main').focus({ preventScroll: true });
}

$('#refresh').addEventListener('click', refresh);
window.addEventListener('hashchange', () => navigate(true));
for (const button of document.querySelectorAll('[data-days]')) {
  button.addEventListener('click', () => {
    days = Number(button.dataset.days);
    for (const choice of document.querySelectorAll('[data-days]')) choice.setAttribute('aria-pressed', String(choice === button));
    renderWithdrawals();
  });
}
for (const status of [...historyStatuses, historyStatus(null)]) {
  const option = element('option', '', status.label);
  option.value = status.value;
  $('#status-filter').append(option);
}
const filterDrawer = $('#filter-drawer');
const filterForm = $('#filters');

function validateFilterDates() {
  const invalid = Boolean(filterForm.elements.start.value && filterForm.elements.end.value
    && filterForm.elements.start.value > filterForm.elements.end.value);
  $('#filter-error').hidden = !invalid;
  $('#end-filter').setAttribute('aria-invalid', String(invalid));
  return !invalid;
}

$('#open-filters').addEventListener('click', () => {
  populateMedicationFilter();
  for (const [name, value] of Object.entries(appliedFilters)) filterForm.elements[name].value = value;
  validateFilterDates();
  filterDrawer.showModal();
  document.body.classList.add('filters-open');
});
$('#close-filters').addEventListener('click', () => filterDrawer.close());
filterDrawer.addEventListener('close', () => {
  document.body.classList.toggle('filters-open', filterDrawer.open);
  if (!filterDrawer.open && currentView === 'history') $('#open-filters').focus({ preventScroll: true });
});
const outsideDrawer = (event) => {
  const bounds = filterDrawer.getBoundingClientRect();
  return event.clientX < bounds.left || event.clientX > bounds.right
    || event.clientY < bounds.top || event.clientY > bounds.bottom;
};
let backdropPressed = false;
filterDrawer.addEventListener('pointerdown', (event) => {
  backdropPressed = event.target === filterDrawer && outsideDrawer(event);
});
filterDrawer.addEventListener('click', (event) => {
  if (backdropPressed && event.target === filterDrawer && outsideDrawer(event)) filterDrawer.close();
  backdropPressed = false;
});
filterForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!validateFilterDates()) {
    $('#end-filter').focus();
    return;
  }
  appliedFilters = Object.fromEntries(new FormData(filterForm));
  const count = Object.values(appliedFilters).filter(Boolean).length;
  $('#filter-count').textContent = String(count);
  $('#filter-count').hidden = count === 0;
  $('#open-filters').setAttribute('aria-label', count ? `Filtros, ${count} ativos` : 'Filtros');
  page = 1;
  renderHistory();
  filterDrawer.close();
});
filterForm.addEventListener('change', () => {
  if (!$('#filter-error').hidden) validateFilterDates();
});
filterForm.addEventListener('reset', () => {
  queueMicrotask(validateFilterDates);
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && (!lastAttempt || Date.now() - lastAttempt.getTime() >= config.refreshMs)) refresh();
});
setInterval(() => { if (!document.hidden) refresh(); }, config.refreshMs);
updateDates();
navigate();
refresh();
