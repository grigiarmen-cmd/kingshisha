const { signCompact, createTransporter, esc, emailShell } = require("./_lib/mail");

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  try {
    const data = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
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
      return res.status(400).json({ ok: false, error: "Bitte alle Pflichtfelder inkl. E-Mail ausfüllen." });
    }

    if (/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) {
      const [yy, mm, dd] = dateIso.split("-").map(Number);
      const wd = new Date(yy, mm - 1, dd).getDay();
      if (![4, 5, 6].includes(wd)) {
        return res.status(400).json({ ok: false, error: "Wir haben nur Do–Sa ab 18:00 Uhr geöffnet (Mo–Mi & So Ruhetag)." });
      }
    }

    if (/^\d{2}:\d{2}$/.test(time)) {
      const [hh] = time.split(":").map(Number);
      if (hh >= 3 && hh < 18) {
        return res.status(400).json({ ok: false, error: "Reservierungen sind erst ab 18:00 Uhr möglich." });
      }
    }

    const id = "KING-" + Math.floor(1000 + Math.random() * 9000);
    const transporter = createTransporter();
    if (!transporter) {
      return res.status(200).json({
        ok: true,
        id,
        mailSent: false,
        message: "Anfrage gespeichert (SMTP_USER / SMTP_PASS in Vercel Environment Variables eintragen).",
      });
    }

    const proto = req.headers["x-forwarded-proto"] || "https";
    const host = req.headers["x-forwarded-host"] || req.headers.host || "";
    const baseUrl = process.env.BASE_URL || `${proto}://${host}`;
    const isVercelDefaultDomain = baseUrl.includes(".vercel.app");

    const ownerEmail = process.env.OWNER_EMAIL || process.env.SMTP_USER;

    let actionButtonsHtml = "";
    let actionText = "";

    if (!isVercelDefaultDomain) {
      const common = [id, name, email, date, time, guests, area, flavor];
      const sigConfirm = signCompact([...common, "c"]);
      const sigReject = signCompact([...common, "r"]);
      const qsBase = new URLSearchParams({
        id, n: name, e: email, d: date, t: time, g: guests, ar: area, f: flavor,
      }).toString();
      const confirmUrl = `${baseUrl}/api/reserve/action?${qsBase}&a=c&s=${sigConfirm}`;
      const rejectUrl = `${baseUrl}/api/reserve/action?${qsBase}&a=r&s=${sigReject}`;
      actionButtonsHtml = `
        <div style="margin-top:24px;">
          <a href="${confirmUrl}" style="display:inline-block;padding:13px 24px;border-radius:999px;background:#22c55e;color:#08120c;font-weight:700;text-decoration:none;margin-right:10px;">Bestätigen</a>
          <a href="${rejectUrl}" style="display:inline-block;padding:13px 24px;border-radius:999px;background:#ef4444;color:#ffffff;font-weight:700;text-decoration:none;">Ablehnen</a>
        </div>`;
      actionText = `\nBestätigen: ${confirmUrl}\nAblehnen: ${rejectUrl}\n`;
    } else {
      // Strato blocks *.vercel.app URLs (550 B-URL), so use 1-tap mailto: buttons until custom domain is connected
      const confirmSubject = encodeURIComponent(`Reservierung bestätigt (${id}) — KING SHISHA LOUNGE`);
      const confirmBody = encodeURIComponent(
        `Hallo ${name},\n\nwir freuen uns auf euch! Deine Reservierung (${id}) für ${guests} (${area}) am ${date} um ${time} Uhr ist hiermit bestätigt.\nSetup: ${flavor}\nAdresse: 12-14 Domziegelhof, 24837 Schleswig\n\nBis bald!\nKING SHISHA LOUNGE`
      );
      const rejectSubject = encodeURIComponent(`Update zu deiner Anfrage (${id}) — KING SHISHA LOUNGE`);
      const rejectBody = encodeURIComponent(
        `Hallo ${name},\n\nleider sind für ${date} um ${time} Uhr aktuell alle Tische belegt, sodass wir deine Anfrage (${id}) diesmal nicht bestätigen können.\nSchreib uns gerne auf Instagram (@kingslounge.official), dann finden wir direkt eine andere Uhrzeit!\n\nKING SHISHA LOUNGE`
      );
      actionButtonsHtml = `
        <div style="margin-top:24px;">
          <a href="mailto:${esc(email)}?subject=${confirmSubject}&body=${confirmBody}" style="display:inline-block;padding:13px 24px;border-radius:999px;background:#22c55e;color:#08120c;font-weight:700;text-decoration:none;margin-right:10px;">✓ Bestätigen (Antwort-Mail)</a>
          <a href="mailto:${esc(email)}?subject=${rejectSubject}&body=${rejectBody}" style="display:inline-block;padding:13px 24px;border-radius:999px;background:#ef4444;color:#ffffff;font-weight:700;text-decoration:none;">✕ Ablehnen (Antwort-Mail)</a>
        </div>`;
      actionText = `\nZum Bestätigen oder Ablehnen einfach auf diese Mail antworten (Kunde: ${email}).\n`;
    }

    // 1. Mail to Lounge Owner
    await transporter.sendMail({
      from: `"KING SHISHA LOUNGE" <${process.env.SMTP_USER}>`,
      to: ownerEmail,
      subject: `Neue Reservierung ${id}: ${name} (${guests}, ${date} ${time})`,
      text:
        `Neue Reservierungsanfrage (${id})\n\n` +
        `Name: ${name}\nGäste: ${guests}\nDatum & Zeit: ${date} um ${time} Uhr\n` +
        `Bereich: ${area}\nWunsch-Shisha: ${flavor}\nTelefon: ${phone}\nE-Mail: ${email}\n` +
        actionText,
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
        ${actionButtonsHtml}`
      ),
    });

    // 2. Initial receipt to Customer
    await transporter.sendMail({
      from: `"KING SHISHA LOUNGE" <${process.env.SMTP_USER}>`,
      to: email,
      subject: `Deine Reservierungsanfrage ${id} — KING SHISHA LOUNGE`,
      text:
        `Hallo ${name},\n\n` +
        `vielen Dank für deine Anfrage (${id}) für ${guests} (${area}) am ${date} um ${time} Uhr.\n` +
        `Wir prüfen kurz die Verfügbarkeit und senden dir gleich deine Bestätigung per E-Mail!\n\n` +
        `KING SHISHA LOUNGE · 12-14 Domziegelhof, 24837 Schleswig`,
      html: emailShell(
        "Anfrage eingegangen",
        `<p style="font-size:15px;line-height:1.6;">Hallo <strong>${esc(name)}</strong>,</p>
        <p style="font-size:14px;line-height:1.6;color:#d8ceb8;">
          vielen Dank für deine Anfrage (<strong>${esc(id)}</strong>) für <strong>${esc(guests)}</strong> (${esc(area)}) am <strong>${esc(date)}</strong> um <strong>${esc(time)} Uhr</strong>.
          Wir prüfen kurz die Verfügbarkeit und senden dir gleich deine Bestätigung per E-Mail!
        </p>`
      ),
    });

    return res.status(200).json({ ok: true, id, mailSent: true });
  } catch (err) {
    console.error("Vercel reserve error:", err);
    return res.status(500).json({ ok: false, error: "Serverfehler beim Senden der E-Mail.", detail: err.message });
  }
};
