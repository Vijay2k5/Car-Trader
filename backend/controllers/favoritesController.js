import express from 'express';
import db from '../config/db.js';
import dotenv from 'dotenv';
import {pool} from '../config/postgres.js';
dotenv.config();
export const addFavorites = async (req, res) => {
    const { userId, carId } = req.body;
    try {
      const result = await pool.query(
        "INSERT INTO favorites (user_id, car_id) VALUES ($1, $2)",
        [userId, carId]
      );

      if (result.rowCount > 0) {
        // Check if at least one row was inserted
        return res.status(200).send("Added to favorites");
      } else {
        // Handle cases where no row was inserted (though unlikely with INSERT)
        return res.status(400).send("Failed to add to favorites");
      }
    } catch (error) {
      console.error("Error adding to favorites:", error.message);

      // Handle unique constraint violation
      if (error.code === "23505") {
        return res.status(409).send("Favorite already exists");
      }

      return res.status(500).send("An error occurred while adding to favorites");
    }
};

export const removeFavorites = async (req, res) => {
    const { userId, carId } = req.body;
   try {
     const result = await pool.query(
       "DELETE FROM favorites WHERE user_id = $1 AND car_id = $2",
       [userId, carId]
     );

     if (result.rowCount > 0) {
       // Check if any row was deleted
       return res.status(200).send("Removed from favorites");
     } else {
       // If no rows were deleted, it means the favorite wasn't found
       return res.status(404).send("Favorite not found");
     }
   } catch (error) {
     console.error("Error removing from favorites:", error.message);
     return res
       .status(500)
       .send("An error occurred while removing from favorites");
   }
};

export const getAllFavorites = async (req, res) => {
    const { userId } = req.params;
    try {
      const result = await pool.query(
        `
      SELECT c.*, ci.image_path AS thumbnail
      FROM cars c
      JOIN favorites f ON c.car_id = f.car_id
      LEFT JOIN carImages ci ON ci.car_id = c.car_id AND ci.order = 0
      WHERE f.user_id = $1
      `,
        [userId]
      );

      const favorites = result.rows; // `rows` contains the query results.

      if (favorites.length === 0) {
        return res.status(200).json({ message: "No favorite cars found" });
      }

      res.status(200).json(favorites);
    } catch (error) {
      console.error("Error fetching favorites:", error.message);
      return res.status(500).send("An error occurred while fetching favorites");
    }
};

export  default {addFavorites,removeFavorites,getAllFavorites};

//this file is migrated to postgresql 