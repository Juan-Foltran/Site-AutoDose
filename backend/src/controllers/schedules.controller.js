import schedulesModels from '../models/schedules.model.js';

const schedules = new schedulesModels();

function validSchedule(body) {
  return (
    typeof body?.scheduled_time === 'string' &&
    /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(body.scheduled_time) &&
    Number.isInteger(body.dose_quantity) &&
    body.dose_quantity >= 1 &&
    body.dose_quantity <= 2147483647
  );
}

class SchedulesController {
  async addSchedule(req, res) {
    const { slot_id } = req.body ?? {};

    if (!Number.isInteger(slot_id) || slot_id < 1 || slot_id > 3) {
      return res.status(400).json({ error: 'O ID do slot deve ser um inteiro entre 1 e 3.' });
    }

    if (!validSchedule(req.body)) {
      return res.status(400).json({
        error: 'Informe scheduled_time no formato HH:mm ou HH:mm:ss e dose_quantity como inteiro entre 1 e 2147483647.',
      });
    }

    try {
      const result = await schedules.addSchedule(slot_id, req.body.scheduled_time, req.body.dose_quantity);
      if (!result) {
        return res.status(404).json({ error: 'Slot não encontrado.' });
      }
      return res.status(201).json(result);
    } catch (err) {
      if (err.code === '23503') {
        return res.status(404).json({ error: 'Slot não encontrado.' });
      }

      return res.status(500).json({ error: 'Erro ao cadastrar o agendamento.' });
    }
  }

  async searchSchedules(req, res) {
    try {
      const result = await schedules.searchSchedules();
      return res.status(200).json(result);
    } catch (err) {
      return res.status(500).json({ error: 'Erro ao buscar os agendamentos.' });
    }
  }

  async deleteSchedule(req, res) {
    const id = Number(req.params.id);
    if (!/^[1-9]\d*$/.test(req.params.id) || !Number.isInteger(id) || id > 2147483647) {
      return res.status(400).json({ error: 'O ID do agendamento deve ser um numero inteiro.' });
    }

    try {
      const result = await schedules.deleteSchedule(id);
      if (!result) {
        return res.status(404).json({ error: 'Agendamento não encontrado.' });
      }

      return res.status(200).json(result);
    } catch (err) {
      return res.status(500).json({ error: 'Erro ao deletar o agendamento.' });
    }
  }

  async updateSchedule(req, res) {
    const id = Number(req.params.id);
    if (!/^[1-9]\d*$/.test(req.params.id) || !Number.isInteger(id) || id > 2147483647) {
      return res.status(400).json({ error: 'O ID do agendamento deve ser um inteiro entre 1 e 2147483647.' });
    }

    if (!validSchedule(req.body)) {
      return res.status(400).json({
        error: 'Informe scheduled_time no formato HH:mm ou HH:mm:ss e dose_quantity como inteiro entre 0 e 2147483647.',
      });
    }

    try {
      const result = await schedules.updateSchedule(id, req.body.scheduled_time, req.body.dose_quantity);
      if (!result) {
        return res.status(404).json({ error: 'Agendamento não encontrado.' });
      }

      return res.status(200).json(result);
    } catch (err) {
      return res.status(500).json({ error: 'Erro ao atualizar o agendamento.' });
    }
  }
}

export default new SchedulesController();
