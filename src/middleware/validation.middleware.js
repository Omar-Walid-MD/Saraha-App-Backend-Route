import mongoose from "mongoose";
import { asyncHandler } from "../utils/response.js"
import joi from "joi";
import { genderEnum } from "../db/models/User.model.js";

export const generalFields = {
    fullName: joi.string().min(2).max(20).messages({
        "string.max": "max fullName length is 20 chars",
        "any.required": "fullName is mandatory",
        "string.empty": "empty value not allowed"
    }),
    email: joi.string().email({minDomainSegments:2,maxDomainSegments:3, tlds: {allow:["com","net"]}}),
    password: joi.string(),
    confirmPassword: joi.string().valid(joi.ref("password")),
    phone: joi.string(),
    gender: joi.string().valid(...Object.values(genderEnum)),
    id: joi.string()
    .custom((value,helper)=>{
        return mongoose.Types.ObjectId.isValid(value) || helper.message("Invalid ObjectId");
    }),
    otp: joi.string().length(6),
    file: {
        fieldname: joi.string().required(),
        originalname: joi.string().required(),
        encoding: joi.string().required(),
        mimetype: joi.string().required(),
        finalPath: joi.string().required(),
        destination: joi.string().required(),
        filename: joi.string().required(),
        path: joi.string().required(),
        size: joi.number().positive().required()
    }
}


export const validation = (schema) => {
    return asyncHandler(async (req, res, next) => {

        const validationErrors = [];
        for (const key of Object.keys(schema))
        {
            const validationResult = schema[key].validate(req[key], { abortEarly: false });
            if (validationResult.error) {
                validationErrors.push(validationResult.error.details);
            }   
        }

        if(validationErrors.length)
        {
            return res.status(400).json({message:"Validation error",data:validationErrors});
        }
        return next();
    });
}

// export const validationQuery = (schema) => {
//     return asyncHandler(async (req, res, next) => {

//         const validationResult = schema.validate(req.query, { abortEarly: false });
//         if (validationResult.error) {
//             return res.status(400).json({ message: "Validation Error", validationResult });
//         }
//     });
// }