const { verifyCompact, createTransporter, getLogoAttachment, esc, detailRow, emailShell, statusPage } = require("../_lib/mail");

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
  const attachments = getLogoAttachment();

  if (transporter) {
    try {
      if (isConfirm) {
        await transporter.sendMail({
          from: `"KING SHISHA LOUNGE" <${process.env.SMTP_USER}>`,
          to: email,
          subject: `✓ Reservierung bestätigt (#${id}) — KING SHISHA LOUNGE`,
          attachments,
          text:
            `Hallo ${name},\n\n` +
            `deine Reservierung (#${id}) ist bestätigt!\n` +
            `Datum & Zeit: ${date} um ${time} Uhr\nPersonen: ${guests} (${area})\nSetup: ${flavor}\n` +
            `Adresse: 12-14 Domziegelhof, 24837 Schleswig\n\nWir freuen uns auf euch!`,
          html: emailShell({
            title: "Dein Tisch ist bestätigt!",
            badge: id,
            bodyHtml: `
              <p style="margin:0 0 18px;font-size:14px;line-height:1.65;color:#d8ceb8;text-align:center;">
                Hallo <strong style="color:#f6efe2;">${esc(name)}</strong>, wir freuen uns auf euch! Deine Reservierung ist hiermit <strong style="color:#4ade80;">verbindlich bestätigt</strong>.
              </p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#0b0d12;border:1px solid rgba(212,162,83,0.48);border-radius:14px;overflow:hidden;">
                ${detailRow("Datum & Zeit", `${esc(date)} · ${esc(time)} Uhr`, false)}
                ${detailRow("Personen", `${esc(guests)} · ${esc(area)}`, false)}
                ${detailRow("Setup", esc(flavor), false)}
                ${detailRow("Adresse", "12-14 Domziegelhof, 24837 Schleswig", true)}
              </table>
            `,
          }),
        });
      } else {
        await transporter.sendMail({
          from: `"KING SHISHA LOUNGE" <${process.env.SMTP_USER}>`,
          to: email,
          subject: `Update zu deiner Anfrage (#${id}) — KING SHISHA LOUNGE`,
          attachments,
          text:
            `Hallo ${name},\n\n` +
            `leider sind für ${date} um ${time} Uhr aktuell alle Tische belegt, sodass wir deine Anfrage (#${id}) diesmal nicht bestätigen können.\n` +
            `Schreib uns gerne auf Instagram (@kingslounge.official), dann finden wir direkt eine andere Uhrzeit!`,
          html: emailShell({
            title: "Leider ausgebucht",
            badge: id,
            bodyHtml: `
              <p style="margin:0 0 16px;font-size:14px;line-height:1.65;color:#d8ceb8;text-align:center;">
                Hallo <strong style="color:#f6efe2;">${esc(name)}</strong>, leider sind für <strong style="color:#f6efe2;">${esc(date)}</strong> um <strong style="color:#f6efe2;">${esc(time)} Uhr</strong> aktuell alle Tische belegt.
              </p>
              <p style="margin:0;font-size:14px;line-height:1.65;color:#d8ceb8;text-align:center;">
                Schreib uns gerne kurz auf Instagram (<strong style="color:#f3cd82;">@kingslounge.official</strong>), dann finden wir direkt eine andere Uhrzeit für euch!
              </p>
            `,
          }),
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
