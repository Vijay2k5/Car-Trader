import {pool} from '../config/postgres.js'
export const  AppointmentInspection = async (req, res) => {
    const { appointment_id, feedback_text, rating, helped_in_deal } = req.body;
    const user_id = req.user.id;
    if (!appointment_id || !feedback_text || !rating || !helped_in_deal) {
        return res.status(400).json({message: "Please fill all the fields"});
    }
    const client = await pool.connect();

    try{
      // Step 1: Validate Appointment Status
      const appointmentResult = await client.query(
        `SELECT * 
             FROM appointments 
             WHERE appointment_id = $1 
               AND buyer_status = 'completed' 
               AND seller_status = 'completed'`,
        [appointment_id]
      );
      if (appointmentResult.rowCount === 0) {
        return res
          .status(400)
          .json({ error: "Feedback cannot be accepted for this appointment." });
      }

      const appointment = appointmentResult.rows[0];

      // Step 2: Verify Accessing User
      if (
        user_id !== appointment.buyer_id &&
        user_id !== appointment.seller_id
      ) {
        return res.status(403).json({ error: "Access Denied." });
      }

      // Step 3: Check for Duplicate Feedback
      const feedbackResult = await client.query(
        `SELECT * 
             FROM appointment_feedback 
             WHERE appointment_id = $1 
               AND user_id = $2`,
        [appointment_id, user_id]
      );
      if (feedbackResult.rowCount > 0) {
        return res
          .status(400)
          .json({
            error: "Feedback has already been submitted for this appointment.",
          });
      }

      await client.query("BEGIN");

      // Step 4: Insert Feedback
      const isSeller = user_id === appointment.seller_id;
      const car_sold = isSeller && helped_in_deal;

      await client.query(
        `INSERT INTO appointment_feedback 
             (appointment_id, user_id, feedback_text, rating, helped_in_deal, car_sold) 
             VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          appointment_id,
          user_id,
          feedback_text,
          rating,
          helped_in_deal,
          car_sold,
        ]
      );

      // Step 5: Update Car as Sold (If Seller and Deal Was Successful)
      if (car_sold) {
        await client.query(
          `UPDATE cars 
                 SET sold = true 
                 WHERE car_id = $1`,
          [appointment.car_id]
        );
      }

      await client.query("COMMIT");
      res.status(200).json({ message: "Feedback submitted successfully." });
    }
    catch(error){
        await client.query('ROLLBACK');
        console.error("Transaction failed:", error);
        res.status(500).json({error:"Something went wrong"});
    }
    finally{
        client.release();
    }

};