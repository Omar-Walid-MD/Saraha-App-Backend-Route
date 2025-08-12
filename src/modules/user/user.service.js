import { roleEnum, UserModel } from "../../db/models/User.model.js";
import { asyncHandler, successResponse } from "../../utils/response.js";
import { decryptEncryption, generateEncryption } from "../../utils/security/encryption.security.js";
import { createRevokeToken, generateLoginCredentials, logoutEnum } from "../../utils/security/token.security.js";
import * as DBService from "../../db/service/db.service.js";
import { cloud, deleteFolderByPrefix, deleteResources, destroyFile, uploadFile, uploadFiles } from "../../utils/multer/cloudinary.js";
import { compareHash, generateHash } from "../../utils/security/hash.security.js";

export const profile = asyncHandler(async (req,res,next) => {

    const user = await DBService.findById({
        model: UserModel,
        id: req.user._id,
        populate: [{path:"messages"}]
    });

    if(!user) return next(new Error("Invalid or unverified account",{cause:404}));

    user.phone = await decryptEncryption({ciphertext:user.phone});

    return successResponse({res,data:{user}});
});

export const shareProfile = asyncHandler(async (req,res,next) => {

    const {userId} = req.params;

    const user = await DBService.findOne({
        model: UserModel,
        filter: {
            _id: userId,
            confirmEmail: {$exists:true}
        }
    });

    if(!user) return next(new Error("Invalid or unverified account",{cause:404}));
    
    user.phone = await decryptEncryption({ciphertext:user.phone});
    
    return successResponse({res,data:{user}});
});

export const getNewLoginCredentials = asyncHandler(async (req,res,next) => {

    const credentials = await generateLoginCredentials({user:req.user});    

    return successResponse({res,data:{credentials}});
});


export const updateBasicInfo = asyncHandler(async (req,res,next) => {

    if(req.body.phone)
    {
        req.body.phone = await generateEncryption({plaintext:req.body.phone});
    }

    if(req.body.fullName)
    {
        const [firstName, lastName] = req.body.fullName.split(" ");
        req.body.firstName = firstName;
        req.body.lastName = lastName;
        delete req.body.fullName;
    }

    const user = await DBService.findOneAndUpdate({
        model: UserModel,
        filter: {
            _id: req.user._id,
        },
        update: req.body,
        options: {
            new: true
        }
    });

    if(!user) return next(new Error("Invalid or unverified account",{cause:404}))
    
    return successResponse({res,data:{user}});
});

export const freezeAccount = asyncHandler(async (req,res,next) => {

    const {userId} = req.params;

    if(userId && req.user.role !== roleEnum.admin)
    {
        return next(new Error("Not Authorized",{cause:403}));
    }

    const user = await DBService.findOneAndUpdate({
        model: UserModel,
        filter: {
            _id: userId || req.user._id,
            deletedAt: {$exists:false}
        },
        update: {
            $unset: {
                restoredAt: 1,
                restoredBy: 1
            },
            changeCredentialsTime: new Date(),
            deletedAt: Date.now(),
            deletedBy: req.user._id
        }
    });

    if(!user) return next(new Error("Invalid or unverified account",{cause:404}))
    
    return successResponse({res,data:{user:req.user}});
});

export const restoreAccount = asyncHandler(async (req,res,next) => {

    const {userId} = req.params;

    const user = await DBService.findOneAndUpdate({
        model: UserModel,
        filter: {
            _id: userId,
            deletedAt: {$exists:true},
            deletedBy: {$ne: userId}
        },
        update: {
            $unset: {
                deletedAt: 1,
                deletedBy: 1
            },
            restoredAt: Date.now(),
            restoredBy: req.user._id
        }
    });

    if(!user) return next(new Error("Invalid or unverified account",{cause:404}))
    
    return successResponse({res,data:{user:req.user}});
});

export const deleteAccount = asyncHandler(async (req,res,next) => {

    const {userId} = req.params;

    const user = await DBService.deleteOne({
        model: UserModel,
        filter: {
            _id: userId,
            deletedAt: {$exists:true}
        }
    });

    if(!user.deletedCount) return next(new Error("Invalid or unverified account",{cause:404}))
    else 
    {
        await deleteFolderByPrefix({prefix:`user/${userId}`});
    }
    return successResponse({res,data:{user:req.user}});
});


export const updatePassword = asyncHandler(async (req,res,next) => {

    const {oldPassword,password,flag} = req.body;

    if(!await compareHash({plaintext:oldPassword,hashValue:req.user.password}))
    {
        return next(new Error("Invalid old password",{cause:404}));
    }

    if(req.user.oldPasswords?.length)
    {
        for (const hashPassword of req.user.oldPasswords)
        {
            if(await compareHash({plaintext:password,hashValue:hashPassword}))
            {
                return next(new Error("Cannot reuse old password",{cause:404}));
            }
        }
    }

    let updatedData = {};
    switch (flag)
    {
        case logoutEnum.signOutFromAllDevices:
            updatedData.changeCredentialsTime = new Date();
            break;
        
        case logoutEnum.signOut:
            await createRevokeToken({req});
            break;
    
        default:
            break;
    }

    const user = await DBService.findOneAndUpdate({
        model: UserModel,
        filter: {
            _id: req.user._id
        },
        update: {
            ...updatedData,
            password: await generateHash({plaintext:password}),
            $push: {oldPasswords: req.user.password}
        },
        options: {
            new: true
        }
    });

    return successResponse({res,data:{user}});
});

export const profileImage = asyncHandler(async (req,res,next) => {

    const {secure_url, public_id} = await uploadFile({file:req.file,path:`user/${req.user._id}`});
    
    const user = await DBService.findOneAndUpdate({
        model: UserModel,
        filter: {
            _id: req.user._id
        },
        update: {
            picture: {secure_url, public_id}
        },
        options: {
            new: false
        }
    });

    if(user?.picture?.public_id)
    {
        await destroyFile({public_id:user.picture.public_id});
    }

    return successResponse({res,data:{user}});
});

export const profileCoverImages = asyncHandler(async (req,res,next) => {

    const attachments = await uploadFiles({files:req.files,path:`user/${req.user._id}/cover`});
    const user = await DBService.findOneAndUpdate({
        model: UserModel,
        filter: {
            _id: req.user._id
        },
        update: {
            coverImages: attachments
        },
        options: {
            new: false
        }
    });

    if(user?.coverImages?.length)
    {
        await deleteResources({
            public_ids: user.coverImages.map((coverImage) => coverImage.public_id)
        });
    }

    return successResponse({res,data:{user}});
});

export const logout = asyncHandler(async (req,res,next) => {

    const {flag} = req.body;
    let statusCode = 200;

    switch (flag)
    {
        case logoutEnum.signOutFromAllDevices:
            await DBService.updateOne({
                model: UserModel,
                filter: {
                    _id: req.decoded._id
                },
                data: {
                    changeCredentialsTime: new Date()
                }
            })
            break;
    
        default:
            await createRevokeToken({req});
            statusCode = 201;
            break;
    }

    return successResponse({res,status:statusCode,data:{flag}});
});