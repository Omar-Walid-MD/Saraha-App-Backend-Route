import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
    content: {
        type: String,
        minLength: 2,
        maxLength: 200000,
        required: function()
        {
            return !(this.attachments?.length);
        }
    },

    attachments: [
        {
            secure_url: String,
            public_id: String,
        }
    ],
    receiverId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    senderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
    },
    deletedAt: Date
},{
    timestamps: true
});


export const MessageModel = mongoose.models.message || mongoose.model("message",messageSchema);

MessageModel.syncIndexes();