import express from 'express';
import {pool} from '../config/postgres.js';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { buyerSellerAuth} from '../middleware/buyerSeller.js';
import dotenv from 'dotenv';
import {
  sendInspectionCompletionEmail,
  sendMechanicDetailsToBuyerAndSeller,
  sendMechanicAssignmentEmail,
  sendInspectionCancellationEmail,
  sendInspectionConfirmationEmail,
  sendInspectionMail
} from "../src/emailService.js";

dotenv.config();
export const initiateInspection = async (req, res) => {
    const {car_id, buyer_id, seller_id,inspection_status} = req.body;
    if (!car_id || !buyer_id || !seller_id) {
        return res.status(400).json({
            message: "Missing required fields: car_id, buyer_id, or seller_id.",
        });
    }
    try{
        const {rows : result} = await pool.query("SELECT * FROM inspection WHERE car_id= $1 AND buyer_id = $2 AND inspection_status NOT IN ('cancelled','completed')", [car_id,buyer_id]);
        if(result.length > 0){
            return res.status(400).json({
                message: "Inspection already exists for this car.",
            });
        }
      
         const { rows: newInspection } = await pool.query(
           "INSERT INTO inspection (car_id, buyer_id, seller_id, inspection_status) VALUES ($1, $2, $3, $4) RETURNING *",
           [car_id, buyer_id, seller_id, "initiated"]
         );


         const query = `
    SELECT 
        seller."firstName" AS "sellerFirstName", 
        seller."secondName" AS "sellerSecondName", 
        seller.email AS "sellerEmail",
        buyer."firstName" AS "buyerFirstName", 
        buyer."secondName" AS "buyerSecondName", 
        cars.name AS "carName"
    FROM 
        users AS seller
    JOIN 
        users AS buyer ON buyer.id = $2
    JOIN 
        cars ON cars.car_id = $3
    WHERE 
        seller.id = $1;
`;
         //sending mail to seller for inspection initiation
         const { rows } = await pool.query(query, [
           seller_id,
           buyer_id,
           car_id,
         ]);

const {
  sellerFirstName,
  sellerSecondName,
  sellerEmail,
  buyerFirstName,
  buyerSecondName,
  carName,
} = rows[0];

// Format names
const sellerName = `${sellerFirstName} ${sellerSecondName}`;
const buyerName = `${buyerFirstName} ${buyerSecondName}`;

// Send inspection email
          sendInspectionMail(sellerEmail, sellerName, carName, buyerName);

         // Return the newly created inspection as a response
         return res.status(201).json({
           message: "Inspection successfully initiated.",
           inspection: newInspection[0],
         });

    }

    catch(error){
        console.log(error);
        return res.status(500).json({
            message: "Error! while initiating inspection.",
        });
    }
  //checking whether the inspection already exists;
  
};

export const confirmInspection = async (req, res) => {
  const {inspection_id} = req.params;
  const {car_id,buyer_id,seller_id,time,date,location,city}= req.body;  
  if(!car_id || !buyer_id || !seller_id || !time || !date || !location || !city){
      return res.status(400).json({
          message: "Missing input fields. Please provide all the required fields.",
      });
  }
  let client;
  try{
    client = await pool.connect();
   console.log(inspection_id, seller_id);
    const {rows: existingInspection} = await client.query(
      "SELECT * FROM inspection WHERE inspection_id = $1 AND seller_id = $2 AND inspection_status = 'initiated' AND locked_status = false", 
      [inspection_id, seller_id]);  
    if(existingInspection.length ===0){
      throw {
        status :400,
        message:"Action cannot be performed. Inspection is either not in the initiated state or already locked."
          };
    }

    await client.query("BEGIN");

    const {rows: updatedInspection} = await client.query("UPDATE inspection SET inspection_status = $1, time = $2, date = $3, location = $4, city = $5, locked_status = TRUE WHERE inspection_id = $6 RETURNING *", ["confirmed", time, date, location, city, inspection_id]);
    
     await client.query("COMMIT");


    // Send confirmation email to buyer 
      const query = `
    SELECT 
        buyer.email AS "buyerEmail",
        buyer."firstName" AS "buyerFirstName", 
        buyer."secondName" AS "buyerSecondName",
        cars.name AS "carName",
        seller."firstName" AS "sellerFirstName", 
        seller."secondName" AS "sellerSecondName"
    FROM 
        users AS buyer
    JOIN 
        cars ON cars.car_id = $2
    JOIN 
        users AS seller ON seller.id = $3
    WHERE 
        buyer.id = $1;
`;

const { rows } = await client.query(query, [buyer_id, car_id, seller_id]);

      const {
        buyerEmail,
        buyerFirstName,
        buyerSecondName,
        carName,
        sellerFirstName,
        sellerSecondName,
      } = rows[0];

      // Format names
      const buyerName = `${buyerFirstName} ${buyerSecondName}`;
      const sellerName = `${sellerFirstName} ${sellerSecondName}`;

      // Send email
      sendInspectionConfirmationEmail(
        buyerEmail,
        buyerName,
        carName,
        sellerName,
        location,
        time,
        date
      );

    return res.status(200).json({
      message: "Inspection successfully confirmed.",
      inspection: updatedInspection[0], 
    });
   
  }
  catch(error){
    if(client){
      await client.query("ROLLBACK");
    }
    if(error.status === 400){
      return res.status(error.status).json({
        message: error.message,
      });
    }
    console.log("Error confirming inspection:", error.message || error);
    return res.status(500).json({
      message:"internal srever error"
    })
  }
  finally{
    if(client){
      client.release();
    }
  }
};

