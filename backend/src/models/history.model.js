import pool from '../db/conn.js';
import { isHistoryStatus } from './history-status.js';

class historyModel {
  async addHistory(slot_id, quantity_removed, status, event_id) {
    if (!isHistoryStatus(status)) {
      throw Object.assign(new Error('Status de movimentação inválido.'), { code: 'INVALID_STATUS' });
    }

    const client = await pool.connect();
    let transactionStarted = false;
    let releaseError;

    try {
      await client.query('BEGIN');
      transactionStarted = true;

      const history = await client.query(
        'INSERT INTO history (slot_id, quantity_removed, status, event_id) VALUES ($1, $2, $3, $4) RETURNING *',
        [slot_id, quantity_removed, status, event_id],
      );

      const result = await client.query(
        "SELECT quantity FROM slots WHERE id = $1 AND slot_status = 'ATIVO' FOR NO KEY UPDATE",
        [slot_id],
      );
      const slot = result.rows[0];

      if (!slot) {
        throw Object.assign(new Error('Slot não encontrado.'), { code: 'SLOT_NOT_FOUND' });
      }

      if (slot.quantity < quantity_removed) {
        throw Object.assign(new Error('Quantidade insuficiente no slot.'), { code: 'INSUFFICIENT_STOCK' });
      }

      await client.query('UPDATE slots SET quantity = quantity - $1 WHERE id = $2', [quantity_removed, slot_id]);

      await client.query('COMMIT');
      return history.rows[0];
    } catch (err) {
      if (transactionStarted) {
        try {
          await client.query('ROLLBACK');
        } catch (rollbackError) {
          releaseError = rollbackError;
        }
      } else {
        releaseError = err;
      }
      throw err;
    } finally {
      client.release(releaseError);
    }
  }

  async searchHistory() {
    try {
      const query = 'SELECT * FROM history';

      const result = await pool.query(query);

      return result.rows;
    } catch (err) {
      console.error(err);
      throw err;
    }
  }
}

export default historyModel;
