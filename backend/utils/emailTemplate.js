const sendAppointment = {
    from: process.env.EmailSender,
    to: `${buyerEmail}`,
    subject: 'Appointment Confirmation for Car Viewing',
    html:  `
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
          <h2>Hello, ${sellerName}!</h2>
          <p>An appointment has been scheduled for <strong>${carName}</strong> with <strong>${buyerName}</strong>.</p>
      <p>Log in to view the date, time, and details of the appointment, confirm details, and get prepared for the buyer’s visit.</p>
      <p>If you have any questions, feel free to contact our support team. We're here to help make the process smooth and easy!</p>
        </div>

        <div class="footer">
          <p>&copy; 2024 Car Marketplace | <a href="https://yourmarketplace.com">Visit our Website</a></p>
        </div>
      </div>
    </body>
    </html>
  `
  };

  
