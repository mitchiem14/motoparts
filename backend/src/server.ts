import app from "./app";
import { connectDB } from "./config/db";
import { env } from "./config/env";

async function bootstrap() {
  await connectDB();

  app.listen(env.port, () => {
    console.log(`Server đang chạy tại http://localhost:${env.port} (${env.nodeEnv})`);
  });
}

bootstrap();