export const cancelInspection = async (req, res) => {    
    const {inspection_id} = req.params;
    const {buyer_id,seller_id}= req.body;
    try{

        // Check if the inspection exists and is in the initiated state and not locked
        const { rows: existingInspection } = await pool.query(
          "SELECT * FROM inspection WHERE inspection_id = $1 AND seller_id = $2 AND inspection_status = 'initiated' AND locked_status = false",
          [inspection_id, seller_id]
        );

        if (existingInspection.length === 0) {
          return res.status(400).json({
            message:
              "Action cannot be performed. Inspection is either not in the initiated state or already locked.",
          });
        }

//updating the inspection status to cancelled   
        const { rows: updatedInspection } = await pool.query(
          "UPDATE inspection SET inspection_status = $1,locked_status = TRUE  WHERE inspection_id = $2 RETURNING *",
          ["cancelled", inspection_id]
        );

         const query = `
    SELECT 
        buyer.email AS "buyerEmail",
        buyer."firstName" AS "buyerFirstName", 
        buyer."secondName" AS "buyerSecondName",
        cars.name AS carName,
        seller."firstName" AS "sellerFirstName", 
        seller."secondName" AS "sellerSecondName"
    FROM 
        users AS buyer
    JOIN 
        cars ON cars.car_id = $2
    JOIN 
        users AS seller ON seller.id = $3
    WHERE 
        buyer.id = $1;
`;

         const { rows } = await client.query(query, [
           buyer_id,
           car_id,
           seller_id,
         ]);

         const {
           buyerEmail,
           buyerFirstName,
           buyerSecondName,
           carName,
           sellerFirstName,
           sellerSecondName,
         } = rows[0];

         // Format names
         const buyerName = `${buyerFirstName} ${buyerSecondName}`;
         const sellerName = `${sellerFirstName} ${sellerSecondName}`;        

        // Send cancellation email to buyer
        sendInspectionCancellationEmail(buyerEmail, buyerName, carName, sellerName);

        // Return the updated inspection as a response
        return res.status(200).json({
          message: "Inspection successfully cancelled.",
          inspection: updatedInspection[0],
        });
    }
    catch(error){
        console.log(error);
        return res.status(500).json({
            message: "Error! while cancelling inspection.",
        });
    }   
};

