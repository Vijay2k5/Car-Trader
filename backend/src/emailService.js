import http from 'http';
import fs from 'fs';
import formidable from 'formidable';
import url from 'url';
import nodemailer  from 'nodemailer';
import dotenv from 'dotenv';  
dotenv.config({path:'../.env'});
var transporter = nodemailer.createTransport({
   host:'smtp.gmail.com',
   port:465,
    secure:true,
    auth:{
        user:process.env.EmailSender,
        pass:process.env.EmailPass,
      
    }
});

// Function to send appointment confirmation email
export const sendAppointmentEmail = async (sellerEmail, sellerName, carName,buyerName) => {
  console.log(sellerEmail, sellerName, carName,buyerName);
    try {
        const mailOptions = {
          from: process.env.EmailSender,
          to: `${sellerEmail}`,
          subject: "Appointment Confirmation for Car Viewing",
          html: `
           <!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Appointment Confirmation</title>
    <style>
        body {
            font-family: 'Arial', sans-serif;
            background-color: #f0f4f8;
            margin: 0;
            padding: 0;
        }

        .container {
            width: 100%;
            max-width: 600px;
            margin: 40px auto;
            background-color: #fff;
            border-radius: 12px;
            box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
            overflow: hidden;
        }

        .header {
            background: linear-gradient(135deg, #007bff, #6a11cb);
            padding: 20px;
            text-align: center;
            color: #fff;
        }

        .header h1 {
            margin: 0;
            font-size: 24px;
        }

        .card {
            background-color: #ffffff;
            padding: 30px 20px;
        }

        .card h2 {
            color: #007bff;
            font-size: 22px;
            margin-bottom: 10px;
        }

        .card p {
            font-size: 16px;
            line-height: 1.6;
            color: #555;
        }

        .appointment-details {
            background-color: #f7f9fc;
            padding: 15px;
            margin: 20px 0;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
        }

        .appointment-details ul {
            list-style: none;
            padding: 0;
            margin: 0;
        }

        .appointment-details li {
            margin: 10px 0;
            font-size: 16px;
            color: #333;
        }

        .appointment-details li strong {
            font-weight: bold;
        }

        .footer {
            background-color: #f0f4f8;
            padding: 15px;
            text-align: center;
            font-size: 14px;
            color: #888;
        }

        .footer a {
            color: #007bff;
            text-decoration: none;
        }

        .footer a:hover {
            text-decoration: underline;
        }

        .login-button {
            display: block;
            width: 200px;
            margin: 20px auto;
            text-align: center;
            padding: 10px 15px;
            background-color: #007bff;
            color:rgb(255, 255, 255);
            text-decoration: none;
            font-size: 16px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }

    </style>
</head>

<body>
    <div class="container">
        <div class="header">
            <h1>Appointment Scheduled.</h1>
        </div>
        <div class="card">
            <h2>Hello, ${sellerName}!</h2>
            <p>An appointment has been scheduled for <strong>${carName}</strong> with <strong>${buyerName}</strong>.</p>
            <p>Log in to view the date, time, and details of the appointment, make sure to confirm the Appointment, and
                get prepared for the buyer’s visit.</p>
            <p>If you have any questions, feel free to contact our support team. We're here to help make the process
                smooth and easy!</p>
        </div>
       <a href="https://yourmarketplace.com/login" class="login-button" style="color: #ffffff;">Log In</a>

        <div class="footer">
            <p>&copy; 2024 Car Marketplace | <a href="https://yourmarketplace.com">Visit our Website</a></p>
        </div>
    </div>
</body>

</html>
          `,
        };

        const info = await transporter.sendMail(mailOptions);
        console.log('Appointment confirmation email sent:', info.response);
    } catch (error) {
        console.error('Error sending appointment confirmation email:', error);
    }
};

