import mongoose from "mongoose";

const tokenSchema = new mongoose.Schema({
    jti: {
        type: String,
        required: true,
        unique: true
    },
    expiresIn: {
        type: Number,
        required: true
    },
    userId: {
        ref:"User",
        type: mongoose.Schema.Types.ObjectId,
        required: true
    }
},{
    timestamps: true,
});


export const TokenModel = mongoose.models.token || mongoose.model("Token",tokenSchema);

TokenModel.syncIndexes();