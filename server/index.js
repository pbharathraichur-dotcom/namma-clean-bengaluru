import "dotenv/config";
import { createApp } from "./app.js";
import { connectDb } from "./config/db.js";

const PORT = process.env.PORT || 5000;
const app = createApp();

await connectDb();

app.listen(PORT, () => {
  console.log(`NammaClean server listening on http://localhost:${PORT}`);
});
