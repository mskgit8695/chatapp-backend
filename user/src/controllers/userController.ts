import { Request, Response, NextFunction } from "express";
import catchAsync from "../config/catchAsync.js";
import redisClient from "../config/redisClient.js";
import { publishToQueue } from "../config/rabbitmq.js";
import { User } from "../model/User.js";
import { generateToken } from "../config/generateToken.js";
import { AuthenticatedRequest } from "../middleware/authenticate.js";

export const loginUser = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { email } = req.body;

    // Rate Limit Key
    const rateLimitKey = `otp:ratelimit:${email}`;
    const rateLimit = await redisClient.get(rateLimitKey);
    if (rateLimit) {
      return res.status(429).json({
        status: "fail",
        message: "Too many request, Please try again later!",
      });
    }
    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    // OTP key
    const otpKey = `otp:${email}`;
    await redisClient.set(otpKey, otp, { EX: 300 });
    await redisClient.set(rateLimitKey, "true", { EX: 60 });

    // Send message
    const message = {
      to: email,
      subject: "Your login OTP code",
      body: `Your OTP is ${otp}. It is valid for 5 minutes!`,
    };

    // Push message into the queue
    await publishToQueue("send-otp", message);

    // Prepare response to client
    return res.status(200).json({
      status: "success",
      message: "An OTP has been sent to your email",
    });
  },
);

export const verifyUser = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { email, otp: enteredOtp } = req.body;

    if (!email || !enteredOtp)
      return res.status(400).json({
        status: "fail",
        message: "Please enter correct email and otp!",
      });

    // OTP key
    const otpKey = `otp:${email}`;
    // Stored Otp
    const storedOtp = await redisClient.get(otpKey);
    if (!storedOtp || storedOtp !== enteredOtp.join(""))
      return res.status(400).json({
        status: "fail",
        message: "Please enter correct otp!",
      });

    // Create a user
    let user = await User.findOne({ email });
    if (!user) {
      const name = email.slice(0, 8);
      user = await User.create({ name, email });
    }

    // Generate token
    const token = generateToken(user);

    // Prepare response to client
    return res.status(200).json({
      status: "success",
      message: "User has verified successfully!",
      token,
      data: {
        user,
      },
    });
  },
);

export const getProfile = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const { user } = req;
    // Prepare response to client
    return res.status(200).json({
      status: "success",
      data: {
        user,
      },
    });
  },
);

export const updateProfile = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    //
    const {
      body: { name },
      user,
    } = req;

    // Update the user
    const updatedUser = await User.findByIdAndUpdate(
      user?._id,
      { name },
      { new: true },
    );

    if (!updatedUser) {
      return res.status(404).json({
        status: "fail",
        message: "User not found, please make login and update!",
      });
    }

    // Re-generate the token
    const token = generateToken(updatedUser);

    // Prepare response to client
    return res.status(200).json({
      status: "success",
      message: "User profile has been update successfully!",
      token,
      data: {
        user: updatedUser,
      },
    });
  },
);

export const getAllUsers = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const users = await User.find();
    if (!users)
      return res
        .status(404)
        .json({ status: "fail", message: "No user found!" });

    // Prepare response to client
    res.status(200).json({ status: "success", data: { users } });
  },
);

export const getUser = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const {
      params: { id },
    } = req;

    // Fetch user
    const user = await User.findById(id);
    if (!user)
      return res
        .status(404)
        .json({ status: "fail", message: "No user found!" });

    // Prepare response to client
    res.status(200).json({ status: "success", user });
  },
);
