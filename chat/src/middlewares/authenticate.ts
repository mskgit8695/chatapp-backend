import { NextFunction, Request, Response } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import catchAsync from "../config/catchAsync.js";

const JWT_SECRET = process.env.JWT_SECRET as string;

interface IUser extends Document {
  _id: string;
  name: string;
  email: string;
}

export interface AuthenticatedRequest extends Request {
  user?: IUser | null;
}

export const isAuthenticated = catchAsync(
  async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void | any> => {
    let token;
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token || token === "undefined") {
      return res
        .status(401)
        .json({ status: "fail", message: "Unautherized token!" });
    }

    // 2) Verification token
    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
    if (!decoded || !decoded.user) {
      return res.status(401).json({ status: "fail", message: "Invalid token" });
    }

    // Set user into req obj
    req.user = decoded.user;

    next();
  },
);
