import { Router } from 'express';
import * as dashboard from '../controllers/dashboardController.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/stats', asyncHandler(dashboard.getStats));
router.get('/charts', asyncHandler(dashboard.getCharts));
router.get('/overview', asyncHandler(dashboard.getOverview));

export default router;