// Function to send appointment cancellation email
export const sendCancellationEmail = async (receiverMail, receiverName, carName, cancelingParty) => {
    try {
        const mailOptions = {
            from: process.env.EmailSender,
            to: receiverMail,
            subject: 'Appointment Cancelled',
            html: `
                <!DOCTYPE html>
                <html lang="en">
                 <head>
              <meta charset="UTF-8">
              <meta http-equiv="X-UA-Compatible" content="IE=edge">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>Appointment Confirmation</title>
              <style>
                body {
                  font-family: 'Arial', sans-serif;
                  background-color: #f0f4f8;
                  margin: 0;
                  padding: 0;
                }
                .container {
                  width: 100%;
                  max-width: 600px;
                  margin: 40px auto;
                  background-color: #fff;
                  border-radius: 12px;
                  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
                  overflow: hidden;
                }
                .header {
                  background: linear-gradient(135deg, #007bff, #6a11cb);
                  padding: 20px;
                  text-align: center;
                  color: #fff;
                }
                .header h1 {
                  margin: 0;
                  font-size: 24px;
                }
                .card {
                  background-color: #ffffff;
                  padding: 30px 20px;
                }
                .card h2 {
                  color: #007bff;
                  font-size: 22px;
                  margin-bottom: 10px;
                }
                .card p {
                  font-size: 16px;
                  line-height: 1.6;
                  color: #555;
        
                }
                .appointment-details {
                  background-color: #f7f9fc;
                  padding: 15px;
                  margin: 20px 0;
                  border-radius: 8px;
                  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
                }
                .appointment-details ul {
                  list-style: none;
                  padding: 0;
                  margin: 0;
                }
                .appointment-details li {
                  margin: 10px 0;
                  font-size: 16px;
                  color: #333;
                }
                .appointment-details li strong {
                  font-weight: bold;
                }
                .footer {
                  background-color: #f0f4f8;
                  padding: 15px;
                  text-align: center;
                  font-size: 14px;
                  color: #888;
                }
                .footer a {
                  color: #007bff;
                  text-decoration: none;
                }
                .footer a:hover {
                  text-decoration: underline;
                }
              </style>
            </head>
                <body>
                    <div class="container">
                        <div class="header">
                            <h1>Appointment Cancelled</h1>
                        </div>
                        <div class="card">
                            <h2>Hello, ${receiverName}</h2>
                            <p>The appointment for <strong>${carName}</strong> has been cancelled by <strong>${cancelingParty}</strong>.</p>
                            <p>If you have any questions, please contact our support team.</p>
                        </div>
                        <div class="footer">
                            <p>&copy; 2024 Car Marketplace | <a href="https://yourmarketplace.com">Visit our Website</a></p>
                        </div>
                    </div>
                </body>
                </html>
            `
        };

        const info = await transporter.sendMail(mailOptions);
        console.log('Cancellation email sent:', info.response);
    } catch (error) {
        console.error('Error sending cancellation email:', error);
    }
};

