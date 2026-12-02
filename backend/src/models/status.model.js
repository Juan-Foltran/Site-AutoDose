import pool from '../db/conn.js';

class statusModel {
  async addSlots(name, quantity, slotStatus) {
    try {
      const query = 'INSERT INTO slots (slot_name, quantity, slot_status) VALUES ($1, $2, $3) RETURNING *';
      const values = [name, quantity, slotStatus];

      const result = await pool.query(query, values);

      return result.rows[0];
    } catch (err) {
      console.error(err);
      throw err;
    }
  }

  async searchSlots() {
    try {
      const query = 'SELECT * FROM slots';

      const result = await pool.query(query);

      return result.rows;
    } catch (err) {
      console.error(err);
      throw err;
    }
  }

  async updateSlotStatus(id, slotStatus) {
    const result = await pool.query('UPDATE slots SET slot_status = $2 WHERE id = $1 RETURNING *', [id, slotStatus]);
    return result.rows[0];
  }

  async updateSlots(id, name, quantity, slotStatus) {
    try {
      const query = 'UPDATE slots SET slot_name = $1, quantity = $2, slot_status = $3 WHERE id = $4 RETURNING *';
      const values = [name, quantity, slotStatus, id];

      const results = await pool.query(query, values);

      return results.rows[0];
    } catch (err) {
      console.error(err);
      throw err;
    }
  }
}

export default statusModel;
