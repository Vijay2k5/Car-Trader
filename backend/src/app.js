import express from 'express';
import mysql from 'mysql2';
import cors from 'cors';    
import dotenv from 'dotenv';
import path from 'path';
import http from 'http';
import {pool} from '../config/postgres.js';
import multer from 'multer';
import morgan from 'morgan';
import helmet from 'helmet';
import bcrypt from  'bcryptjs';
import jwt from 'jsonwebtoken';
import cookieParser from 'cookie-parser';
import { verifyToken, protectRoute, blockToken } from '../routes/authenticate.js';
import fs from 'fs';
import { fileURLToPath } from 'url'; 
import { dirname } from 'path'; 
import favoritesRoutes from '../routes/favorites.js';
import appointment from '../routes/appointment.js';
import inspection from '../routes/inspection.js';
import {AppointmentInspection} from '../controllers/appointmentInspection.js';
// const __filename = fileURLToPath(import.meta.url); 
// const __dirname = dirname(__filename); 
const app = express();
app.use(helmet());
app.use(helmet.hidePoweredBy());
app.use(helmet.referrerPolicy({policy:'no-referrer'}));
app.use(cors());
app.use(cookieParser());
dotenv.config({path:'../.env'});
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
app.use('/uploads/cars', express.static(path.join(__dirname, 'uploads/cars')));


app.get('/',(req,res)=>{
   return res.send('Hello Worl');
})

//multer config.
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const tempdir = path.join(__dirname, '../uploads/cars/temp');
       
        if (!fs.existsSync(tempdir)){
            fs.mkdirSync(tempdir, { recursive: true });
        }
        cb(null, tempdir);
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + file.originalname);
    }
});
const upload = multer({ storage: storage });

// app.post('/register',async (req,res)=>{
//     try{
//     //checking if all inputs are given    
//     const  {firstName,secondName,email,password,phone,role} = req.body;
//     if(!(firstName && secondName && email && password && phone)){
//        return res.status(400).send("All inputs are neccessary");
//     }
//     //checking if user alreafy exits
//     const existingUser = await con.query("Select * from users where email = ? OR phone_number = ?",[email,phone]);
//     if(existingUser[0].length>0){
//        return  res.status(401).send("User or phone number already exists");
//     }
//     //encrypting password.
//      bcrypt.hash(password,10,async (err,hash)=>{
//         if(err){
//             console.log(err);
//            return res.status(500).send("Internal server error");
//         }
//         else{
//             try {
//                 const [user] = await con.query("Insert into users(firstName,secondName,email,password,phone_number,role) values(?,?,?,?,?,?)", [firstName, secondName, email, hash,phone,role]);
//                 // Generating token and sending it to client.
//                 const token = jwt.sign(
//                     { userId: user.insertId, email: email, role: role },
//                     process.env.TOKEN_SECRET,
//                     { expiresIn: '2h' }
//                 );
//                 user.password= undefined;
//                 user.token = token;
//               return res.status(200).json(user);
//             } 
//             catch(err){
//                 console.log(err);
//                return res.status(500).send("Internal Server Error");
//                       };
//             }//closing of else
//     });//closing of bcrypt
// }//closing of try block
// catch(err){
//     console.log(err);
//   return  res.status(500).send("Internal Server Error");
// }
// });