// Function to send appointment rescheduling email
export const sendReschedulingEmail = async (buyerEmail, buyerName, carName, sellerName,newDate, newTime) => {
    try {
        const mailOptions = {
            from: process.env.EmailSender,
            to: buyerEmail,
            subject: 'Appointment Rescheduled',
            html: `
                <!DOCTYPE html>
                <html lang="en">
                <head>
              <meta charset="UTF-8">
              <meta http-equiv="X-UA-Compatible" content="IE=edge">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>Appointment Confirmation</title>
              <style>
                body {
                  font-family: 'Arial', sans-serif;
                  background-color: #f0f4f8;
                  margin: 0;
                  padding: 0;
                }
                .container {
                  width: 100%;
                  max-width: 600px;
                  margin: 40px auto;
                  background-color: #fff;
                  border-radius: 12px;
                  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
                  overflow: hidden;
                }
                .header {
                  background: linear-gradient(135deg, #007bff, #6a11cb);
                  padding: 20px;
                  text-align: center;
                  color: #fff;
                }
                .header h1 {
                  margin: 0;
                  font-size: 24px;
                }
                .card {
                  background-color: #ffffff;
                  padding: 30px 20px;
                }
                .card h2 {
                  color: #007bff;
                  font-size: 22px;
                  margin-bottom: 10px;
                }
                .card p {
                  font-size: 16px;
                  line-height: 1.6;
                  color: #555;
        
                }
                .appointment-details {
                  background-color: #f7f9fc;
                  padding: 15px;
                  margin: 20px 0;
                  border-radius: 8px;
                  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
                }
                .appointment-details ul {
                  list-style: none;
                  padding: 0;
                  margin: 0;
                }
                .appointment-details li {
                  margin: 10px 0;
                  font-size: 16px;
                  color: #333;
                }
                .appointment-details li strong {
                  font-weight: bold;
                }
                .footer {
                  background-color: #f0f4f8;
                  padding: 15px;
                  text-align: center;
                  font-size: 14px;
                  color: #888;
                }
                .footer a {
                  color: #007bff;
                  text-decoration: none;
                }
                .footer a:hover {
                  text-decoration: underline;
                }
              </style>
            </head>
                <body>
                    <div class="container">
                        <div class="header">
                            <h1>Appointment Rescheduled</h1>
                        </div>
                        <div class="card">
                            <h2>Hello, ${buyerName}</h2>
                            <p>Your appointment for <strong>${carName}</strong> has been rescheduled by <strong>${sellerName}</strong>.</p>
                            <p>The new date and time are: <strong>${newDate} ${newTime}</strong>.</p>
                            <p>Log in to view further details and confirm the updated appointment.</p>
                        </div>
                        <div class="footer">
                            <p>&copy; 2024 Car Marketplace | <a href="https://yourmarketplace.com">Visit our Website</a></p>
                        </div>
                    </div>
                </body>
                </html>
            `
        };

        const info = await transporter.sendMail(mailOptions);
        console.log('Rescheduling email sent:', info.response);
    } catch (error) {
        console.error('Error sending rescheduling email:', error);
    }
};

export const sendConfirmationEmail = async (
  receiverMail,
   receiverName,
    carName, 
    confirmingParty) => {
  try {
      const mailOptions = {
          from: process.env.EmailSender,
          to: receiverMail,
          subject: 'Appointment Confirmed',
          html: `
              <!DOCTYPE html>
              <html lang="en">
             <head>
              <meta charset="UTF-8">
              <meta http-equiv="X-UA-Compatible" content="IE=edge">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>Appointment Confirmation</title>
              <style>
                body {
                  font-family: 'Arial', sans-serif;
                  background-color: #f0f4f8;
                  margin: 0;
                  padding: 0;
                }
                .container {
                  width: 100%;
                  max-width: 600px;
                  margin: 40px auto;
                  background-color: #fff;
                  border-radius: 12px;
                  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
                  overflow: hidden;
                }
                .header {
                  background: linear-gradient(135deg, #007bff, #6a11cb);
                  padding: 20px;
                  text-align: center;
                  color: #fff;
                }
                .header h1 {
                  margin: 0;
                  font-size: 24px;
                }
                .card {
                  background-color: #ffffff;
                  padding: 30px 20px;
                }
                .card h2 {
                  color: #007bff;
                  font-size: 22px;
                  margin-bottom: 10px;
                }
                .card p {
                  font-size: 16px;
                  line-height: 1.6;
                  color: #555;
        
                }
                .appointment-details {
                  background-color: #f7f9fc;
                  padding: 15px;
                  margin: 20px 0;
                  border-radius: 8px;
                  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
                }
                .appointment-details ul {
                  list-style: none;
                  padding: 0;
                  margin: 0;
                }
                .appointment-details li {
                  margin: 10px 0;
                  font-size: 16px;
                  color: #333;
                }
                .appointment-details li strong {
                  font-weight: bold;
                }
                .footer {
                  background-color: #f0f4f8;
                  padding: 15px;
                  text-align: center;
                  font-size: 14px;
                  color: #888;
                }
                .footer a {
                  color: #007bff;
                  text-decoration: none;
                }
                .footer a:hover {
                  text-decoration: underline;
                }
              </style>
            </head>
              <body>
                  <div class="container">
                      <div class="header">
                          <h1>Appointment Confirmed</h1>
                      </div>
                      <div class="card">
                          <h2>Hello, ${receiverName}</h2>
                          <p>The appointment for <strong>${carName}</strong> has been confirmed by <strong>${confirmingParty}</strong>.</p>
                          <p>If you have any questions, please contact our support team.</p>
                      </div>
                      <div class="footer">
                          <p>&copy; 2024 Car Marketplace | <a href="https://yourmarketplace.com">Visit our Website</a></p>
                      </div>
                  </div>
              </body>
              </html>
          `
      };

      const info = await transporter.sendMail(mailOptions);
      console.log('Confirmation email sent:', info.response);
  } catch (error) {
      console.error('Error sending confirmation email:', error);
  }
};

