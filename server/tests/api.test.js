import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createApp } from "../app.js";
import User from "../models/User.js";

let mongoServer;
let server;
let baseUrl;

function extractSessionCookie(response) {
  const setCookie = response.headers.getSetCookie?.() || [];
  const sessionHeader = setCookie.find((c) => c.startsWith("nc_session="));
  assert.ok(sessionHeader, "Expected nc_session cookie to be set");
  assert.match(sessionHeader, /HttpOnly/i);
  return sessionHeader.split(";")[0];
}

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  process.env.MONGODB_URI = uri;
  process.env.SESSION_SECRET = "test-session-secret";

  await mongoose.connect(uri);
  const app = createApp();
  server = app.listen(0);
  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

test("register hashes password, submits report, survives refresh/logout/login, and blocks second citizen", async () => {
  // 1. Health check shows DB connected
  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);
  const healthData = await healthRes.json();
  assert.equal(healthData.ok, true);
  assert.equal(healthData.dbConnected, true);

  // 2. Register Citizen 1 (attempts to pass role:"admin" should still create citizen)
  const reg1Res = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Asha Rao",
      email: "asha@example.com",
      password: "Password123!",
      role: "admin",
    }),
  });
  assert.equal(reg1Res.status, 201);
  const cookie1 = extractSessionCookie(reg1Res);
  const reg1Data = await reg1Res.json();
  assert.equal(reg1Data.user.role, "citizen");
  assert.equal(reg1Data.user.email, "asha@example.com");

  const storedUser = await User.findOne({ email: "asha@example.com" });
  assert.ok(storedUser);
  assert.notEqual(storedUser.passwordHash, "Password123!");

  // 3. Submit report as Citizen 1
  const createRes = await fetch(`${baseUrl}/api/reports`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookie1,
    },
    body: JSON.stringify({
      description: "Dry waste truck skipped 4th Cross today.",
      landmark: "Kengeri bus stop",
    }),
  });
  assert.equal(createRes.status, 201);
  const createdData = await createRes.json();
  assert.match(createdData.report.ticketNumber, /^NCB-\d{4}-\d{6}$/);
  assert.equal(createdData.report.status, "Submitted");
  assert.equal(createdData.report.citizenId, reg1Data.user.id);
  assert.ok(createdData.report.createdAt);

  const ticketNumber = createdData.report.ticketNumber;

  // 4. Simulate page refresh: verify /api/auth/me and /api/reports with cookie
  const meRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: cookie1 },
  });
  const meData = await meRes.json();
  assert.equal(meData.user.id, reg1Data.user.id);

  const list1Res = await fetch(`${baseUrl}/api/reports`, {
    headers: { Cookie: cookie1 },
  });
  assert.equal(list1Res.status, 200);
  const list1Data = await list1Res.json();
  assert.equal(list1Data.reports.length, 1);
  assert.equal(list1Data.reports[0].ticketNumber, ticketNumber);

  // 5. Sign out clears session; unauthenticated /api/reports fails with 401
  const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
    method: "POST",
    headers: { Cookie: cookie1 },
  });
  assert.equal(logoutRes.status, 200);
  const clearedCookie = logoutRes.headers.getSetCookie?.() || [];
  assert.ok(
    clearedCookie.some((c) => c.startsWith("nc_session=;")),
    "Expected nc_session cookie to be cleared"
  );

  const unauthReports = await fetch(`${baseUrl}/api/reports`);
  assert.equal(unauthReports.status, 401);

  // 6. Sign back in as Citizen 1 and verify report is still present
  const login1Res = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "asha@example.com",
      password: "Password123!",
    }),
  });
  assert.equal(login1Res.status, 200);
  const cookie1Again = extractSessionCookie(login1Res);

  const ownDetailRes = await fetch(`${baseUrl}/api/reports/${ticketNumber}`, {
    headers: { Cookie: cookie1Again },
  });
  assert.equal(ownDetailRes.status, 200);
  const ownDetailData = await ownDetailRes.json();
  assert.equal(ownDetailData.report.ticketNumber, ticketNumber);

  // 7. Register Citizen 2 and verify they CANNOT list or read Citizen 1's ticket
  const reg2Res = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Vikram Shetty",
      email: "vikram@example.com",
      password: "OtherPassword123!",
    }),
  });
  assert.equal(reg2Res.status, 201);
  const cookie2 = extractSessionCookie(reg2Res);

  const list2Res = await fetch(`${baseUrl}/api/reports`, {
    headers: { Cookie: cookie2 },
  });
  assert.equal(list2Res.status, 200);
  const list2Data = await list2Res.json();
  assert.equal(list2Data.reports.length, 0);

  const crossReadRes = await fetch(`${baseUrl}/api/reports/${ticketNumber}`, {
    headers: { Cookie: cookie2 },
  });
  assert.equal(crossReadRes.status, 403);
});