app.post('/register', async (req, res) => {
    try {
      // Checking if all inputs are given
      const { firstName, secondName, email, password, phone, role ,location} = req.body;
      if (!(firstName && secondName && email && password && phone &&role && location)) {
        return res.status(400).json({ message: "All inputs are necessary" });
      }

      // Checking if user already exists
      const existingUsers = await pool.query(
        "SELECT * FROM users WHERE email = $1 OR phone_number = $2",
        [email, phone]
      );

      if (existingUsers.rows.length > 0) {
        return res
          .status(401)
          .json({ message: "User or phone number already exists" });
      }

      // Encrypting password
      const hash = await bcrypt.hash(password, 10);

      // Inserting new user into the database
      const result = await pool.query(
        "INSERT INTO users (\"firstName\", \"secondName\", email, password, phone_number, role,location) VALUES ($1, $2, $3, $4, $5, $6,$7) RETURNING id",
        [firstName, secondName, email, hash, phone, role,location]
      );

      // Ensuring the query was successful
      if (result.rowCount === 1) {
        // Generating token and sending it to client
        const token = jwt.sign(
          { userId: result.rows[0].id, email: email, role: role },
          process.env.TOKEN_SECRET,
          { expiresIn: "2h" }
        );

        // Prepare the user object to send back
        const user = {
          id: result.rows[0].id,
          firstName,
          secondName,
          email,
          phone,
          role,
          token,
        };

        return res.status(200).json(user);
      } else {
        // If rowCount is not 1, something unexpected happened
        return res.status(500).json({ message: "Failed to register user." });
      }
    } catch (err) {
      console.error("Error registering user:", err.message);
      return res.status(500).json({ message: "Internal Server Error" });
    }
});

app.post('/login',async(req,res)=>{
    //get data
    const {email,password}=req.body;
    if(!(email && password)){
      return  res.status(400).send("All inputs are neccessary");
    }
     try {
       // Check if the user exists in the database
       const result = await pool.query("SELECT * FROM users WHERE email = $1", [
         email,
       ]);
       const user = result.rows[0]; 

       if (!user ) {
         return res.status(401).send("User does not exist");
       }

       // Check if the password is correct
       const isPasswordValid = await bcrypt.compare(password, user.password);
       if (!isPasswordValid) {
         return res.status(401).send("Invalid password");
       }

       // Generate a JWT token
       const token = jwt.sign(
         { userId: user.id, email: email, role: user.role },
         process.env.TOKEN_SECRET,
         {
           expiresIn: "2h",
         }
       );

       // Add the token to the user object and remove the password field
       user.token = token;
       delete user.password;

       // Set the cookie for the token
       const options = {
         expires: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days
         httpOnly: true,
       };

       // Send the response
       return res.status(200).cookie("token", token, options).json(user);
     } catch (err) {
       console.error("Error during login:", err.message);
       return res.status(500).send("Internal Server Error");
     }
})

app.get('/user',verifyToken,async (req,res)=>{
    return res.status(200).send("Successfully Authenticated and accessing user data.")
})


app.post('/sell-car',protectRoute('user'),upload.array('images',10),async(req,res)=>{
    const {
        brand,carName, owner,registrationYear, fuelType, yearOfManufacture,city,
        ownership, rtoLocation, kmsDriven, engineDisplacement,
        noOfSeats, color,transmission, price
    } = req.body;
    console.log("Request Body:", req.body);
    console.log("Uploaded Files:", req.files);
    const userId = req.user.id;
    
    if (!brand||!carName ||!owner ||!registrationYear || !fuelType || !yearOfManufacture ||!city||
        !ownership || !rtoLocation || !kmsDriven || !engineDisplacement ||
        !noOfSeats || !color||!transmission || !price || req.files.length === 0) {
        return res.status(400).send("All car details and images are required.");
    }

    try {
      // Insert car details into the database
      const result = await pool.query(
        `INSERT INTO cars 
        (user_id, name, owner, registration_year, fuel_type, manufacture_year, city, 
        ownership, rto_location, kms_driven, engine_displacement, 
        seats, color, transmission, price,brand) 
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15,$16) 
        RETURNING car_id`,
        [
          userId,
          carName,
          owner,
          registrationYear,
          fuelType,
          yearOfManufacture,
          city,
          ownership,
          rtoLocation,
          kmsDriven,
          engineDisplacement,
          noOfSeats,
          color,
          transmission,
          price,
          brand,
        ]
      );

      const carId = result.rows[0].car_id;
      console.log(carId);

      // Create a specific directory for each car
      const carDir = path.join(__dirname, `/uploads/cars/${carId}`);
      if (!fs.existsSync(carDir)) {
        fs.mkdirSync(carDir, { recursive: true });
      }

      // Move each file from the temporary path to the new path and store paths in the database
      const imagePaths = [];
      await Promise.all(
        req.files.map(async (file, fileIndex) => {
          const newPath = path.join(carDir, path.basename(file.path));
          fs.renameSync(file.path, newPath);

          const imagePath = `/uploads/cars/${carId}/${path.basename(newPath)}`;
          imagePaths.push(imagePath);

          await pool.query(
            `INSERT INTO CarImages (car_id, image_path, "order") VALUES ($1, $2, $3)`,
            [carId, imagePath, fileIndex]
          );
        })
      );

      return res
        .status(201)
        .json({ message: "Car listed successfully", carId, imagePaths });
    } catch (error) {
      console.error(error);
      return res
        .status(500)
        .send("Internal Server Error while listing the cars.");
    }
});

