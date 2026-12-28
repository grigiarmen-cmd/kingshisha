const { verifyPayload, createTransporter, esc, emailShell, statusPage } = require("../_lib/mail");

module.exports = async (req, res) => {
  const token = req.query.token || "";
  const rec = verifyPayload(token);

  if (!rec || !["confirm", "reject"].includes(rec.action)) {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(403).send(statusPage("Ungültiger Link", "Dieser Bestätigungslink ist ungültig oder abgelaufen.", false));
  }

  const transporter = createTransporter();
  if (transporter) {
    try {
      if (rec.action === "confirm") {
        await transporter.sendMail({
          from: `"KING SHISHA LOUNGE" <${process.env.SMTP_USER}>`,
          to: rec.email,
          subject: `✓ Reservierung bestätigt (${rec.id}) — KING SHISHA LOUNGE`,
          html: emailShell(
            "Dein Tisch ist bestätigt!",
            `<p style="font-size:15px;line-height:1.6;">Hallo <strong>${esc(rec.name)}</strong>,</p>
            <p style="font-size:14px;line-height:1.6;color:#d8ceb8;">
              wir freuen uns auf euch! Deine Reservierung (<strong>${esc(rec.id)}</strong>) ist hiermit <strong>verbindlich bestätigt</strong>:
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
          subject: `Update zu deiner Anfrage (${rec.id}) — KING SHISHA LOUNGE`,
          html: emailShell(
            "Leider ausgebucht",
            `<p style="font-size:15px;line-height:1.6;">Hallo <strong>${esc(rec.name)}</strong>,</p>
            <p style="font-size:14px;line-height:1.6;color:#d8ceb8;">
              leider sind für <strong>${esc(rec.date)}</strong> um <strong>${esc(rec.time)} Uhr</strong> aktuell alle Tische belegt, sodass wir deine Anfrage (<strong>${esc(rec.id)}</strong>) diesmal nicht bestätigen können.
            </p>
            <p style="font-size:14px;line-height:1.6;color:#d8ceb8;">
              Schreib uns gerne kurz auf Instagram (<a href="https://www.instagram.com/kingslounge.official/" style="color:#f3cd82;">@kingslounge.official</a>), dann finden wir direkt eine andere Uhrzeit für euch!
            </p>`
          ),
        });
      }
    } catch (err) {
      console.error("Vercel action mail error:", err);
    }
  }

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  return res.status(200).send(
    statusPage(
      rec.action === "confirm" ? "Reservierung bestätigt!" : "Reservierung abgelehnt",
      rec.action === "confirm"
        ? `Bestätigungs-E-Mail wurde automatisch an ${rec.name} (${rec.email}) gesendet.`
        : `Absage-E-Mail wurde automatisch an ${rec.name} (${rec.email}) gesendet.`,
      rec.action === "confirm"
    )
  );
};
