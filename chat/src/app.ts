import express from "express";
import chatRoutes from "./routes/chatRoutes.js";
import { app } from "./config/socket.js";
import cors from "cors";

app.use(express.json());

app.use(cors());

app.use("/api/v1/chats", chatRoutes);

// export default app;
