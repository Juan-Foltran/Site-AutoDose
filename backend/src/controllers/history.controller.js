import historyModel from '../models/history.model.js';
import { isHistoryStatus, invalidStatusResponse } from '../models/history-status.js';

const history = new historyModel();
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

class HistoryController {
  async addHistory(req, res) {
    const { slot_id, quantity_removed, status, event_id } = req.body ?? {};

    if (!isHistoryStatus(status)) {
      return res.status(400).json(invalidStatusResponse());
    }

    if (!Number.isInteger(slot_id) || slot_id < 1 || slot_id > 3) {
      return res.status(400).json({ error: 'O ID do slot deve ser um inteiro entre 1 e 3.' });
    }

    if (!Number.isInteger(quantity_removed) || quantity_removed < 0 || quantity_removed > 2147483647) {
      return res.status(400).json({ error: 'Informe quantity_removed como inteiro entre 1 e 2147483647.' });
    }

    if (typeof event_id !== 'string' || !uuidPattern.test(event_id)) {
      return res.status(400).json({ error: 'Informe event_id como um UUID válido.' });
    }

    try {
      const result = await history.addHistory(slot_id, quantity_removed, status, event_id);
      return res.status(201).json(result);
    } catch (err) {
      if (err.code === 'INVALID_STATUS') {
        return res.status(400).json(invalidStatusResponse());
      }

      if (err.code === 'SLOT_NOT_FOUND' || (err.code === '23503' && err.constraint === 'history_slot_id_fkey')) {
        return res.status(404).json({ error: 'Slot não encontrado.' });
      }

      if (err.code === '23505' && err.constraint === 'history_event_id_key') {
        return res.status(409).json({ error: 'event_id já registrado' });
      }

      if (err.code === 'INSUFFICIENT_STOCK') {
        return res.status(409).json({ error: 'Quantidade insuficiente no slot.' });
      }

      console.error(err);
      return res.status(500).json({ error: 'Erro ao registrar a movimentação.' });
    }
  }

  async searchHistory(req, res) {
    try {
      const result = await history.searchHistory();
      return res.status(200).json(result);
    } catch (err) {
      return res.status(500).json({ error: 'Erro ao buscar o histórico.' });
    }
  }
}

export default new HistoryController();
