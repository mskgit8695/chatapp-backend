import amqp from "amqplib";

let channel: amqp.Channel;

export const connectRabbitMQ = async () => {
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
    channel = await connection.createChannel();

    console.log("✅ connected to RabbitMQ");
  } catch (error) {
    console.error("Failed to connect with RabbitMQ", error);
  }
};

export const publishToQueue = async (queueName: string, message: any) => {
  if (!channel) {
    console.log("RabbitMQ channel is not initialized!");
    return;
  }

  try {
    await channel.assertQueue(queueName, { durable: true });
    // Send message into the queue
    channel.sendToQueue(queueName, Buffer.from(JSON.stringify(message)), {
      persistent: true,
    });
  } catch (error) {
    console.error(error);
  }
};