// Function to send seller about inspection initiation
export const sendInspectionMail = async (senderMail,sellerName,carName,buyerName)=>{
  try{
    const mailOptions = {
      from: process.env.EmailSender,
      to: senderMail,
      subject: "Inspection Request",
      html: `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Inspection Initiated</title>
  <style>
    body {
      font-family: 'Arial', sans-serif;
      background-color: #f0f4f8;
      margin: 0;
      padding: 0;
    }
    .container {
      width: 100%;
      max-width: 600px;
      margin: 40px auto;
      background-color: #fff;
      border-radius: 12px;
      box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
      overflow: hidden;
    }
    .header {
      background: linear-gradient(135deg, #007bff, #6a11cb);
      padding: 20px;
      text-align: center;
      color: #fff;
    }
    .header h1 {
      margin: 0;
      font-size: 24px;
    }
    .card {
      background-color: #ffffff;
      padding: 30px 20px;
    }
    .card h2 {
      color: #007bff;
      font-size: 22px;
      margin-bottom: 10px;
    }
    .card p {
      font-size: 16px;
      line-height: 1.6;
      color: #555;
    }
    .appointment-details {
      background-color: #f7f9fc;
      padding: 15px;
      margin: 20px 0;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
    }
    .appointment-details ul {
      list-style: none;
      padding: 0;
      margin: 0;
    }
    .appointment-details li {
      margin: 10px 0;
      font-size: 16px;
      color: #333;
    }
    .login-button {
      display: block;
      width: 200px;
      margin: 20px auto;
      text-align: center;
      padding: 10px 15px;
      background-color: #007bff;
      color: #fff;
      text-decoration: none;
      font-size: 16px;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    }
    .login-button:hover {
      background-color: #0056b3;
    }
    .footer {
      background-color: #f0f4f8;
      padding: 15px;
      text-align: center;
      font-size: 14px;
      color: #888;
    }
    .footer a {
      color: #007bff;
      text-decoration: none;
    }
    .footer a:hover {
      text-decoration: underline;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Inspection Initiated</h1>
    </div>
    <div class="card">
      <h2>Hello, ${sellerName}!</h2>
      <p>An inspection has been initiated for your car, <strong>${carName}</strong>, by <strong>${buyerName}</strong>.</p>
      <p>Please log in to provide the inspection location and time. Once you submit these details, a mechanic will be assigned, and the inspection process will proceed.</p>
      <p><strong>Note:</strong> You can cancel the inspection only before providing the location and time.</p>
      <p>If you have any questions, feel free to contact our support team. We're here to help make the process smooth and hassle-free!</p>
    </div>

    <a href="https://yourmarketplace.com/login" class="login-button" style="color: #ffffff;">Log In</a>

    <div class="footer">
      <p>&copy; 2024 Car Marketplace | <a href="https://yourmarketplace.com">Visit our Website</a></p>
    </div>
  </div>
</body>
</html>
`,
    };
    const info = await transporter.sendMail(mailOptions);
    console.log("Rescheduling email sent:", info.response);
}
catch(error)
{
    console.error("Error sending inspection email:", error);
  }
};

