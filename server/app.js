import crypto from "node:crypto";
import express from "express";
import cookieParser from "cookie-parser";
import bcrypt from "bcryptjs";
import User from "./models/User.js";
import Report from "./models/Report.js";
import { getDbStatus } from "./config/db.js";
import {
  SESSION_COOKIE_NAME,
  getCookieOptions,
  readSessionUser,
  requireAuth,
  requireDb,
  signSessionToken,
} from "./middleware/auth.js";

function serializeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

function serializeReport(report) {
  return {
    id: report._id.toString(),
    citizenId: report.citizenId.toString(),
    ticketNumber: report.ticketNumber,
    description: report.description,
    landmark: report.landmark,
    status: report.status,
    createdAt: report.createdAt,
    timeline: report.timeline || [],
  };
}

function formatTimeLabel(date) {
  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

async function generateUniqueTicketNumber() {
  const year = new Date().getFullYear();
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const suffix = crypto.randomInt(100000, 999999);
    const candidate = `NCB-${year}-${suffix}`;
    const exists = await Report.exists({ ticketNumber: candidate });
    if (!exists) {
      return candidate;
    }
  }
  return `NCB-${year}-${Date.now().toString().slice(-6)}`;
}

export function createApp() {
  const app = express();

  app.use(express.json());
  app.use(cookieParser());

  // Health check route so the React frontend can verify backend and DB status
  app.get("/api/health", (req, res) => {
    const { dbConnected, dbStatus } = getDbStatus();
    res.json({
      ok: true,
      service: "NammaClean Bengaluru API",
      status: "connected",
      dbConnected,
      dbStatus,
      timestamp: new Date().toISOString(),
    });
  });

  // Public registration (always creates a citizen account)
  app.post("/api/auth/register", requireDb, async (req, res) => {
    try {
      const name = String(req.body?.name || "").trim();
      const email = String(req.body?.email || "").trim().toLowerCase();
      const password = String(req.body?.password || "");

      if (name.length < 2) {
        return res.status(400).json({
          ok: false,
          message: "Please enter your name (at least 2 characters).",
        });
      }

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({
          ok: false,
          message: "Please enter a valid email address.",
        });
      }

      if (password.length < 6) {
        return res.status(400).json({
          ok: false,
          message: "Password must be at least 6 characters long.",
        });
      }

      const existing = await User.findOne({ email });
      if (existing) {
        return res.status(409).json({
          ok: false,
          message: "An account with this email already exists. Please sign in.",
        });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await User.create({
        name,
        email,
        passwordHash,
        role: "citizen",
      });

      const token = signSessionToken(user);
      res.cookie(SESSION_COOKIE_NAME, token, getCookieOptions());

      return res.status(201).json({
        ok: true,
        user: serializeUser(user),
      });
    } catch (error) {
      return res.status(500).json({
        ok: false,
        message: "Could not complete registration. Please try again.",
      });
    }
  });

  // Citizen sign in
  app.post("/api/auth/login", requireDb, async (req, res) => {
    try {
      const email = String(req.body?.email || "").trim().toLowerCase();
      const password = String(req.body?.password || "");

      if (!email || !password) {
        return res.status(400).json({
          ok: false,
          message: "Please enter both your email and password.",
        });
      }

      const user = await User.findOne({ email });
      if (!user) {
        return res.status(401).json({
          ok: false,
          message: "Invalid email or password.",
        });
      }

      const matches = await bcrypt.compare(password, user.passwordHash);
      if (!matches) {
        return res.status(401).json({
          ok: false,
          message: "Invalid email or password.",
        });
      }

      const token = signSessionToken(user);
      res.cookie(SESSION_COOKIE_NAME, token, getCookieOptions());

      return res.json({
        ok: true,
        user: serializeUser(user),
      });
    } catch {
      return res.status(500).json({
        ok: false,
        message: "Could not sign in right now. Please try again.",
      });
    }
  });

  // Sign out and clear session cookie
  app.post("/api/auth/logout", (req, res) => {
    res.clearCookie(SESSION_COOKIE_NAME, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });
    res.json({ ok: true });
  });

  // Current signed-in citizen from HTTP-only cookie
  app.get("/api/auth/me", async (req, res) => {
    const sessionUser = readSessionUser(req);
    if (!sessionUser) {
      return res.json({ ok: true, user: null });
    }

    const { dbConnected } = getDbStatus();
    if (!dbConnected) {
      return res.json({ ok: true, user: sessionUser });
    }

    try {
      const dbUser = await User.findById(sessionUser.id).select("-passwordHash");
      if (!dbUser) {
        return res.json({ ok: true, user: null });
      }
      return res.json({ ok: true, user: serializeUser(dbUser) });
    } catch {
      return res.json({ ok: true, user: null });
    }
  });

  // Submit a missed-pickup report (signed-in citizens only)
  app.post("/api/reports", requireDb, requireAuth, async (req, res) => {
    try {
      const description = String(req.body?.description || "").trim();
      const landmark = String(req.body?.landmark || "").trim();

      if (!description) {
        return res.status(400).json({
          ok: false,
          message: "Please enter what happened before submitting.",
        });
      }

      if (!landmark) {
        return res.status(400).json({
          ok: false,
          message: "Please enter a nearby landmark before submitting.",
        });
      }

      const now = new Date();
      const ticketNumber = await generateUniqueTicketNumber();

      const report = await Report.create({
        citizenId: req.user.id,
        ticketNumber,
        description,
        landmark,
        status: "Submitted",
        timeline: [
          {
            id: "submitted",
            title: "Report submitted",
            time: formatTimeLabel(now),
            note: `Logged for ${landmark}.`,
            state: "done",
          },
          {
            id: "assigned",
            title: "Pending ward assignment",
            time: "Next",
            note: "Waiting for ward sanitation supervisor review.",
            state: "current",
          },
          {
            id: "completed",
            title: "Pickup completed",
            time: "Pending",
            note: "Marked closed once the spot is cleared.",
            state: "upcoming",
          },
        ],
      });

      return res.status(201).json({
        ok: true,
        report: serializeReport(report),
      });
    } catch {
      return res.status(500).json({
        ok: false,
        message: "Could not save your report. Please try again.",
      });
    }
  });

  // List reports owned by the signed-in citizen only
  app.get("/api/reports", requireDb, requireAuth, async (req, res) => {
    try {
      const reports = await Report.find({ citizenId: req.user.id }).sort({
        createdAt: -1,
      });
      return res.json({
        ok: true,
        reports: reports.map(serializeReport),
      });
    } catch {
      return res.status(500).json({
        ok: false,
        message: "Could not load your reports.",
      });
    }
  });

  // Read a single report by ticket number with strict ownership enforcement
  app.get(
    "/api/reports/:ticketNumber",
    requireDb,
    requireAuth,
    async (req, res) => {
      try {
        const report = await Report.findOne({
          ticketNumber: req.params.ticketNumber,
        });

        if (!report) {
          return res.status(404).json({
            ok: false,
            message: "Report not found.",
          });
        }

        if (report.citizenId.toString() !== req.user.id) {
          return res.status(403).json({
            ok: false,
            message: "You can only view your own reports.",
          });
        }

        return res.json({
          ok: true,
          report: serializeReport(report),
        });
      } catch {
        return res.status(500).json({
          ok: false,
          message: "Could not load this report.",
        });
      }
    }
  );



  async function requireAdmin(req, res, next) {
    try {
      const user = await User.findById(req.user.id).select("role");

      if (user?.role !== "admin") {
        return res.status(403).json({
          ok: false,
          message: "Admin access required.",
        });
      }

      return next();
    } catch {
      return res.status(500).json({
        ok: false,
        message: "Could not check admin access.",
      });
    }
  }

  app.get(
    "/api/admin/officers",
    requireDb,
    requireAuth,
    requireAdmin,
    async (req, res) => {
      try {
        const officers = await User.find({ role: "officer" })
          .select("_id name")
          .sort({ name: 1 });

        return res.json({ ok: true, officers });
      } catch {
        return res.status(500).json({
          ok: false,
          message: "Could not load officers.",
        });
      }
    }
  );
  app.get(
    "/api/admin/reports",
    requireDb,
    requireAuth,
    requireAdmin,
    async (req, res) => {
      try {
        const reports = await Report.find({ status: "Submitted" })
          .select("ticketNumber landmark description status")
          .sort({ createdAt: -1 });

        return res.json({ ok: true, reports });
      } catch {
        return res.status(500).json({
          ok: false,
          message: "Could not load submitted reports.",
        });
      }
    }
  )
  app.get(
    "/api/admin/reports",
    requireDb,
    requireAuth,
    requireAdmin,
    async (req, res) => {
      try {
        const reports = await Report.find({ status: "Submitted" })
          .select("ticketNumber landmark description status")
          .sort({ createdAt: -1 });

        return res.json({ ok: true, reports });
      } catch {
        return res.status(500).json({
          ok: false,
          message: "Could not load submitted reports.",
        });
      }
    }
  );
  app.patch(
    "/api/admin/reports/:ticketNumber/assign",
    requireDb,
    requireAuth,
    requireAdmin,
    async (req, res) => {
      const officerId = req.body?.officerId;

      if (typeof officerId !== "string" || !/^[a-f\d]{24}$/i.test(officerId)) {
        return res.status(400).json({ ok: false, message: "Choose a valid officer." });
      }

      try {
        const officer = await User.findOne({ _id: officerId, role: "officer" });
        if (!officer) {
          return res.status(404).json({ ok: false, message: "Officer not found." });
        }

        const report = await Report.findOneAndUpdate(
          {
            ticketNumber: req.params.ticketNumber,
            status: "Submitted",
            "timeline.id": "assigned",
          },
          {
            $set: {
              assignedOfficerId: officer._id,
              status: "Assigned",
              "timeline.$.title": "Officer assigned",
              "timeline.$.note": `Assigned to ${officer.name}.`,
              "timeline.$.time": new Date().toLocaleString("en-IN", {
                timeZone: "Asia/Kolkata",
              }),
              "timeline.$.state": "done",
            },
          },
          { new: true, runValidators: true }
        );

        if (!report) {
          return res.status(409).json({
            ok: false,
            message: "This ticket is unavailable for assignment. Refresh the list.",
          });
        }

        return res.json({ ok: true, report: serializeReport(report) });
      } catch {
        return res.status(500).json({ ok: false, message: "Could not assign the ticket." });
      }
    }
  );
  app.get("/api/officer/reports", requireDb, requireAuth, async (req, res) => {
    try {
      const user = await User.findById(req.user.id).select("role");

      if (user?.role !== "officer") {
        return res.status(403).json({
          ok: false,
          message: "Officer access required.",
        });
      }

      const reports = await Report.find({
        assignedOfficerId: user._id,
        status: { $in: ["Assigned", "In progress"] },
      })
        .select("ticketNumber landmark description status")
        .sort({ updatedAt: -1 });

      return res.json({ ok: true, reports });
    } catch {
      return res.status(500).json({
        ok: false,
        message: "Could not load assigned reports.",
      });
    }
  });
  app.patch(
    "/api/officer/reports/:ticketNumber/start",
    requireDb,
    requireAuth,
    async (req, res) => {
      try {
        const officer = await User.findById(req.user.id).select("role");

        if (officer?.role !== "officer") {
          return res.status(403).json({
            ok: false,
            message: "Officer access required.",
          });
        }

        const report = await Report.findOneAndUpdate(
          {
            ticketNumber: req.params.ticketNumber,
            assignedOfficerId: officer._id,
            status: "Assigned",
          },
          {
            $set: { status: "In progress" },
            $push: {
              timeline: {
                $position: 2,
                $each: [{
                  id: "in-progress",
                  title: "Work started",
                  time: new Date().toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata",
                  }),
                  note: "The assigned officer has started work on this pickup.",
                  state: "current",
                }],
              },
            },
          },
          { new: true, runValidators: true }
        );

        if (!report) {
          return res.status(409).json({
            ok: false,
            message: "This ticket is unavailable to start. Refresh your work list.",
          });
        }

        return res.json({ ok: true, report: serializeReport(report) });
      } catch {
        return res.status(500).json({
          ok: false,
          message: "Could not start work on this ticket.",
        });
      }
    }
  );
  app.patch(
    "/api/officer/reports/:ticketNumber/complete",
    requireDb,
    requireAuth,
    async (req, res) => {
      try {
        const officer = await User.findById(req.user.id).select("role");
        if (officer?.role !== "officer") {
          return res.status(403).json({
            ok: false,
            message: "Officer access required.",
          });
        }

        const note = req.body?.note;
        if (typeof note !== "string" || !note.trim() || note.trim().length > 500) {
          return res.status(400).json({
            ok: false,
            message: "Enter a completion note of 1 to 500 characters.",
          });
        }

        const report = await Report.findOneAndUpdate(
          {
            ticketNumber: req.params.ticketNumber,
            assignedOfficerId: officer._id,
            status: "In progress",
            "timeline.id": { $all: ["in-progress", "completed"] },
          },
          {
            $set: {
              status: "Completed",
              "timeline.$[work].state": "done",
              "timeline.$[finish].state": "done",
              "timeline.$[finish].time": new Date().toLocaleString("en-IN", {
                timeZone: "Asia/Kolkata",
              }),
              "timeline.$[finish].note": note.trim(),
            },
          },
          {
            new: true,
            runValidators: true,
            arrayFilters: [
              { "work.id": "in-progress" },
              { "finish.id": "completed" },
            ],
          }
        );

        if (!report) {
          return res.status(409).json({
            ok: false,
            message: "This ticket is unavailable to complete. Refresh your work list.",
          });
        }

        return res.json({ ok: true, report: serializeReport(report) });
      } catch {
        return res.status(500).json({
          ok: false,
          message: "Could not complete the pickup.",
        });
      }
    }
  );
  return app;
}

