import "dotenv/config";
import express from "express";
import cors from "cors";
import connectDb from "./config/db.js";
import chatRoutes from "./routes/chatRoutes.js";
import { app, server } from "./config/socket.js";

app.use(cors());

// Connect to DB
connectDb();

app.use(express.json());

app.use("/api/v1/chats", chatRoutes);

server.listen(process.env.PORT, () => {
  console.log(`Server is running on ${process.env.PORT}`);
});
