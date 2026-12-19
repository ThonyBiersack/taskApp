import jwt from "jsonwebtoken";
import { getCookieOptions } from "./security.js";

const verifikasi = (req, res, next) => {
    try {
        const token = req.cookies?.token;

        if (!token || typeof token !== "string") {
            return res.status(401).render('page/handle', {
                title: 'Unauthorized',
                status: 'unauthorized',
                httpStatus: 401,
                message: 'Please log in first.'
            });
        }

        const decoded = jwt.verify(token, process.env.KEY, {
            algorithms: ['HS256']
        });

        if (!decoded?.userId || !decoded?.username) {
            res.clearCookie('token', getCookieOptions());
            return res.status(401).redirect('/');
        }

        req.user = decoded;
        res.locals.currentUser = decoded;

        return next();
    } catch {
        res.clearCookie('token', getCookieOptions());
        return res.status(401).redirect('/');
    }
};

export default verifikasi;