import express from 'express';
import dotenv from 'dotenv';
//import {pool} from '../config/postgres.js';
import multer from 'multer';
import {
  initiateInspection,
  confirmInspection,
  cancelInspection,
  assignInspection,
  submitInspectionFeedback,
  selectMechanic,
} from "../controllers/inspectionController.js";
import { buyerSellerAuth} from '../middleware/buyerSeller.js';
dotenv.config();
import {
  verifyToken,
  protectRoute,
  blockToken,
} from "../routes/authenticate.js";
const router = new express.Router();

const upload = multer({dest:"temp/"});

//initiate inspection
router.post('/add',protectRoute('user'),buyerSellerAuth('buyer'),initiateInspection);
router.put('/:inspection_id/confirm',protectRoute('user'),buyerSellerAuth('seller'),confirmInspection);
router.put('/:inspection_id/cancel',protectRoute('user'),buyerSellerAuth('seller'),cancelInspection);
router.get('/:inspection_id/mechanic',protectRoute('admin'),selectMechanic);
router.put('/:inspection_id/assign',protectRoute('admin'),assignInspection);
router.put("/:inspection_id/feedback",protectRoute("mechanic"),upload.array('images',10),submitInspectionFeedback);

export default router;