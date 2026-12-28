/* KING SHISHA LOUNGE — Static Server + Strato SMTP Reservation API */
require("dotenv").config();

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const nodemailer = require("nodemailer");

const PORT = Number(process.env.PORT || 8765);
const ROOT = __dirname;
const DATA_FILE = path.join(ROOT, "data", "reservations.json");

const TOKEN_SECRET =
  process.env.TOKEN_SECRET || crypto.randomBytes(32).toString("hex");

function loadReservations() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    }
  } catch (e) {}
  return {};
}

function saveReservations(map) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(map, null, 2), "utf8");
}

function signAction(id, action) {
  return crypto
    .createHmac("sha256", TOKEN_SECRET)
    .update(`${id}:${action}`)
    .digest("hex");
}

function verifyAction(id, action, sig) {
  if (!sig) return false;
  const expected = signAction(id, action);
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(String(sig), "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function createTransporter() {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.strato.de",
    port: Number(process.env.SMTP_PORT || 465),
    secure: String(process.env.SMTP_SECURE || "true") === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

function esc(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function emailShell(title, bodyHtml) {
  return `<!DOCTYPE html>
<html lang="de"><body style="margin:0;padding:24px;background:#0b0d12;color:#f2e7d3;font-family:Arial,Helvetica,sans-serif;">
  <div style="max-width:580px;margin:0 auto;background:#121621;border:1px solid #d4a253;border-radius:16px;padding:28px;">
    <div style="font-size:11px;letter-spacing:0.2em;color:#d4a253;text-transform:uppercase;margin-bottom:6px;">KING SHISHA LOUNGE · SCHLESWIG</div>
    <h1 style="margin:0 0 18px;font-size:24px;color:#f3cd82;">${title}</h1>
    ${bodyHtml}
    <div style="margin-top:26px;padding-top:16px;border-top:1px solid rgba(212,162,83,0.25);font-size:12px;color:#a59d8e;">
      12-14 Domziegelhof, 24837 Schleswig · Do–Sa ab 18:00 Uhr · @kingslounge.official
    </div>
  </div>
</body></html>`;
}

function statusPage(title, message, isOk) {
  const color = isOk ? "#4ade80" : "#f87171";
  return `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} — KING SHISHA LOUNGE</title></head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0b0d12;color:#f2e7d3;font-family:system-ui,sans-serif;padding:20px;">
  <div style="max-width:460px;width:100%;background:#121621;border:1px solid #d4a253;border-radius:18px;padding:32px;text-align:center;">
    <div style="font-size:11px;letter-spacing:0.2em;color:#d4a253;margin-bottom:8px;">KING SHISHA LOUNGE</div>
    <h1 style="margin:0 0 12px;color:${color};font-size:24px;">${esc(title)}</h1>
    <p style="margin:0 0 22px;line-height:1.6;color:#d8ceb8;">${esc(message)}</p>
    <a href="/" style="display:inline-block;padding:12px 24px;border-radius:999px;background:linear-gradient(135deg,#f3cd82,#d4a253);color:#0b0d12;font-weight:700;text-decoration:none;">Zur Website</a>
  </div>
</body></html>`;
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".woff2": "font/woff2",
};

function serveStatic(req, res, urlPath) {
  let clean = decodeURIComponent(urlPath.split("?")[0]);
  if (clean === "/") clean = "/index.html";
  const filePath = path.normalize(path.join(ROOT, clean));
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404);
      return res.end("Not found");
    }
    const ext = path.extname(filePath).toLowerCase();
    const type = MIME[ext] || "application/octet-stream";

    // Support HTTP Range requests for smooth MP4 video playback
    const range = req.headers.range;
    if (range) {
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
      res.writeHead(206, {
        "Content-Range": `bytes ${start}-${end}/${stat.size}`,
        "Accept-Ranges": "bytes",
        "Content-Length": end - start + 1,
        "Content-Type": type,
      });
      return fs.createReadStream(filePath, { start, end }).pipe(res);
    }

    res.writeHead(200, {
      "Content-Type": type,
      "Content-Length": stat.size,
      "Accept-Ranges": "bytes",
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  // 1. POST /api/reserve — New Reservation
  if (req.method === "POST" && urlObj.pathname === "/api/reserve") {
    let body = "";
    req.on("data", (c) => {
      body += c;
      if (body.length > 32768) req.destroy();
    });
    req.on("end", async () => {
      try {
        const data = JSON.parse(body || "{}");
        const name = String(data.name || "").trim();
        const phone = String(data.phone || "").trim();
        const email = String(data.email || "").trim();
        const date = String(data.date || "").trim();
        const dateIso = String(data.dateIso || "").trim();
        const time = String(data.time || "").trim();
        const guests = String(data.guests || "").trim();
        const area = String(data.area || "Main Lounge").trim();
        const flavor = String(data.flavor || "Vor Ort auswählen").trim();

        if (!name || !phone || !email || !date || !time) {
          res.writeHead(400, { "Content-Type": "application/json" });
          return res.end(JSON.stringify({ ok: false, error: "Bitte alle Pflichtfelder inkl. E-Mail ausfüllen." }));
        }

        // Enforce opening hours: Do (4), Fr (5), Sa (6), from 18:00 (or 00:00-02:00 late night)
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) {
          const [yy, mm, dd] = dateIso.split("-").map(Number);
          const wd = new Date(yy, mm - 1, dd).getDay();
          if (![4, 5, 6].includes(wd)) {
            res.writeHead(400, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({ ok: false, error: "Wir haben nur Do–Sa ab 18:00 Uhr geöffnet (Mo–Mi & So Ruhetag)." }));
          }
        }
        if (/^\d{2}:\d{2}$/.test(time)) {
          const [hh] = time.split(":").map(Number);
          if (hh >= 3 && hh < 18) {
            res.writeHead(400, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({ ok: false, error: "Reservierungen sind erst ab 18:00 Uhr möglich." }));
          }
        }

        const id = "KING-" + Math.floor(1000 + Math.random() * 9000);
        const reservations = loadReservations();
        reservations[id] = {
          id,
          name,
          phone,
          email,
          date,
          time,
          guests,
          area,
          flavor,
          status: "pending",
          createdAt: new Date().toISOString(),
        };
        saveReservations(reservations);

        const transporter = createTransporter();
        if (!transporter) {
          res.writeHead(200, { "Content-Type": "application/json" });
          return res.end(
            JSON.stringify({
              ok: true,
              id,
              mailSent: false,
              message: "Anfrage gespeichert (SMTP noch nicht in .env konfiguriert).",
            })
          );
        }

        const baseUrl = process.env.BASE_URL || `http://${req.headers.host}`;
        const confirmUrl = `${baseUrl}/api/reserve/action?id=${encodeURIComponent(id)}&action=confirm&sig=${signAction(id, "confirm")}`;
        const rejectUrl = `${baseUrl}/api/reserve/action?id=${encodeURIComponent(id)}&action=reject&sig=${signAction(id, "reject")}`;
        const ownerEmail = process.env.OWNER_EMAIL || process.env.SMTP_USER;

        // Mail 1: To Lounge Owner with Confirm / Reject buttons
        await transporter.sendMail({
          from: `"KING SHISHA LOUNGE" <${process.env.SMTP_USER}>`,
          to: ownerEmail,
          replyTo: email,
          subject: `Neue Reservierung ${id}: ${name} (${guests}, ${date} ${time})`,
          html: emailShell(
            `Neue Reservierungsanfrage (${esc(id)})`,
            `<table style="width:100%;border-collapse:collapse;font-size:14px;line-height:1.7;">
              <tr><td style="color:#d4a253;width:140px;">Name:</td><td><strong>${esc(name)}</strong></td></tr>
              <tr><td style="color:#d4a253;">Gäste:</td><td>${esc(guests)}</td></tr>
              <tr><td style="color:#d4a253;">Datum &amp; Uhrzeit:</td><td>${esc(date)} um ${esc(time)} Uhr</td></tr>
              <tr><td style="color:#d4a253;">Bereich:</td><td>${esc(area)}</td></tr>
              <tr><td style="color:#d4a253;">Wunsch-Shisha:</td><td>${esc(flavor)}</td></tr>
              <tr><td style="color:#d4a253;">Telefon:</td><td>${esc(phone)}</td></tr>
              <tr><td style="color:#d4a253;">E-Mail:</td><td>${esc(email)}</td></tr>
            </table>
            <div style="margin-top:24px;display:flex;gap:12px;">
              <a href="${confirmUrl}" style="display:inline-block;padding:13px 24px;border-radius:999px;background:#22c55e;color:#08120c;font-weight:700;text-decoration:none;margin-right:10px;">✓ Bestätigen</a>
              <a href="${rejectUrl}" style="display:inline-block;padding:13px 24px;border-radius:999px;background:#ef4444;color:#ffffff;font-weight:700;text-decoration:none;">✕ Ablehnen</a>
            </div>`
          ),
        });

        // Mail 2: Initial receipt to Customer
        await transporter.sendMail({
          from: `"KING SHISHA LOUNGE" <${process.env.SMTP_USER}>`,
          to: email,
          subject: `Deine Reservierungsanfrage ${id} — KING SHISHA LOUNGE`,
          html: emailShell(
            "Anfrage eingegangen",
            `<p style="font-size:15px;line-height:1.6;">Hallo <strong>${esc(name)}</strong>,</p>
            <p style="font-size:14px;line-height:1.6;color:#d8ceb8;">
              vielen Dank für deine Anfrage (<strong>${esc(id)}</strong>) für <strong>${esc(guests)}</strong> (${esc(area)}) am <strong>${esc(date)}</strong> um <strong>${esc(time)} Uhr</strong>.
              Wir prüfen kurz die Verfügbarkeit und senden dir gleich deine Bestätigung per E-Mail!
            </p>`
          ),
        });

        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ ok: true, id, mailSent: true }));
      } catch (err) {
        console.error("Reserve error:", err);
        res.writeHead(500, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ ok: false, error: "Serverfehler beim Senden der E-Mail." }));
      }
    });
    return;
  }

  // 2. GET /api/reserve/action — Owner clicks Confirm or Reject in Email
  if (req.method === "GET" && urlObj.pathname === "/api/reserve/action") {
    const id = urlObj.searchParams.get("id") || "";
    const action = urlObj.searchParams.get("action") || "";
    const sig = urlObj.searchParams.get("sig") || "";

    if (!verifyAction(id, action, sig) || !["confirm", "reject"].includes(action)) {
      res.writeHead(403, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(statusPage("Ungültiger Link", "Dieser Bestätigungslink ist ungültig oder abgelaufen.", false));
    }

    const reservations = loadReservations();
    const rec = reservations[id];
    if (!rec) {
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(statusPage("Nicht gefunden", `Reservierung ${id} wurde nicht gefunden.`, false));
    }

    if (rec.status !== "pending") {
      const label = rec.status === "confirmed" ? "bereits bestätigt" : "bereits abgelehnt";
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(statusPage("Bereits bearbeitet", `Die Reservierung ${id} von ${rec.name} wurde ${label}.`, true));
    }

    rec.status = action === "confirm" ? "confirmed" : "rejected";
    rec.updatedAt = new Date().toISOString();
    saveReservations(reservations);

    const transporter = createTransporter();
    if (transporter) {
      try {
        if (action === "confirm") {
          await transporter.sendMail({
            from: `"KING SHISHA LOUNGE" <${process.env.SMTP_USER}>`,
            to: rec.email,
            subject: `✓ Reservierung bestätigt (${id}) — KING SHISHA LOUNGE`,
            html: emailShell(
              "Dein Tisch ist bestätigt!",
              `<p style="font-size:15px;line-height:1.6;">Hallo <strong>${esc(rec.name)}</strong>,</p>
              <p style="font-size:14px;line-height:1.6;color:#d8ceb8;">
                wir freuen uns auf euch! Deine Reservierung (<strong>${esc(id)}</strong>) ist hiermit <strong>verbindlich bestätigt</strong>:
              </p>
              <p style="font-size:14px;line-height:1.7;background:#0b0d12;padding:14px;border-radius:10px;border:1px solid rgba(212,162,83,0.3);">
                <strong>Datum &amp; Zeit:</strong> ${esc(rec.date)} um ${esc(rec.time)} Uhr<br>
                <strong>Personen:</strong> ${esc(rec.guests)} (${esc(rec.area)})<br>
                <strong>Setup:</strong> ${esc(rec.flavor)}<br>
                <strong>Adresse:</strong> 12-14 Domziegelhof, 24837 Schleswig
              </p>`
            ),
          });
        } else {
          await transporter.sendMail({
            from: `"KING SHISHA LOUNGE" <${process.env.SMTP_USER}>`,
            to: rec.email,
            subject: `Update zu deiner Anfrage (${id}) — KING SHISHA LOUNGE`,
            html: emailShell(
              "Leider ausgebucht",
              `<p style="font-size:15px;line-height:1.6;">Hallo <strong>${esc(rec.name)}</strong>,</p>
              <p style="font-size:14px;line-height:1.6;color:#d8ceb8;">
                leider sind für <strong>${esc(rec.date)}</strong> um <strong>${esc(rec.time)} Uhr</strong> aktuell alle Tische belegt, sodass wir deine Anfrage (<strong>${esc(id)}</strong>) diesmal nicht bestätigen können.
              </p>
              <p style="font-size:14px;line-height:1.6;color:#d8ceb8;">
                Schreib uns gerne kurz auf Instagram (<a href="https://www.instagram.com/kingslounge.official/" style="color:#f3cd82;">@kingslounge.official</a>), dann finden wir direkt eine andere Uhrzeit für euch!
              </p>`
            ),
          });
        }
      } catch (err) {
        console.error("Action mail error:", err);
      }
    }

    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(
      statusPage(
        action === "confirm" ? "Reservierung bestätigt!" : "Reservierung abgelehnt",
        action === "confirm"
          ? `Bestätigungs-E-Mail wurde automatisch an ${rec.name} (${rec.email}) gesendet.`
          : `Absage-E-Mail wurde automatisch an ${rec.name} (${rec.email}) gesendet.`,
        action === "confirm"
      )
    );
  }

  // 3. Static Files
  serveStatic(req, res, urlObj.pathname);
});

server.listen(PORT, () => {
  console.log(`KING SHISHA LOUNGE running at http://localhost:${PORT}`);
});
