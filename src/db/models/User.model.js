import mongoose from "mongoose";

export const genderEnum = {male:"male",female:"female"};
export const roleEnum = {user:"user",admin:"admin"};
export const providerEnum = {system:"system",google:"google"}

const userSchema = new mongoose.Schema({
    firstName: {
        type: String,
        required: true,
        minLength: 2,
        maxLength: [20,"firstName max length is 20 character. You have entered {VALUE}."]
    },
    lastName: {
        type: String,
        required: true,
        minLength: 2,
        maxLength: [20,"lastName max length is 20 character. You have entered {VALUE}."]
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    phone: {
        type: String,
        required: function() {
            return this.provider === providerEnum.system;
        }
    },
    password: {
        type: String,
        required: function() {
            return this.provider === providerEnum.system;
        }
    },
    gender: {
        type: String,
        enum: {
            values:Object.values(genderEnum),
            message:`Gender only allowed values:${Object.values(genderEnum)}`
        },
        default: genderEnum.male
    },
    role: {
        type: String,
        enum: Object.values(roleEnum),
        default: roleEnum.user
    },
    provider: {
        type: String,
        enum: Object.values(providerEnum),
        default: providerEnum.system
    },
    confirmEmail: Date,
    confirmEmailOtp: mongoose.Schema({
        otp: String,
        expirationDate: Number,
        attempts: Number,
        retryDate: Number
    }),
    forgotPasswordOtp: String,
    changeCredentialsTime: Date,
    picture: {
        secure_url: String,
        public_id: String
    },
    coverImages: [
        {
            secure_url: String,
            public_id: String
        }
    ],
    oldPasswords: [String],

    deletedAt: Date,
    deletedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "user"
    },

    restoredAt: Date,
    restoredBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "user"
    }
},{
    timestamps: true,
    toObject: {virtuals:true},
    toJSON: {virtuals:true}
});
userSchema.virtual("fullName").set(function(value)
{
    const [firstName,lastName] = value?.split(" ") || [];
    this.set({firstName,lastName});
}).get(function()
{
    return this.firstName + " " + this.lastName;
});

userSchema.virtual("messages",{
    localField: "_id",
    foreignField:"receiverId",
    ref: "message"
})


export const UserModel = mongoose.models.user || mongoose.model("user",userSchema);

UserModel.syncIndexes();