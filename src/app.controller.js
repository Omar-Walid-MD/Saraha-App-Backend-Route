import path from "node:path";
import * as dotenv from "dotenv";
dotenv.config({path:path.join(".env")});

import express from "express";
import cors from "cors";
import morgan from "morgan";
import helmet from "helmet";
import {rateLimit} from "express-rate-limit";

import connectDB from "./db/connection.db.js";
import authController from "./modules/auth/auth.controller.js";
import userController from "./modules/user/user.controller.js";
import messageController from "./modules/message/message.controller.js";

import { globalErrorHandling } from "./utils/response.js";
import { startDeleteExpiredTokensJob } from "./utils/jobs/deleteExpiredTokens.js";

async function bootstrap()
{
    const app = express();
    app.use(express.json());
    // const whitelist = process.env.ORIGINS.split(",") || [];
    // const corsOptions = {
    //     origin: function(origin,callback)
    //     {
    //         if(whitelist.indexOf(origin) !== -1)
    //         {
    //             callback(null,true);
    //         }
    //         else
    //         {
    //             callback(new Error("Not Allowed by CORS"));
    //         }
    //     }
    // };
    // app.use(cors(corsOptions));
    app.use(cors());
    app.use(helmet());

    const limiter = rateLimit({
        windowMs: 60*60*1000,
        limit: 2000,
        message: {error:"Too many requests"},
        statusCode: 400,
        standardHeaders: "draft-8"
    })

    app.use("/auth",limiter);
    app.use(morgan("common"));
    app.use("/upload",express.static(path.resolve("./src/uploads")));

    await connectDB();

    app.get("/",(req,res,next)=>res.json({message:"Welcome to the app"}));

    app.use("/auth",authController);
    app.use("/user",userController);
    app.use("/message",messageController);

    app.all("{/*dummy}",(req,res,next)=>res.json({message:"Invalid routing"}));

    app.use(globalErrorHandling);

    const port = process.env.PORT;
    app.listen(port,()=>console.log(`Server listening at port: ${port}`));

    startDeleteExpiredTokensJob();
}

export default bootstrap;