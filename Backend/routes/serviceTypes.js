import express from 'express';
import { getServiceTypes } from '../controllers/appointmentController.js';

const router = express.Router();

// GET /api/v1/service-types - Get all service types
router.get('/', getServiceTypes);

export default router;