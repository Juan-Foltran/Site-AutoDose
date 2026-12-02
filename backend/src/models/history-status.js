export const HISTORY_STATUSES = Object.freeze([
  'RETIRADA_CONFIRMADA',
  'RETIRADA_NAO_CONFIRMADA',
  'DEVOLUCAO_CONFIRMADA',
  'ACRESCIMO_DESFEITO',
  'RETIRADA_FORA_DO_HORARIO',
  'DOSE_ACIMA_DO_PREVISTO',
  'DOSE_ABAIXO_DO_PREVISTO',
]);

export const isHistoryStatus = (status) => HISTORY_STATUSES.includes(status);

export const invalidStatusResponse = () => ({
  error: 'Informe um status válido para registrar a movimentação.',
  allowed_statuses: HISTORY_STATUSES,
});
