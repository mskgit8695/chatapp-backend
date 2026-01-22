import amqp from "amqplib";
import nodemailer from "nodemailer";

export const sendOtpConsumer = async () => {
  try {
    // Create connection
    const connection = await amqp.connect({
      protocol: "amqp",
      hostname: process.env.RABBIT_MQ_HOST,
      username: process.env.RABBIT_MQ_USER,
      password: process.env.RABBIT_MQ_PASS,
      port: Number(process.env.RABBIT_MQ_PORT),
    });

    // Create channel
    const channel = await connection.createChannel();

    // Queue name
    const queueName = process.env.RABBIT_MQ_QUEUENAME || "send-otp";

    await channel.assertQueue(queueName, {
      durable: true,
    });

    console.log(`✅ Mail service consumer started, listening for OTP mail`);

    // Consuming message
    channel.consume(queueName, async (message) => {
      if (message) {
        try {
          // Process message
          const { to, subject, body } = JSON.parse(message.content.toString());

          // Create transport
          const transport = nodemailer.createTransport({
            host: process.env.EMAIL_HOST,
            port: Number(process.env.EMAIL_PORT),
            auth: {
              user: process.env.EMAIL_USER,
              pass: process.env.EMAIL_PASS,
            },
          });

          // Send mail
          await transport.sendMail({
            from: "Chatapp",
            to,
            subject,
            text: body,
          });

          // Acknowledge
          channel.ack(message);

          console.log(`OTP has been sent to ${to}`);
        } catch (error) {
          console.error("Error while processing message", error);
        }
      }
    });
  } catch (error) {
    console.error("Failed to RabbitMQ consumer", error);
  }
};
