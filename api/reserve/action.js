const { verifyCompact, createTransporter, esc, emailShell, statusPage } = require("../_lib/mail");

module.exports = async (req, res) => {
  const q = req.query || {};
  const id = String(q.id || "");
  const name = String(q.n || "");
  const email = String(q.e || "");
  const date = String(q.d || "");
  const time = String(q.t || "");
  const guests = String(q.g || "");
  const area = String(q.ar || "");
  const flavor = String(q.f || "");
  const action = String(q.a || "");
  const sig = String(q.s || "");

  const parts = [id, name, email, date, time, guests, area, flavor, action];
  if (!verifyCompact(parts, sig) || !["c", "r"].includes(action)) {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(403).send(statusPage("Ungültiger Link", "Dieser Bestätigungslink ist ungültig oder abgelaufen.", false));
  }

  const isConfirm = action === "c";
  const transporter = createTransporter();
  if (transporter) {
    try {
      if (isConfirm) {
        await transporter.sendMail({
          from: `"KING SHISHA LOUNGE" <${process.env.SMTP_USER}>`,
          to: email,
          subject: `Reservierung bestätigt (${id}) — KING SHISHA LOUNGE`,
          text:
            `Hallo ${name},\n\n` +
            `deine Reservierung (${id}) ist bestätigt!\n` +
            `Datum & Zeit: ${date} um ${time} Uhr\nPersonen: ${guests} (${area})\nSetup: ${flavor}\n` +
            `Adresse: 12-14 Domziegelhof, 24837 Schleswig\n\nWir freuen uns auf euch!`,
          html: emailShell(
            "Dein Tisch ist bestätigt!",
            `<p style="font-size:15px;line-height:1.6;">Hallo <strong>${esc(name)}</strong>,</p>
            <p style="font-size:14px;line-height:1.6;color:#d8ceb8;">
              wir freuen uns auf euch! Deine Reservierung (<strong>${esc(id)}</strong>) ist hiermit <strong>verbindlich bestätigt</strong>:
            </p>
            <p style="font-size:14px;line-height:1.7;background:#0b0d12;padding:14px;border-radius:10px;border:1px solid rgba(212,162,83,0.3);">
              <strong>Datum &amp; Zeit:</strong> ${esc(date)} um ${esc(time)} Uhr<br>
              <strong>Personen:</strong> ${esc(guests)} (${esc(area)})<br>
              <strong>Setup:</strong> ${esc(flavor)}<br>
              <strong>Adresse:</strong> 12-14 Domziegelhof, 24837 Schleswig
            </p>`
          ),
        });
      } else {
        await transporter.sendMail({
          from: `"KING SHISHA LOUNGE" <${process.env.SMTP_USER}>`,
          to: email,
          subject: `Update zu deiner Anfrage (${id}) — KING SHISHA LOUNGE`,
          text:
            `Hallo ${name},\n\n` +
            `leider sind für ${date} um ${time} Uhr aktuell alle Tische belegt, sodass wir deine Anfrage (${id}) diesmal nicht bestätigen können.\n` +
            `Schreib uns gerne auf Instagram (@kingslounge.official), dann finden wir direkt eine andere Uhrzeit!`,
          html: emailShell(
            "Leider ausgebucht",
            `<p style="font-size:15px;line-height:1.6;">Hallo <strong>${esc(name)}</strong>,</p>
            <p style="font-size:14px;line-height:1.6;color:#d8ceb8;">
              leider sind für <strong>${esc(date)}</strong> um <strong>${esc(time)} Uhr</strong> aktuell alle Tische belegt, sodass wir deine Anfrage (<strong>${esc(id)}</strong>) diesmal nicht bestätigen können.
            </p>
            <p style="font-size:14px;line-height:1.6;color:#d8ceb8;">
              Schreib uns gerne kurz auf Instagram (<strong>@kingslounge.official</strong>), dann finden wir direkt eine andere Uhrzeit für euch!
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
      isConfirm ? "Reservierung bestätigt!" : "Reservierung abgelehnt",
      isConfirm
        ? `Bestätigungs-E-Mail wurde automatisch an ${name} (${email}) gesendet.`
        : `Absage-E-Mail wurde automatisch an ${name} (${email}) gesendet.`,
      isConfirm
    )
  );
};
