import { NextFunction, Response } from "express";
import axios from "axios";
import catchAsync from "../config/catchAsync.js";
import { AuthenticatedRequest } from "../middlewares/authenticate.js";
import { Chat } from "../models/Chat.js";
import { Messages } from "../models/Messages.js";
import { getReceiverSocketId, io } from "../config/socket.js";

const USER_SERVICE = process.env.USER_SERVICE as string;

export const createNewChat = catchAsync(
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const userId = req.user?._id;
    const { otherUserId } = req.body;

    if (!otherUserId)
      return res
        .status(400)
        .json({ status: "fail", message: "Other user also required!" });

    // Check if a chat already exists
    const existingChat = await Chat.findOne({
      users: { $all: [userId, otherUserId], $size: 2 },
    });
    if (existingChat)
      return res.status(200).json({
        status: "success",
        message: "Chat already exists.",
        chatId: existingChat.id,
      });

    // Create a new chat
    const newChat = await Chat.create({ users: [userId, otherUserId] });

    return res.status(201).json({
      status: "success",
      message: "A new chat initiated",
      chatId: newChat.id,
    });
  },
);

export const getAllChats = catchAsync(
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const userId = req.user?._id;
    if (!userId)
      return res
        .status(400)
        .json({ status: "fail", message: "Not authenticated!" });

    // Fetch chats
    const chats = await Chat.find({ users: userId }).sort({ updatedAt: -1 });

    // Find the other user
    const chatWithUsers = await Promise.all(
      chats.map(async (chat) => {
        const otherUserId = chat.users.find((id) => id !== userId);

        // Fetch unseen count
        const unseenCount = await Messages.countDocuments({
          chatId: chat.id,
          sender: { $ne: userId },
          seen: false,
        });

        try {
          // Fetch user data from user service
          const { data } = await axios.get(
            `${USER_SERVICE}/api/v1/users/${otherUserId}`,
          );

          return {
            user: data.user,
            chat: {
              ...chat.toObject(),
              latestMessage: chat.latestMessage || null,
              unseenCount,
            },
          };
        } catch (error) {
          console.error(error);
          return {
            user: { _id: otherUserId, name: "Unknown User" },
            chat: {
              ...chat.toObject(),
              latestMessage: chat.latestMessage || null,
              unseenCount,
            },
          };
        }
      }),
    );

    return res.status(200).json({ chats: chatWithUsers });
  },
);

export const sendMessage = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const senderId = req.user?._id;
    const { chatId, text } = req.body;
    const imageFile = req.file;

    if (!senderId)
      return res
        .status(401)
        .json({ status: "fail", message: "Unauthorized access!" });

    if (!chatId)
      return res
        .status(400)
        .json({ status: "fail", message: "ChatId required!" });

    if (!text && !imageFile)
      return res
        .status(400)
        .json({ status: "fail", message: "Either text or image is required!" });

    const chat = await Chat.findById(chatId);
    if (!chat)
      return res
        .status(404)
        .json({ status: "fail", message: "Chat not found!" });

    const isSenderInChat = chat.users.some(
      (userId) => userId.toString() === senderId.toString(),
    );
    if (!isSenderInChat)
      return res.status(403).json({
        status: "fail",
        message: "You are not a participant of this chat!",
      });

    const otherUserId = chat.users.find(
      (userId) => userId.toString() !== senderId.toString(),
    );
    if (!otherUserId)
      return res.status(401).json({ status: "fail", message: "No other user" });

    //Socket setup
    const receiverSocketId = getReceiverSocketId(otherUserId.toString());
    let isReceiverInChat = false;

    if (receiverSocketId) {
      const receiverSocket = io.sockets.sockets.get(receiverSocketId);
      if (receiverSocket && receiverSocket.rooms.has(chatId)) {
        isReceiverInChat = true;
      }
    }

    let messageData: any = {
      chatId,
      sender: senderId,
      seen: isReceiverInChat,
      seenAt: isReceiverInChat ? Date.now() : undefined,
    };

    if (imageFile) {
      messageData.image = {
        url: imageFile.path,
        publicId: imageFile.filename,
      };
      messageData.messageType = "image";
      messageData.text = text || "";
    } else {
      messageData.messageType = "text";
      messageData.text = text;
    }

    const message = new Messages(messageData);
    const savedMessage = await message.save();
    const latestMessageText = imageFile ? "📷 Image" : text;

    await Chat.findByIdAndUpdate(
      chatId,
      {
        latestMessage: {
          text: latestMessageText,
          sender: senderId,
        },
        updatedAt: Date.now(),
      },
      { new: true },
    );

    // emit to sockets
    io.to(chatId).emit("newMessage", savedMessage);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("newMessage", savedMessage);
    }

    const senderSocketId = getReceiverSocketId(senderId.toString());
    if (senderSocketId) {
      io.to(senderSocketId).emit("newMessage", savedMessage);
    }

    if (isReceiverInChat && senderSocketId) {
      io.to(senderSocketId).emit("messageSeen", {
        chatId,
        seenBy: otherUserId,
        messageIds: [savedMessage._id],
      });
    }

    return res.status(201).json({
      message: savedMessage,
      sender: senderId,
    });
  },
);

export const getMessagesByChatId = catchAsync(
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const userId = req.user?._id;
    const { chatId } = req.params;
    if (!userId)
      return res
        .status(401)
        .json({ status: "fail", message: "Unauthorized access!" });

    if (!chatId)
      return res
        .status(400)
        .json({ status: "fail", message: "ChatId required!" });

    const chats = await Chat.findById(chatId);
    if (!chats)
      return res
        .status(404)
        .json({ status: "fail", message: "Chats not found!" });

    const isSenderInChat = chats.users.some(
      (id) => id.toString() === userId.toString(),
    );
    if (!isSenderInChat)
      return res.status(403).json({
        status: "fail",
        message: "You are not a participant of this chat!",
      });

    const messagesToMarkSeen = await Messages.find({
      chatId,
      sender: { $ne: userId },
      seen: false,
    });

    await Messages.updateMany(
      {
        chatId,
        sender: { $ne: userId },
        seen: false,
      },
      {
        seen: true,
        seenAt: Date.now(),
      },
    );

    const messages = await Messages.find({ chatId }).sort({ createdAt: 1 });

    const otherUserId = chats.users.find(
      (id) => id.toString() !== userId.toString(),
    );
    if (!otherUserId)
      return res.status(401).json({ status: "fail", message: "No other user" });

    try {
      // Fetch user data from user service
      const { data } = await axios.get(
        `${USER_SERVICE}/api/v1/users/${otherUserId}`,
      );

      // Socket
      if (messagesToMarkSeen.length > 0) {
        const otherUserSocketId = getReceiverSocketId(otherUserId.toString());
        if (otherUserSocketId) {
          io.to(otherUserSocketId).emit("messageSeen", {
            chatId,
            seenBy: userId,
            messageIds: messagesToMarkSeen.map((msg) => msg._id),
          });
        }
      }

      return res.json({ messages, user: data });
    } catch (error) {
      console.log(error);
      return res.json({
        messages,
        user: { _id: otherUserId, name: "Unknown User" },
      });
    }
  },
);