//fetching car details

app.get('/car/:id', protectRoute('user'), async (req, res) => {
    const { id } = req.params;
    const loggedInUserId = req.user.id; // Get the logged-in user ID

    try {
      // Fetch car details with seller information
      const carDetailsResult = await pool.query(
        `SELECT cars.*, 
              users."firstName" AS seller_first_name,
              users."secondName" AS seller_last_name,
              users.email AS seller_email, 
              users.phone_number AS seller_phone 
       FROM cars 
       JOIN users ON cars.user_id = users.id
       WHERE cars.car_id = $1`,
        [id]
      );

      const carDetails = carDetailsResult.rows;

      if (carDetails.length === 0) {
        return res.status(404).send("Car not found");
      }

      // Fetch car images
      const carImagesResult = await pool.query(
        `SELECT image_path 
       FROM CarImages 
       WHERE car_id = $1 
       ORDER BY "order" ASC`,
        [id]
      );

      const carImages = carImagesResult.rows;

      // Check if the logged-in user is the owner
      const isOwner = carDetails[0].user_id === loggedInUserId;
      const canMakeAppointment = !isOwner; // Disable appointment for owners

      res.status(200).json({
        carDetails: {
          ...carDetails[0],
          seller_first_name: carDetails[0].seller_first_name,
          seller_last_name: carDetails[0].seller_last_name,
          seller_email: carDetails[0].seller_email,
          seller_phone: carDetails[0].seller_phone,
          canMakeAppointment, // Add flag to indicate appointment eligibility
        },
        images: carImages.map((img) => img.image_path),
      });
    } catch (error) {
      console.error(error);
      res
        .status(500)
        .send("Internal Server Error, while fetching car details.");
    }
});

app.use('/favorites',protectRoute('user'),favoritesRoutes);
//Appointment routing.
app.use('/appointments',protectRoute('user'),appointment);

//inspection routing.
app.use('/inspections',inspection);

//Appointment Feedback
app.post('/appointment-feedback',protectRoute('user'),AppointmentInspection);

app.get('/logout',(req,res)=>{
    const token = req.cookies.token;
    if(token) blockToken(token);
    res.clearCookie('token');
    return res.status(200).send("Logged Out Successfully.");
})

const authenticateToken = (req,res,next)=>{
    const token = req.cookies.token;
    if (!token) return res.status(401).send("Access Denied");

    jwt.verify(token,process.env.TOKEN_SECRET,(err,decoded)=>{

        if (err) return res.status(403).send("Invalid Token");

        req.user = decoded;
        next();
    })
}

app.use((req,res)=>{
   return  res.status(404).send("Oops!.Page Not Found.");
})

app.use((error,req,res,next)=>{
    console.error(error.stack);
 return res.status(500).send('Internal Server Error');
});



const port = 3000;
app.listen(port,(req,res)=>{
    console.log(`Server is running at port ${port}`);
})

// the file is migrated to postgresql
