import "dotenv/config";

import app from "./app.js";
import connectDB from "./config/db.js";
import env from "./config/env.js";


const startServer = async () => {
  try {
    await connectDB();

    app.listen(env.PORT, () => {
      console.log(`EduCore server running on port ${env.PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
