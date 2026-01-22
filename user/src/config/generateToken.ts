import jwt, { JwtPayload, SignOptions } from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET as string;
const JWT_EXPIRY = process.env.JWT_EXPIRY as string;

export const generateToken = (user: any) => {
  return jwt.sign({ user }, JWT_SECRET, {
    expiresIn: JWT_EXPIRY,
  } as SignOptions);
};

export const verifyToken = (token: any) =>
  jwt.verify(token, JWT_SECRET) as JwtPayload;
