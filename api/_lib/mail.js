const crypto = require("crypto");
const nodemailer = require("nodemailer");

function getSecret() {
  return process.env.TOKEN_SECRET || "king-shisha-fallback-secret-change-me";
}

function signPayload(obj) {
  const data = Buffer.from(JSON.stringify(obj), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
  return `${data}.${sig}`;
}

function verifyPayload(token) {
  if (!token || !token.includes(".")) return null;
  const [data, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(String(sig), "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

function createTransporter() {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return null;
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

module.exports = { signPayload, verifyPayload, createTransporter, esc, emailShell, statusPage };
