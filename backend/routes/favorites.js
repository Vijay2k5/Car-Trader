import express from 'express';
import dotenv from 'dotenv';
import {addFavorites,removeFavorites,getAllFavorites} from '../controllers/favoritesController.js';

dotenv.config();
const router = express.Router();

router.post('/add',addFavorites);
router.delete('/remove',removeFavorites);
router.get('/:userId',getAllFavorites);

export default router;
//this file migrated to postgresql