export const assignInspection = async (req, res) => {
  const { inspection_id } = req.params;
  const { mechanic_id } = req.body;

  // Validate inputs
  if (!inspection_id || !mechanic_id) {
    return res.status(400).json({ message: "All inputs are neccessary." });
  }
  // if (!mechanic_id) {
  //   return res.status(400).json({ message: "Invalid mechanic ID." });
  // }

  let client;
  try {
    client = await pool.connect();
    await client.query("BEGIN");

    // Check if the inspection exists and is in the confirmed state
    const { rows: existingInspection } = await client.query(
      "SELECT inspection_id FROM inspection WHERE inspection_id = $1 AND mechanic_id IS NULL AND inspection_status = 'confirmed'",
      [inspection_id]
    );

    if (existingInspection.length === 0) {
      throw {
        status: 400,
        message:
          "Action cannot be performed. Inspection is not in the confirmed state or already assigned.",
      };
    }

    // Assign the inspection to the mechanic
    const { rowCount } = await client.query(
      "UPDATE inspection SET mechanic_id = $1, inspection_status = 'pending' WHERE inspection_id = $2",
      [mechanic_id, inspection_id]
    );

    if (rowCount === 0) {
      throw {
        status: 400,
        message: "Failed to assign inspection. Please try again.",
      };
    }

    await client.query("COMMIT");


    // Send email to buyer and seller with mechanic details
    const query = `
  SELECT 
    mechanic."firstName" AS "mechanicFirstName", 
    mechanic."secondName" AS "mechanicSecondName", 
    mechanic.email AS "mechanicEmail",
     mechanic.phone_number AS "mechanicPhoneNumber",
    buyer."firstName" AS "buyerFirstName",
    buyer."secondName" AS "buyerSecondName",
    buyer.email AS "buyerEmail",
    seller."firstName" AS "sellerFirstName",
    seller."secondName" AS "sellerSecondName", 
    seller.phone_number AS "sellerPhoneNumber",
    seller.email AS "sellerEmail",
    car.name AS "carName",
    inspection.location,
    inspection.date,
    inspection.time
  FROM 
    inspection
  INNER JOIN users AS mechanic ON mechanic.id = $1
  INNER JOIN cars AS car ON car.car_id = inspection.car_id
  INNER JOIN users AS buyer ON buyer.id = inspection.buyer_id
  INNER JOIN users AS seller ON seller.id = inspection.seller_id
  WHERE 
    inspection.inspection_id = $2;
`;

    const { rows } = await client.query(query, [mechanic_id, inspection_id]);

    if (rows.length === 0) {
      throw new Error("Inspection details not found.");
    }

    const {
      mechanicFirstName,
      mechanicSecondName,
      mechanicEmail,
      mechanicPhoneNumber,
      buyerFirstName,
      buyerSecondName,
      buyerEmail,
      sellerFirstName,
      sellerSecondName,
      sellerPhoneNumber,
      sellerEmail,
      carName,
      location,
      date,
      time,
    } = rows[0];

    const buyerName = `${buyerFirstName} ${buyerSecondName}`;
    const sellerName = `${sellerFirstName} ${sellerSecondName}`;
    const mechanicName = `${mechanicFirstName} ${mechanicSecondName}`;

    // Sending mail to the mechanic
    sendMechanicAssignmentEmail(
      mechanicEmail,
      mechanicName,
      buyerName,
      sellerName,
      sellerPhoneNumber,
      carName,
      location,
      date,
      time
    );

    // Send email to buyer and seller seperately
    sendMechanicDetailsToBuyerAndSeller(buyerEmail,buyerName,mechanicName,mechanicEmail,mechanicPhoneNumber,carName,location,date,time);
    sendMechanicDetailsToBuyerAndSeller(sellerEmail,sellerName,mechanicName,mechanicEmail,mechanicPhoneNumber,carName,location,date,time);

    // Return success response
    return res.status(200).json({
      message: "Inspection successfully assigned.",
    });
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK");
    }
    console.error(
      "Error during inspection assignment:",
      error.message || error
    );

    return res.status(error.status || 500).json({
      message:
        error.message || "Internal server error while assigning inspection.",
    });
  } finally {
    if (client) {
      client.release();
    }
  }
};

export const selectMechanic = async (req, res) => {
  const { inspection_id } = req.params;
  if(!inspection_id){
    return res.status(400).json({message:"Inspection ID is required."});
  }
  let client;
  try {
    client = await pool.connect();
    //checking that inspection exists & is in the confirmed state & mechanic is not assigned & locked_status is true.
    const { rows: inspection } = await client.query(
      "SELECT * FROM inspection WHERE inspection_id = $1 AND inspection_status = 'confirmed' AND mechanic_id IS NULL AND locked_status = true",
      [inspection_id]
    );
    if (inspection.length === 0) {
      return res
        .status(400)
        .json({
          message:
            "Inspection is not in the confirmed state or already assigned.",
        });
    }
    //selecting mechanic according to the inspection location(city)
    const { rows: mechanic } = await client.query(
      `
      SELECT u.id AS mechanic_id, u."firstName", u."secondName"
      FROM users u
      JOIN inspection i ON u.location = i.city
      WHERE u.role = 'mechanic' 
        AND i.inspection_id = $1
      ORDER BY random()
    `,
      [inspection_id]
    );

    if (mechanic.length === 0) {
      return res
        .status(400)
        .json({ message: "No mechanic available in the city." });
    }
    //merging first name and second name
    mechanic.map((mech) => {
      mech.mechanic_name = `${mech.firstName} ${mech.secondName}`;
      delete mech.firstName;
      delete mech.secondName;
      return mech;
    });
    //return json
    return res.status(200).json(mechanic);
  } catch (error) {
    console.error(
      "Error in selectMechanic function:",
      error.message,
      error.stack
    );
    return res.status(500).json({
      message: "An internal server error occurred while selecting a mechanic.",
    });
  } finally {
    client.release();
  }
};