// Function to send inspection confirmation email
export const sendInspectionConfirmationEmail = async (
  receiverMail,
  buyerName,
  carName,
  sellerName,
  inspectionLocation,
  inspectionTime,
  inspectionDate
) => {
  try {
    const mailOptions = {
      from: process.env.EmailSender,
      to: receiverMail,
      subject: "Inspection Confirmed",
      html: `
       <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta http-equiv="X-UA-Compatible" content="IE=edge">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Inspection Confirmed</title>
          <style>
            body {
              font-family: 'Arial', sans-serif;
              background-color: #f0f4f8;
              margin: 0;
              padding: 0;
            }
            .container {
              width: 100%;
              max-width: 600px;
              margin: 40px auto;
              background-color: #fff;
              border-radius: 12px;
              box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
              overflow: hidden;
            }
            .header {
              background: linear-gradient(135deg, #007bff, #6a11cb);
              padding: 20px;
              text-align: center;
              color: #fff;
            }
            .header h1 {
              margin: 0;
              font-size: 24px;
            }
            .card {
              background-color: #ffffff;
              padding: 30px 20px;
            }
            .card h2 {
              color: #007bff;
              font-size: 22px;
              margin-bottom: 10px;
            }
            .card p {
              font-size: 16px;
              line-height: 1.6;
              color: #555;
            }
            .appointment-details {
              background-color: #f7f9fc;
              padding: 15px;
              margin: 20px 0;
              border-radius: 8px;
              box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
            }
            .appointment-details ul {
              list-style: none;
              padding: 0;
              margin: 0;
            }
            .appointment-details li {
              margin: 10px 0;
              font-size: 16px;
              color: #333;
            }
            .footer {
              background-color: #f0f4f8;
              padding: 15px;
              text-align: center;
              font-size: 14px;
              color: #888;
            }
            .footer a {
              color: #007bff;
              text-decoration: none;
            }
            .footer a:hover {
              text-decoration: underline;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Inspection Confirmed</h1>
            </div>
            <div class="card">
              <h2>Hello, ${buyerName}!</h2>
              <p>The seller, <strong>${sellerName}</strong>, has confirmed the inspection for the car <strong>${carName}</strong>. Below are the details:</p>
              <div class="appointment-details">
                <ul>
                  <li><strong>Inspection Location:</strong> ${inspectionLocation}</li>
                  <li><strong>Inspection Time:</strong> ${inspectionTime}</li>
                  <li><strong>Inspection Date:</strong> ${inspectionDate}</li>
                </ul>
              </div>
              <p>A mechanic will be assigned shortly, and you will receive an update once the inspection is completed. Thank you for using our service!</p>
            </div>
            <div class="footer">
              <p>&copy; 2024 Car Marketplace | <a href="https://yourmarketplace.com">Visit our Website</a></p>
            </div>
          </div>
        </body>
        </html>
        `,
    };
    const info = await transporter.sendMail(mailOptions);
    console.log("Inspection confirmation email sent:", info.response);
  } catch (error) {
    console.error("Error sending inspection confirmation email:", error);
  }
};

