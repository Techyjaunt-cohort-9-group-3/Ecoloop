import "dotenv/config";
import { connectDB } from "./src/config/db.js";
import { createApp } from "./src/createApp.js";


const PORT = Number(process.env.PORT) || 3000;
const app = createApp();

async function startServer() {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`EcoLoop backend running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start EcoLoop backend:", err.message);
  process.exit(1);
});

export default app;
