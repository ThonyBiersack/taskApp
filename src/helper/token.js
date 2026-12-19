import jwt from "jsonwebtoken";

const generate = (user) => {
    return jwt.sign(
        {
            userId: String(user._id),
            username: user.username
        },
        process.env.KEY,
        {
            algorithm: 'HS256',
            expiresIn: '5h'
        }
    );
};

export default generate;