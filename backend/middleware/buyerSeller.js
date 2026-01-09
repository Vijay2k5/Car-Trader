import dotenv from 'dotenv';

dotenv.config();

export const buyerSellerAuth = (requiredRole) => {
    return (req,res,next)=>{
        const {car_id,buyer_id,seller_id}= req.body;
        const user_id = req.user.id;

        if (!car_id || !buyer_id || !seller_id) {
          return res
            .status(400)
            .json({
              message:
                "Missing required fields: car_id, buyer_id, or seller_id.",
            });
        }

        try{
          if((buyer_id === seller_id )|| (buyer_id !== user_id && seller_id !== user_id)){
           return res
             .status(403)
             .json({ message: "Access Denied: Insufficient privileges." });

          }
          //granting access to the buyer 
          if(user_id === buyer_id && requiredRole==="buyer" ){
           return  next();
          }
          else if (user_id === seller_id && requiredRole==="seller"){
          return   next();
          }
          else{
            return res.status(403).json({message :"Access Denied: Insufficient privileges"});
          }
        }
        catch(error){
            console.log(error);
            return res.status(403).send("no access.");
        }
    };
};