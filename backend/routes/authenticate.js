import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { token } from 'morgan';
dotenv.config();
const tokenBlacklist = new Set();
export const verifyToken = async (req,res,next)=>{
    const token = req.cookies.token
    if(!token || tokenBlacklist.has(token)){
        return res.status(401).send("Access Denied");
    }

    try{
        const decoded = jwt.verify(token,process.env.TOKEN_SECRET);
        req.user = {id:decoded.userId,email:decoded.email};
        next();
    }
   catch(error){
        if(error.name === 'TokenExpiredError'){
            return res.status(403).send("Session Expired. Please Login Again.");
        }
        else{
            return res.status(403).send("Invalid Token");
   }
    }
}


export const protectRoute = (requiredRole) => {
    return async (req, res, next) => {
        const token = req.cookies.token || (req.headers.authorization && req.headers.authorization.split(" ")[1]);

        if (!token || tokenBlacklist.has(token)) {
            return res.status(401).send("Access Denied");
        }

        try {
            const decoded = jwt.verify(token, process.env.TOKEN_SECRET);
            req.user = { id: decoded.userId, email: decoded.email, role: decoded.role };

            // Check if the user role matches the required role
            if (decoded.role !== requiredRole) {
                return res.status(403).send("Access Denied: Insufficient privileges");
            }

            next(); // Move to the next middleware/route handler
        } catch (error) {
            if (error.name === 'TokenExpiredError') {
                return res.status(403).send("Session Expired. Please Login Again.");
            } else {
                return res.status(403).send("Invalid Token");
            }
        }
    };
};


export const blockToken =(token)=>{
    tokenBlacklist.add(token);
}
//export default {verifyToken,protectRoute};
//this file migrated to postgresql