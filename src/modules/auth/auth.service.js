import { providerEnum, UserModel } from "../../db/models/User.model.js";
import { asyncHandler, successResponse } from "../../utils/response.js";
import * as DBService from "../../db/service/db.service.js";
import { compareHash, generateHash } from "../../utils/security/hash.security.js";
import { generateEncryption } from "../../utils/security/encryption.security.js";
import { generateLoginCredentials, generateToken, getSignatures, signatureLevelEnum, verifyToken } from "../../utils/security/token.security.js";
import mongoose from "mongoose";
import { OAuth2Client } from "google-auth-library";
import { emailEvent } from "../../utils/events/email.events.js";
import { customAlphabet } from "nanoid";


export const signUp = asyncHandler(async (req,res,next) => {
    
    const {fullName,email,password,phone} = req.body;

    if(await DBService.findOne({model:UserModel,filter:{email}}))
    {
        return next(new Error("Email exists",{cause:409}));
    }

    const hashPassword = await generateHash({plaintext:password});
    const encPhone = await generateEncryption({plaintext:phone});

    const otp = customAlphabet("0123456789",6)();
    const confirmEmailOtp = {
        otp: await generateHash({plaintext:otp}),
        attempts: 0,
        retryDate: null,
        expirationDate: Date.now() + 2*60*1000
    }


    const user = await DBService.create({
        model: UserModel,
        data: [{fullName,email,password:hashPassword,phone:encPhone,confirmEmailOtp}]
    });

    emailEvent.emit("confirmEmail",{
        to: email,
        otp
    });

    return successResponse({res,status:201,data:{user}});
    
})

export const confirmEmail = asyncHandler(async (req,res,next) => {
    
    const {email,otp} = req.body;

    const user = await DBService.findOne({
        model: UserModel,
        filter: {
            email,
            confirmEmail: {
                $exists: false
            },
            confirmEmailOtp: {
                $exists: true
            }
        }
    });

    if(!user) return next(new Error("Invalid account or already verified",{cause:404}));


    if(user.confirmEmailOtp.retryDate)
    {
        // if ban expired
        if(user.confirmEmailOtp.retryDate <= Date.now())
        {
            const updatedUser = await DBService.updateOne({
                model: UserModel,
                filter: {email},
                update: {
                    $set: {"confirmEmailOtp.attempts":0,"confirmEmailOtp.retryDate":null}
                }
            });
        }
        // if user is still banned from making requests
        else
        {
            const minutesLeft = Math.ceil((user.confirmEmailOtp.retryDate - Date.now()) / 1000 / 60);
            return next(new Error(`Too many attempts. Please retry again after ${minutesLeft} minute${minutesLeft > 1 ? "s" : ""}.`));
        }
    }

    // if otp is invalid or expired
    if(!await compareHash({plaintext:otp,hashValue:user.confirmEmailOtp.otp}) || user.confirmEmailOtp.expirationDate < Date.now())
    {
        const updatedUser = await DBService.updateOne({
            model: UserModel,
            filter: {email},
            update: {
                $inc: {"confirmEmailOtp.attempts":1},
                $set: {"confirmEmailOtp.retryDate": user.confirmEmailOtp.attempts === 4 ? Date.now()+5*60*1000 : null }
            }
        });

        return next(new Error("Invalid or Expired OTP"));
    }

    const updatedUser = await DBService.updateOne({
        model: UserModel,
        filter: {email},
        update: {
            confirmEmail: Date.now(),
            $unset: {confirmEmailOtp: true},
            $inc: {__v: 1}
        }
    });

    return updatedUser ? successResponse({res,status:201,data:{}}) : next(new Error("Fail to confirm user email"));
});

export const resendEmail = asyncHandler(async (req,res,next) => {

    const {email} = req.body;

    const user = await DBService.findOne({
        model: UserModel,
        filter: {
            email,
            confirmEmail: {
                $exists: false
            },
            confirmEmailOtp: {
                $exists: true
            }
        }
    });

    if(!user) return next(new Error("Invalid account or already verified",{cause:404}));

    const otp = customAlphabet("0123456789",6)();

    const confirmEmailOtpUpdate = {
        otp: await generateHash({plaintext:otp}),
        expirationDate: Date.now() + 2*60*1000
    }

    const updatedUser = await DBService.updateOne({
        model: UserModel,
        filter: {email},
        update: {
            $set: {
                "confirmEmailOtp.otp":confirmEmailOtpUpdate.otp,
                "confirmEmailOtp.expirationDate":confirmEmailOtpUpdate.expirationDate,
            }
        }
    });

    emailEvent.emit("confirmEmail",{
        to: email,
        otp
    });

    return successResponse({res,status:201,message:"Re-sent OTP Email"});

});

