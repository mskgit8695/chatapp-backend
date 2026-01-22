import { Router } from "express";
import {
  createNewChat,
  getAllChats,
  getMessagesByChatId,
  sendMessage,
} from "../controllers/chatController.js";
import { isAuthenticated } from "../middlewares/authenticate.js";
import { uploadImage } from "../middlewares/multer.js";

const router = Router();

// IS AUTHENTICATED
router.use(isAuthenticated);

// GET, POST
router.route("/").get(getAllChats).post(createNewChat);

// SEND & FETCH MSG
router.route("/message").post(uploadImage, sendMessage);
router.route("/message/:chatId").get(getMessagesByChatId);

export default router;
