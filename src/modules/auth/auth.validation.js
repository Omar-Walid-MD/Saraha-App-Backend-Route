import joi from "joi";
import { genderEnum } from "../../db/models/User.model.js";
import { generalFields } from "../../middleware/validation.middleware.js";


export const login = joi.object().keys({
    email: joi.string().email({minDomainSegments:2,maxDomainSegments:3,tlds:{allow:["net","com","edu"]}}).required(),
    password: joi.string().required()
}).required();


export const signup = {
    body: joi.object().keys({
        fullName: generalFields.fullName.required(),
        email: generalFields.email.required(), 
        password: generalFields.password.required(),
        confirmPassword: generalFields.confirmPassword.required(), 
        phone: generalFields.phone.required(),
        gender: generalFields.gender.required()
    }).required(),
}

export const sendForgotPassword = {
    body: joi.object().keys({
        email: generalFields.email.required()
    })
}

export const verifyForgotPassword = {
    body: sendForgotPassword.body.append({
        otp: generalFields.otp.required()
    })
}

export const resetForgotPassword = {
    body: verifyForgotPassword.body.append({
        password: generalFields.password.required(),
        confirmPassword: generalFields.confirmPassword.required()
    })
}