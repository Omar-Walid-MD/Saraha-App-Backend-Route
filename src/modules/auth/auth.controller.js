import { Router } from "express";
import * as authService from "./auth.service.js";
import { authentication } from "../../middleware/authentication.middleware.js";
import { validation } from "../../middleware/validation.middleware.js";
import * as validators from "./auth.validation.js";
const router = Router();


router.post("/signup",validation(validators.signup),authService.signUp);
router.post("/login",authService.login);
router.post("/signup/gmail",authService.signUpWithGmail);

router.patch("/confirm-email",authService.confirmEmail);
router.patch("/resend-email",authService.resendEmail);
router.patch("/send-forgot-password",validation(validators.sendForgotPassword),authService.sendForgotPassword);
router.patch("/verify-forgot-password",validation(validators.verifyForgotPassword),authService.verifyForgotPassword);
router.patch("/reset-forgot-password",validation(validators.resetForgotPassword),authService.resetForgotPassword);

export default router;