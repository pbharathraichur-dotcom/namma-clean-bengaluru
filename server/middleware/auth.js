import jwt from "jsonwebtoken";
import mongoose from "mongoose";

export const SESSION_COOKIE_NAME = "nc_session";

function getSessionSecret() {
  return process.env.SESSION_SECRET || "nammaclean-local-dev-secret";
}

export function signSessionToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      name: user.name,
      role: user.role,
    },
    getSessionSecret(),
    { expiresIn: "7d" }
  );
}

export function getCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

export function readSessionUser(req) {
  const token = req.cookies?.[SESSION_COOKIE_NAME];
  if (!token) {
    return null;
  }
  try {
    const payload = jwt.verify(token, getSessionSecret());
    return {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
      role: payload.role || "citizen",
    };
  } catch {
    return null;
  }
}

export function requireAuth(req, res, next) {
  const user = readSessionUser(req);
  if (!user) {
    return res.status(401).json({
      ok: false,
      message: "Please sign in to continue.",
    });
  }
  req.user = user;
  return next();
}

export function requireDb(req, res, next) {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      ok: false,
      message:
        "MongoDB is not connected yet. Add MONGODB_URI in server/.env and restart the server.",
    });
  }
  return next();
}

