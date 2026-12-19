import Users from "../database/userSchema.js";
import * as v from "../validation/validator.js";
import generate from "../helper/token.js";
import bcrypt from "bcrypt";
import { getCookieOptions } from "../middleware/security.js";

// Precomputed dummy bcrypt hash (cost 12) to keep login timing consistent when user is not found
const DUMMY_PASSWORD_HASH = "$2b$12$C6UzMDM.H6dfI/f/IKxGhu6L0iP7G1rY2VQeH/1J2w8C9a4b5c6d7";

const loginFormController = async (req, res) => {
    try {
        return res.render('page/login', { title: 'login' });
    } catch {
        return res.status(500).render('page/handle', {
            title: 'Server Error',
            status: 'error',
            httpStatus: 500,
            message: 'Unable to load login page. Please try again later.'
        });
    }
};

const loginController = async (req, res) => {
    try {
        const login = v.Login.safeParse(req.body);

        if (!login.success) {
            return res.status(400).render('page/handle', {
                title: 'Invalid input',
                status: 'error',
                httpStatus: 400,
                message: v.formatValidationError(login.error),
            });
        }

        const { username, password } = login.data;
        const cari = await Users.findOne({ username });

        const passwordHash = cari ? cari.password : DUMMY_PASSWORD_HASH;
        const isValid = await bcrypt.compare(password, passwordHash);

        if (!cari || !isValid) {
            return res.status(401).render('page/handle', {
                title: 'Login failed',
                status: 'unauthorized',
                httpStatus: 401,
                message: 'Username or password is wrong, please try again.'
            });
        }

        const token = generate(cari);
        res.cookie("token", token, getCookieOptions(5 * 60 * 60 * 1000));

        return res.redirect(303, '/dashboard');
    } catch {
        return res.status(500).render('page/handle', {
            title: 'Server error',
            status: 'error',
            httpStatus: 500,
            message: 'Try again in a few moments.'
        });
    }
};

const formRegController = async (req, res) => {
    try {
        return res.render('page/signup', { title: 'register' });
    } catch {
        return res.status(500).render('page/handle', {
            title: 'Server Error',
            status: 'error',
            httpStatus: 500,
            message: 'Unable to load registration page. Please try again later.'
        });
    }
};

const registController = async (req, res) => {
    try {
        const newUser = v.Register.safeParse(req.body);

        if (!newUser.success) {
            return res.status(400).render('page/handle', {
                title: 'Registration error',
                status: 'error',
                httpStatus: 400,
                message: v.formatValidationError(newUser.error),
            });
        }

        const { name, username, email, password } = newUser.data;
        const enkrip = await bcrypt.hash(password, 12);

        await Users.create({
            name,
            username,
            email,
            password: enkrip,
            role: 'user'
        });

        return res.redirect(303, '/handle?status=success&code=account-created');
    } catch (error) {
        if (error?.code === 11000) {
            return res.status(409).render('page/handle', {
                title: 'Registration error',
                status: 'error',
                httpStatus: 400,
                message: 'Username or email is already in use.'
            });
        }

        return res.status(500).render('page/handle', {
            title: 'Registration error',
            status: 'error',
            httpStatus: 500,
            message: 'Try again in a few moments.'
        });
    }
};

const forgetFormController = async (req, res) => {
    try {
        return res.render('page/forgetPass', { title: 'change password' });
    } catch {
        return res.status(500).render('page/handle', {
            title: 'Error',
            status: 'error',
            httpStatus: 500,
            message: 'Try again in a few moments.'
        });
    }
};

const forgetController = async (req, res) => {
    try {
        const reset = v.ResetPassword.safeParse(req.body);

        if (!reset.success) {
            return res.status(400).render('page/handle', {
                title: 'Password change failed',
                status: 'error',
                httpStatus: 400,
                message: v.formatValidationError(reset.error),
            });
        }

        const { username, oldPassword, newPassword } = reset.data;
        const user = await Users.findOne({ username });

        const passwordHash = user ? user.password : DUMMY_PASSWORD_HASH;
        const matches = await bcrypt.compare(oldPassword, passwordHash);

        if (!user || !matches) {
            return res.status(401).render('page/handle', {
                title: 'Password change failed',
                status: 'unauthorized',
                httpStatus: 401,
                message: 'Username or current password is incorrect.'
            });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 12);
        await Users.updateOne({ _id: user._id }, { $set: { password: hashedPassword } });

        res.clearCookie('token', getCookieOptions());
        return res.redirect(303, '/handle?status=success&code=password-updated');
    } catch {
        return res.status(500).render('page/handle', {
            title: 'Server error',
            status: 'error',
            httpStatus: 500,
            message: 'Try again in a few moments.'
        });
    }
};

// fallback
const notFoundController = async (req, res) => {
    return res.status(404).render('page/handle', {
        title: "Page Not Found",
        status: "not-found",
        httpStatus: 404,
        message: "The page you are looking for does not exist. Please check the URL and try again."
    });
};

const logOutController = async (req, res) => {
    try {
        res.clearCookie('token', getCookieOptions());
        return res.redirect(303, '/');
    } catch {
        return res.status(500).render('page/handle', {
            title: 'Server error',
            status: 'error',
            httpStatus: 500,
            message: 'Try again in a few moments.'
        });
    }
};

export {
    loginFormController,
    registController,
    formRegController,
    notFoundController,
    loginController,
    forgetFormController,
    forgetController,
    logOutController
};
