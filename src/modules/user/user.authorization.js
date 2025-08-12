import { roleEnum } from "../../db/models/User.model.js";

export const endPoint = {
    profile: [roleEnum.user,roleEnum.admin],
    restoreAccount: [roleEnum.admin],
    deleteAccount: [roleEnum.admin]
}