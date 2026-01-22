import "dotenv/config";
import app from "./app.js";
import connectDb from "./config/db.js";
import { connectRabbitMQ } from "./config/rabbitmq.js";
import redisClient from "./config/redisClient.js";

// Connect to DB
connectDb();

// Connect to Redis
console.log(redisClient);

// Connect to RabbitMQ
connectRabbitMQ();

const port = process.env.PORT || 5000;

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
