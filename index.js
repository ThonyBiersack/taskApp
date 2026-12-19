import express from "express";
import "dotenv/config";
import koneksi from "./src/database/conn.js";
import expressLayouts from "express-ejs-layouts";
import router from "./src/routes/routes.js";
import cookieParser from "cookie-parser";
import { notFoundController } from "./src/controller/userController.js";
import activeLinkMiddleware from "./src/middleware/activeLinkMiddleware.js";
import {
    securityHeaders,
    generalRateLimiter,
    csrfTokenMiddleware
} from "./src/middleware/security.js";

if (!process.env.KEY || process.env.KEY.length < 16) {
    throw new Error("Environment variable KEY must be set and at least 16 characters long.");
}
if (!process.env.URI) {
    throw new Error("Environment variable URI must be set.");
}

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.set('view engine', 'ejs');
app.set('views', './src/views');
app.use(expressLayouts);
app.set('layout', 'main/main');

app.use(securityHeaders);
app.use(generalRateLimiter);
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());
app.use(express.static('public'));
app.use('/vendor/bootstrap', express.static('node_modules/bootstrap/dist'));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(csrfTokenMiddleware);
app.use(activeLinkMiddleware);
app.use('/', router);
app.use(notFoundController);
koneksi();

app.listen(process.env.PORT, () => {
    console.log(`server berjalan di http://${process.env.HOST}:${process.env.PORT}`);
});
