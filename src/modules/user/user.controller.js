import { Router } from "express";
import * as userService from "./user.service.js";
import { auth, authentication, authorization } from "../../middleware/authentication.middleware.js";
import { tokenTypeEnum } from "../../utils/security/token.security.js";
import { endPoint } from "./user.authorization.js";
import { validation } from "../../middleware/validation.middleware.js";
import * as validators from "./user.validation.js";
import { fileValidation } from "../../utils/multer/local.multer.js";
import { cloudFileUpload } from "../../utils/multer/cloud.multer.js";

const router = Router();

router.get("/",
    auth({accessRoles:endPoint.profile}),
    userService.profile);

router.get("/refresh-token",
    authentication({tokenType:tokenTypeEnum.refresh}),
    userService.getNewLoginCredentials);

router.get("/:userId",
    validation(validators.shareProfile),
    userService.shareProfile);

router.patch("/",
    authentication(),
    validation(validators.updateBasicInfo),
    userService.updateBasicInfo);

router.patch("/:userId/restore-account",
    auth({accessRoles:endPoint.restoreAccount}),
    validation(validators.restoreAccount),
    userService.restoreAccount);

router.patch("/password",
    authentication(),
    validation(validators.updatePassword),
    userService.updatePassword);

router.patch("/profile-image",
    authentication(),
    cloudFileUpload({
        validation:fileValidation.image
    }).single("image"),
    userService.profileImage);

router.patch("/profile-cover-images",
    authentication(),
    cloudFileUpload({
        validation:[...fileValidation.image,fileValidation.document[0]]
    }).array("images",2),
    validation(validators.profileCoverImage),
    userService.profileCoverImages);

router.delete("/:userId",
    auth({accessRoles:endPoint.deleteAccount}),
    validation(validators.deleteAccount),
    userService.deleteAccount);

router.delete("/{:userId}/freeze-account",
    authentication(),
    validation(validators.freezeAccount),
    userService.freezeAccount);

router.post("/logout",
    authentication(),
    validation(validators.logout),
    userService.logout);

export default router;