import express from 'express';
import db from '../config/db.js';
import dotenv from 'dotenv';
import {pool} from '../config/postgres.js';
import { sendAppointmentEmail, sendConfirmationEmail,sendCancellationEmail, sendReschedulingEmail } from '../src/emailService.js';
dotenv.config();

export const initiateAppointment = async (req, res) => {
    const { buyer_id, seller_id, car_id,location, date, time } = req.body;

    try {
        //checking whether the appointment already exists.
        const { rows: existingAppointment } = await pool.query(
          `SELECT * FROM appointments 
     WHERE buyer_id = $1 AND seller_id = $2 AND car_id = $3 
     AND NOT (buyer_status = 'cancelled' AND seller_status = 'cancelled')`,
          [buyer_id, seller_id, car_id]
        );

        // If an appointment exists, return a response indicating so.
        if (existingAppointment.length > 0) {
          return res
            .status(400)
            .json({
              message:
                "An appointment already exists for this car between this buyer and seller.",
            });
        }
            const {rows:image} = await pool.query('SELECT image_path FROM carimages WHERE car_id = $1 AND "order" = 0', [car_id]);

            if (image.length === 0) {
                return res.status(404).json({ message: "Thumbnail image not found for the car." });
            }

            const thumbnail_image_url = image[0].image_path;
        //initiating appointment in database.
        const { rows:result } = await pool.query(
          `INSERT INTO appointments 
    (buyer_id, seller_id, car_id, location, date, time, status, buyer_status, seller_status, 
     buyer_locked_status, seller_locked_status, last_updated_by, thumbnail_image_url) 
     VALUES ($1, $2, $3, $4, $5, $6, 'requested', 'requested', 'initiated', FALSE, FALSE, 'buyer', $7)
     RETURNING appointment_id`,
          [
            buyer_id,
            seller_id,
            car_id,
            location,
            date,
            time,
            thumbnail_image_url,
          ]
        );

        // The inserted appointment_id will be in rows[0].appointment_id
        const appointmentId = result[0].appointment_id;

                const { rows } = await pool.query(
                  `SELECT 
        buyer."firstName" AS "buyerFirstName", 
        buyer."secondName" AS "buyerSecondName", 
        buyer.email AS "buyerEmail", 
        seller."firstName" AS "sellerFirstName", 
        seller."secondName" AS "sellerSecondName", 
        seller.email AS "sellerEmail",  
        car.name AS "carName"
     FROM 
        appointments 
     JOIN users AS buyer ON appointments.buyer_id = buyer.id 
     JOIN users AS seller ON appointments.seller_id = seller.id 
     JOIN cars AS car ON appointments.car_id = car.car_id  
     WHERE 
        appointments.appointment_id = $1`,
                  [appointmentId]
                );

                const details = rows[0]; // Extract the first row from the result
                if (!details || details.length === 0) {
                  return res
                    .status(404)
                    .json({ message: "Appointment not found." });
                }

            //  email details
            const buyerEmail = details.buyerEmail;
            const buyerName = `${details.buyerFirstName} ${details.buyerSecondName}`;
            const sellerEmail = details.sellerEmail;
            const sellerName = `${details.sellerFirstName} ${details.sellerSecondName}`;
            const carName = details.carName;
            // Send appointment request email to the seller
        sendAppointmentEmail(sellerEmail, sellerName, carName,buyerName);
             
        res.status(201).json({ message: 'Appointment initiated', appointmentId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error initiating appointment' });
    }
};

export const confirmAppointment = async (req, res) => {
    const { appointmentId } = req.params;

    const userId = req.user.id; 
   // console.log(` userid :${userId}`);
   // console.log(req);
    try {
        // Retrieve the appointment row based on appointmentId
        const {rows:appointments} = await pool.query(
            `SELECT buyer_id, seller_id, car_id,buyer_status, seller_status 
             FROM appointments 
             WHERE appointment_id = $1`,
            [appointmentId]
        );
           
        if (!appointments || appointments.length === 0) {
            return res.status(404).json({ message: 'Appointment not found.' });
        }
        const appointment = appointments[0];
        console.log(appointment);
        console.log(appointment.seller_id);
        console.log(appointment.buyer_id);
        // Check if the logged-in user is the seller or the buyer
        if (userId == appointment.seller_id) {
            // User is the seller and can confirm the appointment
            await pool.query(
                `UPDATE appointments 
                 SET seller_status = 'confirmed', seller_locked_status = true, 
                     buyer_status = 'confirmed', buyer_locked_status = true 
                 WHERE appointment_id = $1`,
                [appointmentId]
            );
            
            const { rows: details } = await pool.query(
              `SELECT 
        buyer."firstName" AS "buyerFirstName", 
        buyer."secondName" AS "buyerSecondName", 
        buyer.email AS "buyerEmail", 
        seller."firstName" AS "sellerFirstName", 
        seller."secondName" AS "sellerSecondName", 
        seller.email AS "sellerEmail",  
        car.name AS "carName" 
     FROM 
        appointments 
     JOIN users AS buyer ON appointments.buyer_id = buyer.id 
     JOIN users AS seller ON appointments.seller_id = seller.id 
     JOIN cars AS car ON appointments.car_id = car.car_id  
     WHERE 
        appointments.appointment_id = $1`,
              [appointmentId]
            );

            if (!details || details.length === 0) {
              return res
                .status(404)
                .json({ message: "Appointment not found." });
            }

            //  email details
            const buyerEmail = details[0].buyerEmail;
            const buyerName = `${details[0].buyerFirstName} ${details[0].buyerSecondName}`;
            const sellerEmail = details[0].sellerEmail;
            const sellerName = `${details[0].sellerFirstName} ${details[0].sellerSecondName}`;
            const carName = details[0].carName;
            //email confirmation to buyer.
            console.log(buyerEmail);
            console.log(buyerName);
            console.log(carName);
            console.log(sellerName);
            sendConfirmationEmail(buyerEmail, buyerName, carName, sellerName);
            res.json({ message: 'Appointment confirmed successfully by seller.' });

        } else if (userId == appointment.buyer_id) {
            // User is the buyer; check if they can confirm after a reschedule
            if (appointment.buyer_status === 'rescheduled' && appointment.seller_status === 'rescheduled') {
                await pool.query(
                    `UPDATE appointments 
                     SET buyer_status = 'confirmed', buyer_locked_status = true, 
                         seller_status = 'confirmed', seller_locked_status = true 
                     WHERE appointment_id = $1`,
                    [appointmentId]
                );
                
                //confirmation email to seller
                const { rows: details } = await pool.query(
                  `SELECT 
        buyer."firstName" AS "buyerFirstName", 
        buyer."secondName" AS "buyerSecondName", 
        buyer.email AS "buyerEmail", 
        seller."firstName" AS "sellerFirstName", 
        seller."secondName" AS "sellerSecondName", 
        seller.email AS "sellerEmail",  
        car.name AS "carName" 
     FROM 
        appointments 
     JOIN users AS buyer ON appointments.buyer_id = buyer.id 
     JOIN users AS seller ON appointments.seller_id = seller.id 
     JOIN cars AS car ON appointments.car_id = car.car_id  
     WHERE 
        appointments.appointment_id = $1`,
                  [appointmentId]
                );

                if (!details || details.length === 0) {
                  return res
                    .status(404)
                    .json({ message: "Appointment not found." });
                }

                //  email details
                const buyerEmail = details[0].buyerEmail;
                const buyerName = `${details[0].buyerFirstName} ${details[0].buyerSecondName}`;
                const sellerEmail = details[0].sellerEmail;
                const sellerName = `${details[0].sellerFirstName} ${details[0].sellerSecondName}`;
                const carName = details[0].carName;
                console.log(sellerEmail);
                console.log(sellerName);
                console.log(carName);
                console.log(buyerName);
                // Send confirmation email to the seller
                sendConfirmationEmail(sellerEmail, sellerName, carName, buyerName);

                res.json({ message: 'Appointment confirmed successfully by buyer.' });
            } else {
                res.status(400).json({ message: 'Appointment is not in a rescheduled state for buyer confirmation.' });
            }

        } else {
            res.status(403).json({ message: 'Unauthorized user for confirming appointment.' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error confirming appointment' });
    }
};

export const cancelAppointment = async (req, res) => {
    const { appointmentId } = req.params;
    console.log(req.userRole);
    try {
        await pool.query(
            `UPDATE appointments 
             SET buyer_status = 'cancelled', buyer_locked_status = true, 
                 seller_status = 'cancelled', seller_locked_status = true 
             WHERE appointment_id = $1`,
            [appointmentId]
        );

        const { rows: details } = await pool.query(
          `SELECT 
        buyer."firstName" AS "buyerFirstName", 
        buyer."secondName" AS "buyerSecondName", 
        buyer.email AS "buyerEmail", 
        seller."firstName" AS "sellerFirstName", 
        seller."secondName" AS "sellerSecondName", 
        seller.email AS "sellerEmail",  
        car.name AS "carName" 
     FROM 
        appointments 
     JOIN users AS buyer ON appointments.buyer_id = buyer.id 
     JOIN users AS seller ON appointments.seller_id = seller.id 
     JOIN cars AS car ON appointments.car_id = car.car_id  
     WHERE 
        appointments.appointment_id = $1`,
          [appointmentId]
        );

        if (!details || details.length === 0) {
          return res.status(404).json({ message: "Appointment not found." });
        }

        //  email details
        const buyerEmail = details[0].buyerEmail;
        const buyerName = `${details[0].buyerFirstName} ${details[0].buyerSecondName}`;
        const sellerEmail = details[0].sellerEmail;
        const sellerName = `${details[0].sellerFirstName} ${details[0].sellerSecondName}`;
        const carName = details[0].carName;
        // Send cancellation email to both buyer and seller
        sendCancellationEmail(buyerEmail, buyerName, carName,sellerName);
        sendCancellationEmail(sellerEmail, sellerName, carName,buyerName);

        res.json({ message: 'Appointment canceled successfully.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error canceling appointment' });
    }
};

export const rescheduleAppointment = async (req, res) => {
    const { appointmentId } = req.params;
    const { newLocation, newDate, newTime } = req.body;
    const userId = req.user.id; // Assuming req.user contains authenticated user info
    console.log(` userid :${userId}`);
    try {
        // Retrieve the appointment to check the seller ID
        const {rows: appointmentRow} = await pool.query(
            `SELECT seller_id 
             FROM appointments 
             WHERE appointment_id = $1`,
            [appointmentId]
        );
        const appointment = appointmentRow[0]; 
        if (!appointment) {
            return res.status(404).json({ message: 'Appointment not found.' });
        }

        // Verify that the logged-in user is the seller
        if (userId !== appointment.seller_id) {
            return res.status(403).json({ message: 'Unauthorized: Only the seller can reschedule the appointment.' });
        }
        
        // Proceed with the reschedule update
        await pool.query( 
          `UPDATE appointments  
     SET location = $1, date = $2, time = $3, 
         buyer_status = 'rescheduled', buyer_locked_status = false, 
         seller_status = 'rescheduled', seller_locked_status = true 
     WHERE appointment_id = $4`,
          [newLocation, newDate, newTime, appointmentId]
        );


       const { rows: details } = await pool.query(
         `SELECT 
        buyer."firstName" AS buyerFirstName, 
        buyer."secondName" AS buyerSecondName, 
        buyer.email AS buyerEmail, 
        seller."firstName" AS sellerFirstName, 
        seller."secondName" AS sellerSecondName, 
        seller.email AS sellerEmail,  
        car.name AS carName 
     FROM 
        appointments 
     JOIN users AS buyer ON appointments.buyer_id = buyer.id 
     JOIN users AS seller ON appointments.seller_id = seller.id 
     JOIN cars AS car ON appointments.car_id = car.car_id  
     WHERE 
        appointments.appointment_id = $1`,
         [appointmentId]
       );
    
        
        if (!details || details.length === 0) {
            return res.status(404).json({ message: 'Appointment not found.' });
        }
    
        //  email details
        const buyerEmail = details.buyerEmail;
        const buyerName = `${details.buyerFirstName} ${details.buyerSecondName}`;
        const sellerEmail = details.sellerEmail;
        const sellerName = `${details.sellerFirstName} ${details.sellerSecondName}`;
        const carName = details.carName;

        // Send rescheduling email to the buyer
        sendReschedulingEmail(buyerEmail, buyerName, carName, sellerName,newDate, newTime);

        res.json({ message: 'Appointment rescheduled successfully.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error rescheduling appointment' });
    }
};

export default { initiateAppointment, confirmAppointment, cancelAppointment, rescheduleAppointment };

//this file migrated to postgresql