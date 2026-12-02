export const MAX_INTEGER = 2147483647;
const integer = (value, minimum = 0) => Number.isInteger(value) && value >= minimum && value <= MAX_INTEGER;
const slotId = (value) => integer(value, 1) && value <= 3;
const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;

export const historyStatuses = Object.freeze([
  { value: 'RETIRADA_CONFIRMADA', label: 'Retirada confirmada', tone: 'success', icon: 'check' },
  { value: 'RETIRADA_NAO_CONFIRMADA', label: 'Retirada não confirmada', tone: 'error', icon: 'x' },
  { value: 'DEVOLUCAO_CONFIRMADA', label: 'Devolução confirmada', tone: 'success', icon: 'check' },
  { value: 'ACRESCIMO_DESFEITO', label: 'Acréscimo desfeito', tone: 'neutral', icon: 'undo' },
  { value: 'RETIRADA_FORA_DO_HORARIO', label: 'Retirada fora do horário', tone: 'warning', icon: 'clock' },
  { value: 'DOSE_ACIMA_DO_PREVISTO', label: 'Dose acima do previsto', tone: 'warning', icon: 'info' },
  { value: 'DOSE_ABAIXO_DO_PREVISTO', label: 'Dose abaixo do previsto', tone: 'warning', icon: 'info' },
].map(Object.freeze));

const unknownStatus = Object.freeze({ value: 'unknown', label: 'Status não informado', tone: 'neutral', icon: 'info' });
export const historyStatus = (value) => historyStatuses.find((status) => status.value === value) ?? unknownStatus;

export const isActiveSlot = (slot) => slot.slot_status !== 'INATIVO';
export const isConfiguredSlot = (slot) => slot.slot_name !== null;

function validSlot(row) {
  if (!slotId(row.id) || !integer(row.quantity)) return false;
  if (row.slot_status !== undefined && row.slot_status !== 'ATIVO' && row.slot_status !== 'INATIVO') return false;
  if (!isConfiguredSlot(row)) return !isActiveSlot(row) && row.quantity === 0;
  return typeof row.slot_name === 'string' && row.slot_name.trim().length > 0;
}

export function validateData(resource, data) {
  const validators = {
    slots: validSlot,
    schedules: (row) => integer(row.id, 1) && slotId(row.slot_id) && timePattern.test(row.scheduled_time) && integer(row.dose_quantity),
    history: (row) => integer(row.id, 1) && slotId(row.slot_id) && integer(row.quantity_removed)
      && typeof row.occurred_at === 'string' && Number.isFinite(Date.parse(row.occurred_at)),
  };
  if (!validators[resource] || !Array.isArray(data) || !data.every((row) => row && validators[resource](row))
      || new Set(data.map((row) => row.id)).size !== data.length) {
    throw new Error('A API retornou dados em um formato inesperado. Tente atualizar novamente.');
  }
  return data;
}

export function localDateKey(value) {
  const date = new Date(value);
  const pad = (number) => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function dailyWithdrawals(history, days, now = new Date()) {
  const result = [];
  for (let offset = days - 1; offset >= 0; offset--) {
    const date = new Date(now);
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - offset);
    result.push({ date: localDateKey(date), quantity: 0 });
  }
  const buckets = new Map(result.map((row) => [row.date, row]));
  for (const row of history) {
    const bucket = buckets.get(localDateKey(row.occurred_at));
    if (bucket) bucket.quantity += row.quantity_removed;
  }
  return result;
}

export function filterHistory(history, { slot = '', status = '', start = '', end = '' } = {}) {
  return history.filter((row) => {
    const date = localDateKey(row.occurred_at);
    return (!slot || row.slot_id === Number(slot)) && (!status || historyStatus(row.status).value === status)
      && (!start || date >= start) && (!end || date <= end);
  }).sort((a, b) => Date.parse(b.occurred_at) - Date.parse(a.occurred_at) || b.id - a.id);
}

export function sortSchedules(schedules) {
  const normalize = (time) => time.length === 5 ? `${time}:00` : time;
  return [...schedules].sort((a, b) => normalize(a.scheduled_time).localeCompare(normalize(b.scheduled_time)) || a.id - b.id);
}

export const slotName = (slots, id) => slots.find((row) => row.id === id)?.slot_name ?? `Compartimento ${id}`;
export const units = (quantity) => `${quantity.toLocaleString('pt-BR')} ${quantity === 1 ? 'unidade' : 'unidades'}`;
