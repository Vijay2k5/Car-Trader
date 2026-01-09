import db from '../config/db.js';   
import {pool} from '../config/postgres.js';
export const checkUserRoleAndLockedStatus = async (req, res, next) => {
    const  userId  = req.user.id;
    const { appointmentId } = req.params;
  
    try {
      const result = await pool.query(
        `
      SELECT buyer_id, seller_id, buyer_locked_status, seller_locked_status 
      FROM appointments 
      WHERE appointment_id = $1
      `,
        [appointmentId]
      );

      const appointment = result.rows[0]; // Access the first result.

      if (!appointment) {
        return res.status(404).json({ message: "Appointment not found" });
      }

      const { buyer_id, seller_id, buyer_locked_status, seller_locked_status } =
        appointment;

      if (userId === buyer_id) {
        req.userRole = "buyer";
        if (buyer_locked_status) {
          return res
            .status(403)
            .json({
              message: "Buyer modifications are locked for this appointment.",
            });
        }
      } else if (userId === seller_id) {
        req.userRole = "seller";
        if (seller_locked_status) {
          return res
            .status(403)
            .json({
              message: "Seller modifications are locked for this appointment.",
            });
        }
      } else {
        return res
          .status(403)
          .json({
            message: "You do not have permission to access this appointment.",
          });
      }

      next(); // Proceed to the next middleware if checks pass
    } catch (error) {
      console.error(
        "Error verifying user role or locked status:",
        error.message
      );
      res.status(500).json({
          message: "Server error verifying user role or locked status.",
        });
    }
};

export default checkUserRoleAndLockedStatus;

//this file migrated to postgresql