// Function to send inspection cancellation email
export const sendInspectionCancellationEmail = async (
  receiverMail,
  buyerName,
  carName,
  sellerName
) => {
  try{
     const mailOptions = {
       from: process.env.EmailSender,
       to: receiverMail,
       subject: "Inspection Cancelled",
       html: `
    <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta http-equiv="X-UA-Compatible" content="IE=edge">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Inspection Cancelled</title>
          <style>
            body {
              font-family: 'Arial', sans-serif;
              background-color: #f9f9f9;
              margin: 0;
              padding: 0;
            }
            .container {
              width: 100%;
              max-width: 600px;
              margin: 40px auto;
              background-color: #ffffff;
              border-radius: 12px;
              box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
              overflow: hidden;
            }
            .header {
              background-color: #e74c3c;
              padding: 20px;
              text-align: center;
              color: #fff;
            }
            .header h1 {
              margin: 0;
              font-size: 24px;
            }
            .card {
              background-color: #ffffff;
              padding: 30px 20px;
            }
            .card h2 {
              color: #e74c3c;
              font-size: 22px;
              margin-bottom: 10px;
            }
            .card p {
              font-size: 16px;
              line-height: 1.6;
              color: #555;
            }
            .footer {
              background-color: #f9f9f9;
              padding: 15px;
              text-align: center;
              font-size: 14px;
              color: #888;
            }
            .footer a {
              color: #e74c3c;
              text-decoration: none;
            }
            .footer a:hover {
              text-decoration: underline;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Inspection Cancelled</h1>
            </div>
            <div class="card">
              <h2>Hello, ${buyerName}!</h2>
              <p>We regret to inform you that the seller, <strong>${sellerName}</strong>, has cancelled the inspection for the car <strong>${carName}</strong>.</p>
              <p>Your payment will be refunded within 24 hours. We apologize for any inconvenience caused and thank you for your understanding.</p>
              <p>If you have any questions or concerns, please feel free to reach out to our support team.</p>
            </div>
            <div class="footer">
              <p>&copy; 2024 Car Marketplace | <a href="https://yourmarketplace.com">Visit our Website</a></p>
            </div>
          </div>
        </body>
        </html>
    `,
     };
const info = await transporter.sendMail(mailOptions);
console.log("Inspection cancellation email sent:", info.response);

  }catch(error){
    console.error("Error sending inspection cancellation email:", error);
  } 
};

//function to send inspection details to assigned mechanic
export const sendMechanicAssignmentEmail = async (
  mechanicEmail,
  mechanicName,
  buyerName,
  sellerName,
  sellerPhone,
  carName,
  inspectionLocation,
  inspectionDate,
  inspectionTime
) => {
  try {
     const mailOptions = {
       from: process.env.EmailSender,
       to: mechanicEmail,
       subject: "Inspection Assignment",
       html: `
      <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta http-equiv="X-UA-Compatible" content="IE=edge">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Inspection Assignment</title>
          <style>
            body {
              font-family: 'Arial', sans-serif;
              background-color: #f0f4f8;
              margin: 0;
              padding: 0;
            }
            .container {
              width: 100%;
              max-width: 600px;
              margin: 40px auto;
              background-color: #fff;
              border-radius: 12px;
              box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
              overflow: hidden;
            }
            .header {
              background: linear-gradient(135deg, #007bff, #6a11cb);
              padding: 20px;
              text-align: center;
              color: #fff;
            }
            .header h1 {
              margin: 0;
              font-size: 24px;
            }
             .login-button {
            display: block;
            width: 200px;
            margin: 20px auto;
            text-align: center;
            padding: 10px 15px;
            background-color: #007bff;
            color: #fff;
            text-decoration: none;
            font-size: 16px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }

        .login-button:hover {
            background-color: #0056b3;
        }
            .card {
              background-color: #ffffff;
              padding: 30px 20px;
            }
            .card h2 {
              color: #007bff;
              font-size: 22px;
              margin-bottom: 10px;
            }
            .card p {
              font-size: 16px;
              line-height: 1.6;
              color: #555;
            }
            .appointment-details {
              background-color: #f7f9fc;
              padding: 15px;
              margin: 20px 0;
              border-radius: 8px;
              box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
            }
            .appointment-details ul {
              list-style: none;
              padding: 0;
              margin: 0;
            }
            .appointment-details li {
              margin: 10px 0;
              font-size: 16px;
              color: #333;
            }
            .footer {
              background-color: #f0f4f8;
              padding: 15px;
              text-align: center;
              font-size: 14px;
              color: #888;
            }
            .footer a {
              color: #007bff;
              text-decoration: none;
            }
            .footer a:hover {
              text-decoration: underline;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Inspection Assignment</h1>
            </div>
            <div class="card">
              <h2>Hello, ${mechanicName}!</h2>
              <p>You have been assigned to inspect the car <strong>${carName}</strong>. Below are the details:</p>
              <div class="appointment-details">
                <ul>
                  <li><strong>Buyer Name:</strong> ${buyerName}</li>
                  <li><strong>Seller Name:</strong> ${sellerName}</li>
                  <li><strong>Seller Phone no:</strong> ${sellerPhone}</li>
                  <li><strong>Inspection Location:</strong> ${inspectionLocation}</li>
                  <li><strong>Inspection Date:</strong> ${inspectionDate}</li>
                  <li><strong>Inspection Time:</strong> ${inspectionTime}</li>
                </ul>
              </div>
              <p>Please ensure to complete the inspection as per the scheduled time. Thank you!</p>
                <a href="https://yourmarketplace.com/login" class="login-button" style="color: #ffffff;">Login to Website</a>
            </div>
            <div class="footer">
              <p>&copy; 2024 Car Marketplace | <a href="https://yourmarketplace.com">Visit our Website</a></p>
            </div>
          </div>
        </body>
        </html>
      `,
     };
    const info = await transporter.sendMail(mailOptions);
    console.log("Inspection assignment email sent:", info.response);
  } catch (error)
  {
    console.error("Error sending inspection cancellation email:", error);
  }
};

