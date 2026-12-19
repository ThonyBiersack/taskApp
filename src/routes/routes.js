import express from 'express';
import {
    loginFormController,
    loginController,
    registController,
    formRegController,
    forgetFormController,
    forgetController,
    logOutController,
} from '../controller/userController.js';
import {
    handleController,
    dashboardController,
    taskController,
    updateTaskController,
} from "../controller/uiController.js";
import verifikasi from '../middleware/authentication.js';
import { authRateLimiter, verifyCsrf } from '../middleware/security.js';

const router = express.Router();

router.route('/')
    .get(loginFormController)
    .post(authRateLimiter, verifyCsrf, loginController)

router.route('/register')
    .get(formRegController)
    .post(authRateLimiter, verifyCsrf, registController);

router.route('/forgot-password')
    .get(forgetFormController)
    .post(authRateLimiter, verifyCsrf, forgetController);

router.route('/handle')
    .get(handleController);

router.route('/dashboard')
    .get(verifikasi, dashboardController)

router.route('/logout')
    .get(logOutController)
    .post(verifyCsrf, logOutController)

router.route('/tasks')
    .post(verifikasi, verifyCsrf, taskController)

router.route('/tasks/:id')
    .post(verifikasi, verifyCsrf, updateTaskController)

// router.route('/admin')
//     .get(verifikasi, adminController)

export default router;