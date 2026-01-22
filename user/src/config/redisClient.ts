import { createClient } from "redis";

const url = process.env.REDIS_URI || "redis://localhost:6379";

const redisClient = createClient({ url });

redisClient.on("error", (error) => console.error("Redis client error", error));

(async () => {
  try {
    await redisClient.connect();
    console.log("Connected to Redis");
  } catch (error) {
    console.error(error);
  }
})();

// Redis Client
export default redisClient;
