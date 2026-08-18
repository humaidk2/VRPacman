// End-to-end smoke test: boots the server, loads the app in headless Chromium
// and asserts that React actually mounts and routes render.
//
// Deliberately runs without a database. The landing pages do not need one, and
// the server is expected to survive an unreachable database (see
// app/models/syncAndSeed.js), so this doubles as a regression test for that.
//
// Usage: node test/smoke.js
const { spawn } = require("child_process");
const path = require("path");
const { chromium } = require("playwright");

const PORT = process.env.SMOKE_PORT || 3999;
const BASE = "http://127.0.0.1:" + PORT;
const ROOT = path.join(__dirname, "..");

// The server reads these at boot; passport throws without OAuth credentials.
// They are placeholders, not secrets, and nothing here reaches a real service.
const ENV = Object.assign({}, process.env, {
  PORT: String(PORT),
  DB_TYPE: "mysql",
  DB_NAME: "smoke",
  DB_USER: "smoke",
  DB_PASSWORD: "smoke",
  DB_HOST: "127.0.0.1",
  GOOGLE_CLIENT_ID: "placeholder",
  GOOGLE_CLIENT_SECRET: "placeholder",
  FACEBOOK_APP_ID: "placeholder",
  FACEBOOK_APP_SECRET: "placeholder",
  SECRET: "placeholder",
  CLIENT_ID: "placeholder",
  CLIENT_SECRET: "placeholder",
  CLIENT_USER: "placeholder",
  CLIENT_PASS: "placeholder",
  ACCESS_TOKEN: "placeholder",
  REFRESH_TOKEN: "placeholder",
  MAIL_USER: "placeholder@example.com",
  TYPE: "OAuth2",
});

function waitForServer(timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  return new Promise(function (resolve, reject) {
    (function poll() {
      require("http")
        .get(BASE + "/", function (res) {
          res.resume();
          resolve();
        })
        .on("error", function () {
          if (Date.now() > deadline) {
            reject(new Error("server did not start within " + timeoutMs + "ms"));
          } else {
            setTimeout(poll, 300);
          }
        });
    })();
  });
}

// Requests to third-party hosts (Google Fonts) fail in sandboxed CI runners and
// say nothing about our code, so only same-origin failures count.
function isOurs(url) {
  return url.indexOf(BASE) === 0;
}

const failures = [];
function check(label, condition, detail) {
  if (condition) {
    console.log("  PASS  " + label);
  } else {
    console.log("  FAIL  " + label + (detail ? " -- " + detail : ""));
    failures.push(label);
  }
}

(async () => {
  const server = spawn("node", ["server.js"], { cwd: ROOT, env: ENV, stdio: ["ignore", "pipe", "pipe"] });
  let serverExited = false;
  server.on("exit", function (code) {
    serverExited = true;
    if (code !== 0 && code !== null) {
      console.log("server exited early with code " + code);
    }
  });

  let browser;
  try {
    await waitForServer(30000);

    // CI installs a Chromium matching the pinned Playwright version, so the
    // default lookup works there. SMOKE_CHROMIUM lets a local machine that
    // already has a browser point at it instead of downloading another.
    browser = await chromium.launch(
      process.env.SMOKE_CHROMIUM ? { executablePath: process.env.SMOKE_CHROMIUM } : {}
    );
    const page = await browser.newPage();

    const consoleErrors = [];
    page.on("console", function (m) {
      // Resource failures are caught precisely by the requestfailed handler
      // below, which knows the URL and can tell ours from third-party. The
      // console echo of the same failure carries no URL, so drop it.
      if (m.type() === "error" && !/Failed to load resource/.test(m.text())) {
        consoleErrors.push(m.text());
      }
    });
    page.on("pageerror", function (e) {
      consoleErrors.push("uncaught: " + e.message);
    });
    page.on("requestfailed", function (r) {
      if (isOurs(r.url())) {
        consoleErrors.push("request failed: " + r.url());
      }
    });

    console.log("\nlanding page (/)");
    await page.goto(BASE + "/", { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForTimeout(2000);

    const appHtml = await page.evaluate(function () {
      return document.getElementById("app").innerHTML.length;
    });
    const bodyText = await page.evaluate(function () {
      return document.getElementById("app").innerText;
    });
    const babylon = await page.evaluate(function () {
      return typeof window.BABYLON;
    });

    check("React mounts and renders markup", appHtml > 500, appHtml + " chars");
    check("landing page content is present", /VR Pacman/i.test(bodyText));
    check("BABYLON global is loaded", babylon === "object", "typeof = " + babylon);

    console.log("\nrouting (/about)");
    await page.goto(BASE + "/about", { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForTimeout(1500);
    const aboutHtml = await page.evaluate(function () {
      return document.getElementById("app").innerHTML.length;
    });
    check("react-router renders a second route", aboutHtml > 500, aboutHtml + " chars");

    console.log("\nresilience");
    check("server survived an unreachable database", !serverExited);
    check("no same-origin console errors", consoleErrors.length === 0, consoleErrors.join(" | "));
  } catch (err) {
    console.log("  FAIL  smoke test threw -- " + err.message);
    failures.push("exception");
  } finally {
    if (browser) await browser.close();
    server.kill("SIGTERM");
  }

  console.log("");
  if (failures.length) {
    console.log("SMOKE FAILED: " + failures.length + " check(s) failed");
    process.exit(1);
  }
  console.log("SMOKE PASSED");
  process.exit(0);
})();
