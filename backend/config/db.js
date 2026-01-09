import mysql from 'mysql2';
import dotenv from 'dotenv';
dotenv.config();
const pool = mysql.createPool({
    host: process.env.HOST || 'localhost',
    user: process.env.USER || 'your_username',
    password: process.env.PASSWORD || 'your_password',
    database: process.env.DATABASE || 'your_database_name',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

const db = pool.promise();

export default db;