// function to send mechanic details to buyer and seller
export const sendMechanicDetailsToBuyerAndSeller = async (
  receiverMail,
  receiverName,
  mechanicName,
  mechanicEmail,
  mechanicPhone,
  carName,
  inspectionLocation,
  inspectionDate,
  inspectionTime
) => {

  try {
    const mailOptions = {
      from: process.env.EmailSender,
      to: receiverMail,
      subject: "Mechanic Details for Inspection",
      html: `
      <!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Mechanic Details</title>
    <style>
        body {
            font-family: 'Arial', sans-serif;
            background-color: #f0f4f8;
            margin: 0;
            padding: 0;
        }

        .container {
            width: 100%;
            max-width: 600px;
            margin: 40px auto;
            background-color: #fff;
            border-radius: 12px;
            box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
            overflow: hidden;
        }

        .header {
            background: linear-gradient(135deg, #007bff, #6a11cb);
            padding: 20px;
            text-align: center;
            color: #fff;
        }

        .header h1 {
            margin: 0;
            font-size: 24px;
        }

        .card {
            background-color: #ffffff;
            padding: 30px 20px;
        }

        .card h2 {
            color: #007bff;
            font-size: 22px;
            margin-bottom: 10px;
        }

        .card p {
            font-size: 16px;
            line-height: 1.6;
            color: #555;
        }

        .appointment-details {
            background-color: #f7f9fc;
            padding: 15px;
            margin: 20px 0;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
        }

        .appointment-details ul {
            list-style: none;
            padding: 0;
            margin: 0;
        }

        .appointment-details li {
            margin: 10px 0;
            font-size: 16px;
            color: #333;
        }

        .login-button {
            display: block;
            width: 200px;
            margin: 20px auto;
            text-align: center;
            padding: 10px 15px;
            background-color: #007bff;
            color: #fff;
            text-decoration: none;
            font-size: 16px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }

        .login-button:hover {
            background-color: #0056b3;
        }

        .footer {
            background-color: #f0f4f8;
            padding: 15px;
            text-align: center;
            font-size: 14px;
            color: #888;
        }

        .footer a {
            color: #007bff;
            text-decoration: none;
        }

        .footer a:hover {
            text-decoration: underline;
        }
    </style>
</head>

<body>
    <div class="container">
        <div class="header">
            <h1>Mechanic Details</h1>
        </div>
        <div class="card">
            <h2>Hello, ${receiverName}!</h2>
            <p>The mechanic details for the inspection of the car <strong>${carName}</strong> are as follows:</p>
            <div class="appointment-details">
                <ul>
                    <li><strong>Mechanic Name:</strong> ${mechanicName}</li>
                    <li><strong>Mechanic Email:</strong> ${mechanicEmail}</li>
                    <li><strong>Mechanic Phone:</strong> ${mechanicPhone}</li>
                    <li><strong>Inspection Location:</strong> ${inspectionLocation}</li>
                    <li><strong>Inspection Date:</strong> ${inspectionDate}</li>
                    <li><strong>Inspection Time:</strong> ${inspectionTime}</li>
                </ul>
            </div>
            <p>Please log in to your dashboard for more information.</p>
            <a href="https://yourmarketplace.com/login" class="login-button" style="color: #ffffff;">Login to Website</a>
        </div>
        <div class="footer">
            <p>&copy; 2024 Car Marketplace | <a href="https://yourmarketplace.com">Visit our Website</a></p>
        </div>
    </div>
</body>

</html>
      `,
    };
    const info = await transporter.sendMail(mailOptions);
    console.log("Mechanic details email sent:", info.response);
  } catch (error) {
    console.error("Error sending mechanic details email:", error);
  }
};

