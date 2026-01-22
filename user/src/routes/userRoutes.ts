import express from "express";
import {
  getProfile,
  loginUser,
  verifyUser,
  getAllUsers,
  getUser,
  updateProfile,
} from "../controllers/userController.js";
import { isAuthenticated } from "../middleware/authenticate.js";

const router = express.Router();

router.post("/login", loginUser);
router.post("/verify", verifyUser);
router.get("/me", isAuthenticated, getProfile);

// GET, POST
router.route("/").get(isAuthenticated, getAllUsers);

// GET, PATCH, DELETE
router.route("/:id").get(getUser).patch(isAuthenticated, updateProfile);

export default router;