export const submitInspectionFeedback = async (req, res) => {
     const { inspection_id } = req.params; 
     const {
       car_id,
       mechanic_id,
       buyer_id,
       seller_id,
       feedback_details,
       additional_notes,
     } = req.body; // Extract input fields from body

     if (
       !inspection_id ||
       !car_id ||
       !mechanic_id ||
       !buyer_id ||
       !seller_id ||
       !feedback_details ||
       !additional_notes
     ) {
       return res.status(400).json({
         message:
           "All fields are required. Please provide all necessary details.",
       });
     }

     let client;
     try {
       // Connect to the database and start a transaction
       client = await pool.connect();
       await client.query("BEGIN");

       // Check if the inspection is valid and pending
       const { rowCount: validInspection } = await client.query(
         "SELECT 1 FROM inspection WHERE inspection_id = $1 AND mechanic_id = $2 AND inspection_status = 'pending' AND feedback_id IS NULL",
         [inspection_id, mechanic_id]
       );

       if (validInspection === 0) {
         throw {
           status: 400,
           message:
             "Invalid inspection. Either it is not pending or feedback already exists.",
         };
       }

       // Proceed with feedback submission
       // Insert feedback details and retrieve feedback_id
       const { rows: feedbackResult } = await client.query(
         `INSERT INTO feedback (mechanic_id, car_id, inspection_id, buyer_id, seller_id, feedback_details, additional_notes)
             VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING feedback_id`,
         [
           mechanic_id,
           car_id,
           inspection_id,
           buyer_id,
           seller_id,
           feedback_details,
           additional_notes,
         ]
       );

       const feedback_id = feedbackResult[0].feedback_id;

       // Create a folder for the feedback images
       const feedbackDir = path.join("src/uploads/feedback", `${feedback_id}`);
       if (!fs.existsSync(feedbackDir)) {
         fs.mkdirSync(feedbackDir, { recursive: true });
       }

       // Process and store image URLs in the database
       const imagePaths = [];
       await Promise.all(
         req.files.map(async (file, fileIndex) => {
           const newPath = path.join(feedbackDir, path.basename(file.path));
           fs.renameSync(file.path, newPath);

           const imagePath = `/uploads/feedback/${feedback_id}/${path.basename(
             newPath
           )}`;
           imagePaths.push(imagePath);

           await client.query(
             `INSERT INTO feedback_images (feedback_id, car_id, image_url) VALUES ($1, $2, $3)`,
             [feedback_id, car_id, imagePath]
           );
         })
       );

       // Update the inspection status to completed and link feedback_id
       await client.query(
         "UPDATE inspection SET inspection_status = 'completed', feedback_id = $1 WHERE inspection_id = $2",
         [feedback_id, inspection_id]
       );

       // Commit the transaction
       await client.query("COMMIT");

       //send inspection completion email to buyer.
       const query = `
    SELECT 
        buyer.email AS "buyerEmail",
        buyer."firstName" AS "buyerFirstName", 
        buyer."secondName" AS "buyerSecondName",
        cars.name AS "carName"
    FROM 
        users AS buyer
    JOIN 
        cars ON cars.car_id = $2
    WHERE 
        buyer.id = $1;
`;
       const { rows } = await client.query(query, [buyer_id, car_id]);

       const { buyerEmail, buyerFirstName, buyerSecondName, carName } = rows[0];

       const buyerName = `${buyerFirstName} ${buyerSecondName}`;

       // Send email to buyer
       sendInspectionCompletionEmail(buyerEmail, buyerName, carName);

       // Return success response
       return res.status(201).json({
         message: "Feedback submitted successfully.",
         feedback_id,
         imagePaths,
       });
     } catch (error) {
       // Rollback transaction if the client is active
       if (client) {
         try {
           await client.query("ROLLBACK");
         } catch (rollbackError) {
           console.error(
             "Error during transaction rollback:",
             rollbackError.message || rollbackError
           );
         }
       }

       // Determine appropriate error message and status
       const errorMessage =
         error.status === 400
           ? error.message
           : "Internal Server Error while submitting feedback.";
       const statusCode = error.status || 500;

       console.error("Feedback Submission Error:", {
         message: error.message || error,
         stack: error.stack || "No stack trace available",
       });

       return res.status(statusCode).json({ message: errorMessage });
     } finally {
       if (client) {
         client.release();
       }
     }
    
};

//THIS FILE MIGRATED TO POSTGRESQL