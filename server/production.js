import "dotenv/config";
import express from "express";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";
import { connectDb } from "./config/db.js";

if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
  throw new Error("Set SESSION_SECRET to at least 32 random characters in Render.");
}

const app = createApp();
const website = fileURLToPath(new URL("../client/dist/", import.meta.url));

app.use("/api", (req, res) => {
  res.status(404).json({ ok: false, message: "API route not found." });
});

app.use(express.static(website));
app.get(
  ["/", "/login", "/register", "/report", "/my-reports", "/admin", "/officer"],
  (req, res) => res.sendFile("index.html", { root: website })
);

if (!(await connectDb())) {
  throw new Error("Could not connect to MongoDB. Check the Render environment settings.");
}

const port = process.env.PORT || 5000;
app.listen(port, "0.0.0.0", () => {
  console.log(`NammaClean is listening on port ${port}`);
});