export const login = asyncHandler(async (req,res,next) => {

    const {email,password} = req.body;
    
    const user = await DBService.findOne({
        model:UserModel,
        filter:{ email, provider: providerEnum.system }
    });

    if(!user)
    {
        return next(new Error("Invalid Login data",{cause:404}));
    }
    if(!user.confirmEmail)
    {
        return next("Please verify your account first");
    }
    
    if(!await compareHash({plaintext:password,hashValue:user.password}))
    {
        return next(new Error("Invalid Login data",{cause:404}));
    }

    const credentials = await generateLoginCredentials({user});

    return successResponse({res,data:{credentials}});
})



async function verifyGoogleAccount({idToken}={})
{
    const client = new OAuth2Client();
    const ticket = await client.verifyIdToken({
        idToken,
        audience: process.env.WEB_CLIENT_IDS.split(",")
    });
    const payload = ticket.getPayload();
    return payload;
    
}

export const signUpWithGmail = asyncHandler(async (req,res,next) => {
    
    const {idToken} = req.body;
    const {picture,name,email,email_verified} = await verifyGoogleAccount({idToken});
    if(!email_verified)
    {
        return next(new Error("account not verified",{cause:400}))
    }

    const user = await DBService.findOne({
        model: UserModel,
        filter: {email}
    });

    if(user)
    {
        if(user.provider === providerEnum.google)
        {
            return loginWithGmail(req,res,next);
        }
        return next(new Error("Email exists",{cause:409}));
    }

    const [newUser] = await DBService.create({
        model: UserModel,
        data: [{
            fullName:name,
            email,
            picture,
            confirmEmail: Date.now(),
            provider: providerEnum.google
        }]
    })

    const credentials = await generateLoginCredentials({user:newUser});
    return successResponse({res,status:201,data:{credentials}});    
})

export const loginWithGmail = asyncHandler(async (req,res,next) => {
    
    const {idToken} = req.body;
    const {email,email_verified} = await verifyGoogleAccount({idToken});
    if(!email_verified)
    {
        return next(new Error("account not verified",{cause:400}))
    }

    const user = await DBService.findOne({
        model: UserModel,
        filter: {email,provider:providerEnum.google}
    });

    if(!user)
    {
        return next(new Error("Invalid login data or invalid provider",{cause:404}));
    }

    
})

export const sendForgotPassword = asyncHandler(
    async(req,res,next) => {

        const {email} = req.body;
        const otp = customAlphabet("0123456789",6)();

        const user = await DBService.findOneAndUpdate({
            model: UserModel,
            filter: {
                email,
                confirmEmail: {$exists: true},
                deletedAt: {$exists: false},
                provider: providerEnum.system
            },
            update: {
                forgotPasswordOtp: await generateHash({plaintext:otp})
            }
        });

        if(!user) next(new Error("Invalid account",{cause:404}));

        emailEvent.emit("sendForgotPassword",{
            to:  email,
            subject: "Forgot Password",
            title: "Reset Password",
            otp
        });

        return successResponse({res,data:{}});
    }
)


export const verifyForgotPassword = asyncHandler(
    async(req,res,next) => {

        const {email, otp} = req.body;

        const user = await DBService.findOne({
            model: UserModel,
            filter: {
                email,
                confirmEmail: {$exists: true},
                deletedAt: {$exists: false},
                forgotPasswordOtp: {$exists: true},
                provider: providerEnum.system
            }
        });

        if(!user) return next(new Error("Invalid account",{cause:404}));

        if(!await compareHash({plaintext:otp,hashValue:user.forgotPasswordOtp}))
        {
            return next(new Error("Invalid OTP",{cause:400}));
        }

        return successResponse({res,data:{}});
    }
)


export const resetForgotPassword = asyncHandler(
    async(req,res,next) => {

        const {email, otp, password} = req.body;

        const user = await DBService.findOne({
            model: UserModel,
            filter: {
                email,
                confirmEmail: {$exists: true},
                deletedAt: {$exists: false},
                forgotPasswordOtp: {$exists: true},
                provider: providerEnum.system
            }
        });

        if(!user) return next(new Error("Invalid account",{cause:404}));

        if(!await compareHash({plaintext:otp,hashValue:user.forgotPasswordOtp}))
        {
            return next(new Error("Invalid OTP",{cause:400}));
        }
        
        await DBService.updateOne({
            model: UserModel,
            filter: {
                email
            },
            update: {
                password: await generateHash({plaintext:password}),
                changeCredentialsTime: new Date(),
                $unset: {
                    forgotPasswordOtp: 1
                }
            }
        });

        return successResponse({res,data:{}});
    }
)