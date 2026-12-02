import { Router } from 'express';
import slotController from '../controllers/slot.controller.js';
import historyController from '../controllers/history.controller.js';
import schedulesController from '../controllers/schedules.controller.js';

const routes = Router();

routes.get('/', (_req, res) => res.json({ status: 'ok' }));
routes.post('/slots', slotController.addSlots);
routes.get('/slots', slotController.searchSlots);
routes.put('/slots/:id', slotController.updateSlots);

routes.post('/history', historyController.addHistory);
routes.get('/history', historyController.searchHistory);

routes.post('/schedules', schedulesController.addSchedule);
routes.get('/schedules', schedulesController.searchSchedules);
routes.put('/schedules/:id', schedulesController.updateSchedule);
routes.delete('/schedules/:id', schedulesController.deleteSchedule);

export default routes;
