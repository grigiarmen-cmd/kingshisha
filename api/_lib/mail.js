const crypto = require("crypto");
const path = require("path");
const fs = require("fs");
const nodemailer = require("nodemailer");

function getSecret() {
  return process.env.TOKEN_SECRET || "king-shisha-fallback-secret-change-me";
}

function signCompact(parts) {
  const raw = parts.join("|");
  return crypto.createHmac("sha256", getSecret()).update(raw).digest("hex").slice(0, 20);
}

function verifyCompact(parts, sig) {
  if (!sig) return false;
  const expected = signCompact(parts);
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(String(sig), "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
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

function getLogoAttachment() {
  const logoPath = path.join(process.cwd(), "assets", "king-logo.png");
  if (!fs.existsSync(logoPath)) return [];
  return [
    {
      filename: "king-logo.png",
      path: logoPath,
      cid: "king-logo@kingshisha",
    },
  ];
}

function esc(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function detailRow(label, value, isLast) {
  const border = isLast ? "" : "border-bottom:1px solid rgba(212,162,83,0.16);";
  return `
    <tr>
      <td style="padding:11px 14px;${border}color:#d4a253;font-size:13px;font-weight:600;width:135px;vertical-align:top;">${esc(label)}:</td>
      <td style="padding:11px 14px;${border}color:#f6efe2;font-size:13px;font-weight:600;text-align:right;vertical-align:top;">${value}</td>
    </tr>`;
}

function emailShell({ title, badge, bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="de">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:28px 14px;background-color:#07090d;color:#f2e7d3;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background-color:#0f131c;background-image:linear-gradient(170deg,#151a27 0%,#0b0d12 100%);border:1px solid #d4a253;border-radius:20px;overflow:hidden;">
    <tr>
      <td style="padding:32px 26px 22px;text-align:center;">
        <img src="cid:king-logo@kingshisha" alt="KING SHISHA LOUNGE" width="74" height="74" style="display:block;margin:0 auto 14px;width:74px;height:74px;border-radius:50%;border:2px solid #d4a253;object-fit:cover;" />
        <div style="font-size:10px;font-weight:700;letter-spacing:0.24em;color:#d4a253;text-transform:uppercase;margin-bottom:8px;">KING SHISHA LOUNGE · SCHLESWIG</div>
        <h1 style="margin:0 0 14px;font-family:Georgia,'Times New Roman',serif;font-size:27px;font-weight:400;color:#f3cd82;line-height:1.15;">${esc(title)}</h1>
        ${badge ? `<div style="display:inline-block;padding:6px 18px;border-radius:999px;background-color:#0b0d12;border:1px solid #d4a253;color:#f3cd82;font-size:13px;font-weight:700;letter-spacing:0.12em;">#${esc(badge)}</div>` : ""}
      </td>
    </tr>
    <tr>
      <td style="padding:0 26px;"><div style="height:1px;background-color:rgba(212,162,83,0.35);"></div></td>
    </tr>
    <tr>
      <td style="padding:24px 26px 28px;">
        ${bodyHtml}
      </td>
    </tr>
    <tr>
      <td style="padding:0 26px 24px;text-align:center;">
        <div style="height:1px;background-color:rgba(212,162,83,0.2);margin-bottom:16px;"></div>
        <div style="font-size:11px;color:#9b9282;line-height:1.6;">
          12-14 Domziegelhof, 24837 Schleswig · Do–Sa ab 18:00 Uhr · @kingslounge.official
        </div>
      </td>
    </tr>
  </table>
</body>
</html>`;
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

module.exports = { signCompact, verifyCompact, createTransporter, getLogoAttachment, esc, detailRow, emailShell, statusPage };
