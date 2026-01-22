import "dotenv/config";
import app from "./app.js";
import { sendOtpConsumer } from "./consumer.js";

// Start consumer
sendOtpConsumer();

app.listen(process.env.PORT, () => {
  console.log(`Server is running on port ${process.env.PORT}`);
});
