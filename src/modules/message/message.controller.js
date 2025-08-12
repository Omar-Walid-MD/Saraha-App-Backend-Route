import { Router } from "express";
import * as messageService from "./message.service.js"
import { validation } from "../../middleware/validation.middleware.js";
import * as validators from "./message.validation.js";
import { fileValidation } from "../../utils/multer/local.multer.js";
import { cloudFileUpload } from "../../utils/multer/cloud.multer.js";
import { auth, authentication, authorization } from "../../middleware/authentication.middleware.js";
import { roleEnum } from "../../db/models/User.model.js";

const router = Router({
    caseSensitive: true,
    strict: true
});

router.get("/",
    auth({accessRoles:[roleEnum.admin]}),
    messageService.getAllMessages);

router.get("/:messageId",
    authentication(),
    messageService.getMessage);

router.post("/:receiverId",
    cloudFileUpload({validation:fileValidation.image}).array("attachments",2),
    validation(validators.sendMessage),
    messageService.sendMessage);

router.post("/:receiverId/sender",
    authentication(),
    cloudFileUpload({validation:fileValidation.image}).array("attachments",2),
    validation(validators.sendMessage),
    messageService.sendMessage);

router.delete("/soft-delete/:messageId",
    authentication(),
    validation(validators.deleteMessage),
    messageService.softDeleteMessage);

router.delete("/:messageId",
    authentication(),
    validation(validators.deleteMessage),
    messageService.deleteMessage);


export default router;