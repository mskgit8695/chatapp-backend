import { NextFunction, Request, Response } from "express";
import catchAsync from "../config/catchAsync.js";
import { verifyToken } from "../config/generateToken.js";
import { IUser } from "../model/User.js";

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
      throw new Error("Invalid token");
    }

    // 2) Verification token
    const decoded = verifyToken(token);
    if (!decoded || !decoded?.user) {
      return res.status(401).json({ status: "fail", message: "Invalid token" });
    }

    // Set user into req obj
    req.user = decoded.user;

    next();
  },
);
