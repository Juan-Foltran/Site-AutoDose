import statusModel from '../models/status.model.js';

const slots = new statusModel();

function readSlot(body, { allowStatusOnly = false } = {}) {
  const { name, quantity, slot_status = 'ATIVO' } = body ?? {};
  const trimmedName = typeof name === 'string' ? name.trim() : name;

  if (slot_status !== 'ATIVO' && slot_status !== 'INATIVO') {
    return { error: 'Informe slot_status como ATIVO ou INATIVO.' };
  }

  if (slot_status === 'INATIVO') {
    if ((trimmedName != null && trimmedName !== '') || (quantity !== undefined && quantity !== 0)) {
      return {
        error: allowStatusOnly
          ? 'Para desativar um slot, envie apenas slot_status com valor INATIVO.'
          : 'Um slot cadastrado como INATIVO deve estar sem nome e com quantidade zero.',
      };
    }
    return { name: null, quantity: 0, slotStatus: slot_status };
  }

  if (allowStatusOnly && body?.slot_status === 'ATIVO' && name === undefined && quantity === undefined) {
    return { slotStatus: slot_status };
  }

  if (typeof trimmedName !== 'string' || trimmedName.length < 1 || trimmedName.length > 100 ||
      !Number.isInteger(quantity) || quantity < 0 || quantity > 2147483647) {
    return { error: 'Informe name com 1 a 100 caracteres e quantity como inteiro entre 0 e 2147483647.' };
  }

  return { name: trimmedName, quantity, slotStatus: slot_status };
}

class SlotController {
  async addSlots(req, res) {
    const { name, quantity, slotStatus, error } = readSlot(req.body);
    if (error) return res.status(400).json({ error });

    try {
      const slot = await slots.addSlots(name, quantity, slotStatus);
      return res.status(201).json(slot);
    } catch (err) {
      if (err.code === '23514' && err.constraint === 'check_limit_id') {
        return res.status(409).json({ error: 'O limite de 3 slots foi atingido.' });
      }

      return res.status(500).json({ error: 'Erro ao cadastrar o slot.' });
    }
  }

  async searchSlots(req, res) {
    try {
      const result = await slots.searchSlots();
      return res.status(200).json(result);
    } catch (err) {
      return res.status(500).json({ error: 'Erro ao buscar os slots.' });
    }
  }

  async updateSlots(req, res) {
    if (!/^[1-3]$/.test(req.params.id)) {
      return res.status(400).json({ error: 'O ID do slot deve ser um inteiro entre 1 e 3.' });
    }

    const { name, quantity, slotStatus, error } = readSlot(req.body, { allowStatusOnly: true });
    if (error) return res.status(400).json({ error });

    try {
      const id = Number(req.params.id);
      const slot = slotStatus === 'INATIVO' || name === undefined
        ? await slots.updateSlotStatus(id, slotStatus)
        : await slots.updateSlots(id, name, quantity, slotStatus);

      if (!slot) {
        return res.status(404).json({ error: 'Slot não encontrado.' });
      }

      return res.status(200).json(slot);
    } catch (err) {
      if (slotStatus === 'ATIVO' && err.code === '23514' && err.constraint === 'check_slot_configuration') {
        return res.status(409).json({ error: 'Informe name e quantity para ativar um slot sem medicamento cadastrado.' });
      }

      return res.status(500).json({ error: 'Erro ao atualizar o slot.' });
    }
  }
}

export default new SlotController();
