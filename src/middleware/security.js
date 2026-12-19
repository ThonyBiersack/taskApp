import crypto from "crypto";

const isProd = process.env.NODE_ENV === "production";

const getCookieOptions = (maxAge) => ({
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    ...(typeof maxAge === "number" ? { maxAge } : {})
});

/**
 * Security headers middleware (equivalent to core Helmet protections).
 */
const securityHeaders = (req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    res.setHeader(
        "Content-Security-Policy",
        [
            "default-src 'self'",
            "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net",
            "style-src 'self' 'unsafe-inline'",
            "img-src 'self' data: blob:",
            "font-src 'self'",
            "connect-src 'self' https://cdn.jsdelivr.net",
            "object-src 'none'",
            "base-uri 'self'",
            "form-action 'self'",
            "frame-ancestors 'none'"
        ].join("; ")
    );

    if (isProd) {
        res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    }

    return next();
};

/**
 * Simple in-memory sliding-window rate limiter.
 */
const createRateLimiter = ({ windowMs = 15 * 60 * 1000, max = 10, message = "Too many requests. Please try again later." } = {}) => {
    const hits = new Map();

    // Periodically prune expired entries to prevent unbounded memory growth
    const timer = setInterval(() => {
        const now = Date.now();
        for (const [key, entry] of hits) {
            if (now > entry.resetAt) {
                hits.delete(key);
            }
        }
    }, Math.min(windowMs, 5 * 60 * 1000));
    if (typeof timer.unref === "function") {
        timer.unref();
    }

    return (req, res, next) => {
        const key = `${req.ip || "unknown"}:${req.path}`;
        const now = Date.now();
        let entry = hits.get(key);

        if (!entry || now > entry.resetAt) {
            entry = { count: 0, resetAt: now + windowMs };
            hits.set(key, entry);
        }

        entry.count += 1;

        if (entry.count > max) {
            const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000);
            res.setHeader("Retry-After", String(retryAfterSec));
            return res.status(429).render("page/handle", {
                title: "Too Many Requests",
                status: "error",
                httpStatus: 429,
                message
            });
        }

        return next();
    };
};

const authRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: "Too many authentication attempts. Please wait 15 minutes and try again."
});

const generalRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 200,
    message: "Too many requests. Please slow down and try again shortly."
});

/**
 * Double-submit cookie CSRF protection for state-changing requests.
 */
const CSRF_COOKIE = "csrf_token";

const csrfTokenMiddleware = (req, res, next) => {
    let token = req.cookies?.[CSRF_COOKIE];
    if (!token || typeof token !== "string" || token.length < 32) {
        token = crypto.randomBytes(32).toString("hex");
        res.cookie(CSRF_COOKIE, token, getCookieOptions());
    }
    res.locals.csrfToken = token;
    return next();
};

const verifyCsrf = (req, res, next) => {
    const cookieToken = req.cookies?.[CSRF_COOKIE];
    const requestToken = req.body?._csrf || req.get("x-csrf-token");

    if (
        !cookieToken ||
        !requestToken ||
        typeof cookieToken !== "string" ||
        typeof requestToken !== "string"
    ) {
        return res.status(403).render("page/handle", {
            title: "Forbidden",
            status: "error",
            httpStatus: 403,
            message: "Invalid or missing security token. Please refresh the page and try again."
        });
    }

    const cookieBuf = Buffer.from(cookieToken);
    const requestBuf = Buffer.from(requestToken);

    if (cookieBuf.length !== requestBuf.length || !crypto.timingSafeEqual(cookieBuf, requestBuf)) {
        return res.status(403).render("page/handle", {
            title: "Forbidden",
            status: "error",
            httpStatus: 403,
            message: "Invalid or missing security token. Please refresh the page and try again."
        });
    }

    return next();
};

export {
    getCookieOptions,
    securityHeaders,
    authRateLimiter,
    generalRateLimiter,
    csrfTokenMiddleware,
    verifyCsrf
};
