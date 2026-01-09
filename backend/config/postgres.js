import pkg from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config({path:'../.env'});
const { Pool } = pkg;
export const pool = new Pool({
  user: process.env.USER ||'postgres',
  host: process.env.HOST,
  database: process.env.DATABASE||'images',
  password:process.env.PASSWORD|| 'password',
 // password: process.env.PASSWORD ,
  port: process.env.PORT,
});

pool.connect((err, client, release) => {
  if (err) {
    console.error("Database connection error:", err.stack);
  } else {
    console.log("Database connected successfully.");
    release();
  }
});

//export default pool;
