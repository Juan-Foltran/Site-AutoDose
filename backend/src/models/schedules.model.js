import pool from '../db/conn.js';

class schedulesModels {
  async addSchedule(slot_id, scheduled_time, dose_quantity) {
    try {
      const query = `
        INSERT INTO schedules (slot_id, scheduled_time, dose_quantity)
        SELECT id, $2::time, $3::integer
        FROM slots WHERE id = $1 AND slot_status = 'ATIVO'
        RETURNING *`;
      const values = [slot_id, scheduled_time, dose_quantity];

      const result = await pool.query(query, values);

      return result.rows[0];
    } catch (err) {
      console.error(err);
      throw err;
    }
  }

  async updateSchedule(id, scheduled_time, dose_quantity) {
    try {
      const query = 'UPDATE schedules SET scheduled_time = $1, dose_quantity = $2 WHERE id = $3 RETURNING *';
      const values = [scheduled_time, dose_quantity, id];

      const result = await pool.query(query, values);

      return result.rows[0];
    } catch (err) {
      console.error(err);
      throw err;
    }
  }

  async deleteSchedule(id) {
    try {
      const query = 'DELETE FROM schedules WHERE id = $1 RETURNING *';
      const values = [id];

      const result = await pool.query(query, values);

      return result.rows[0];
    } catch (err) {
      console.error(err);
      throw err;
    }
  }

  async searchSchedules() {
    try {
      const query = 'SELECT * FROM schedules';

      const result = await pool.query(query);

      return result.rows;
    } catch (err) {
      console.error(err);
      throw err;
    }
  }
}

export default schedulesModels;