//function to send email to buyer about inspection completion
export const sendInspectionCompletionEmail = async (
  receiverEmail,
  receiverName,
  carName
) => {
  try {
    const mailOptions = {
      from: process.env.EmailSender,
      to: receiverEmail,
      subject: "Inspection Completed - Feedback Available",
      html: `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Inspection Completed</title>
        <style>
          body {
            font-family: 'Arial', sans-serif;
            background-color: #f0f4f8;
            margin: 0;
            padding: 0;
          }
          .container {
            width: 100%;
            max-width: 600px;
            margin: 40px auto;
            background-color: #fff;
            border-radius: 12px;
            box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
            overflow: hidden;
          }
          .header {
            background: linear-gradient(135deg, #007bff, #6a11cb);
            padding: 20px;
            text-align: center;
            color: #fff;
          }
          .header h1 {
            margin: 0;
            font-size: 24px;
          }
          .card {
            background-color: #ffffff;
            padding: 30px 20px;
          }
          .card h2 {
            color: #007bff;
            font-size: 22px;
            margin-bottom: 10px;
          }
          .card p {
            font-size: 16px;
            line-height: 1.6;
            color: #555;
          }
          .login-button {
            display: block;
            width: 200px;
            margin: 20px auto;
            text-align: center;
            padding: 10px 15px;
            background-color: #007bff;
            color: #fff;
            text-decoration: none;
            font-size: 16px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
          }
          .login-button:hover {
            background-color: #0056b3;
          }
          .footer {
            background-color: #f0f4f8;
            padding: 15px;
            text-align: center;
            font-size: 14px;
            color: #888;
          }
          .footer a {
            color: #007bff;
            text-decoration: none;
          }
          .footer a:hover {
            text-decoration: underline;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Inspection Completed</h1>
          </div>
          <div class="card">
            <h2>Hello, ${receiverName}!</h2>
            <p>The mechanic has successfully completed the inspection of the car <strong>${carName}</strong>. The feedback is now available in your account.</p>
            <p>Please log in to your account to view the detailed feedback.</p>
          </div>
          <a href="https://yourmarketplace.com/login" class="login-button" style="color: #ffffff;">Log In</a>
          <div class="footer">
            <p>&copy; 2024 Car Marketplace | <a href="https://yourmarketplace.com">Visit our Website</a></p>
          </div>
        </div>
      </body>
      </html>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log("Inspection completion email sent:", info.response);
  } catch (error) {
    console.error("Error sending inspection completion email:", error);
  }
};



//this file is migrated to postgresql