import { asyncHandler, successResponse } from "../../utils/response.js";
import * as DBService from "../../db/service/db.service.js";
import { UserModel } from "../../db/models/User.model.js";
import { MessageModel } from "../../db/models/Message.model.js";
import { destroyFile, uploadFiles } from "../../utils/multer/cloudinary.js";


export const sendMessage = asyncHandler(
    async (req,res,next) => {

        if(!req.body.content && !req.files)
        {
            return next(new Error("Message content is required"));
        }

        const {receiverId} = req.params;

        const user = await DBService.findOne({
            model: UserModel,
            filter: {
                _id: receiverId,
                confirmEmail: {$exists: true},
                deletedAt: {$exists:false}
            }
        });

        if(!user)
        {
            return next(new Error("Invalid Recipient Account",{cause:404}))
        }

        const {content} = req.body;
        let attachments = [];
        if(req.files)
        {
            attachments = await uploadFiles({files:req.files,path:`messages/${receiverId}`})
        }

        const message = await DBService.create({
            model: MessageModel,
            data: [{
                content,
                receiverId,
                attachments,
                senderId: req?.user?._id
            }]
        })

        return successResponse({res,status:200,data:{message}});
    }
)

export const getAllMessages = asyncHandler(
    async(req,res,next) => {

        const messages = await DBService.find({
            model: MessageModel
        });

        return successResponse({res,status:200,data:{messages}});
    }
)

export const getMessage = asyncHandler(
    async(req,res,next) => {

        const {messageId} = req.params;

        const message = await DBService.findById({
            model: MessageModel,
            id: messageId
        });

        if(!message) return next(new Error("Message not found",{cause:404}));

        return successResponse({res,status:200,data:{message}});
    }
)

export const softDeleteMessage = asyncHandler(async (req,res,next) => {

    const {messageId} = req.params;

    const message = await DBService.findOneAndUpdate({
        model: MessageModel,
        filter: {
            _id: messageId,
            deletedAt: {$exists:false},
            receiverId: req.user._id
        },
        update: {
            deletedAt: Date.now(),
        }
    });

    if(!message) return next(new Error("Message not found",{cause:404}));
    
    return successResponse({res,data:{message}});
});

export const deleteMessage = asyncHandler(async (req,res,next) => {

    const {messageId} = req.params;

    const message = await DBService.findOne({
        model: MessageModel,
        filter: {
            _id: messageId,
            receiverId: req.user._id,
            deletedAt: {$exists:true}
        }
    });

    if(!message) return next(new Error("Message not found",{cause:404}));

    const deletedMessage = await DBService.deleteOne({
        model: MessageModel,
        filter: {
            _id: messageId,
            receiverId: req.user._id,
            deletedAt: {$exists:true}
        }
    });

    for (const attachment of message.attachments) {
        await destroyFile({public_id:attachment.public_id});
    }
    
    return successResponse({res,data:{user:req.user}});
});

