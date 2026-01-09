import express from 'express';
import dotenv from 'dotenv';
import {
    initiateAppointment,
    confirmAppointment,
    cancelAppointment,
    rescheduleAppointment
}
     from '../controllers/appointmentController.js';
import { checkUserRoleAndLockedStatus } from '../middleware/checkUserRoleAndLockedStatus.js';
dotenv.config();
const router = express.Router();

router.post('/initiate', initiateAppointment);
router.put('/:appointmentId/confirm', checkUserRoleAndLockedStatus, confirmAppointment);
router.put('/:appointmentId/cancel', checkUserRoleAndLockedStatus, cancelAppointment);
router.put('/:appointmentId/reschedule', checkUserRoleAndLockedStatus, rescheduleAppointment);

export default router;
//this file migrated to postgresql