const { signCompact, createTransporter, getLogoAttachment, esc, detailRow, emailShell } = require("./_lib/mail");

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
    const attachments = getLogoAttachment();

    let confirmHref = "";
    let rejectHref = "";
    let actionText = "";

    if (!isVercelDefaultDomain) {
      const common = [id, name, email, date, time, guests, area, flavor];
      const sigConfirm = signCompact([...common, "c"]);
      const sigReject = signCompact([...common, "r"]);
      const qsBase = new URLSearchParams({
        id, n: name, e: email, d: date, t: time, g: guests, ar: area, f: flavor,
      }).toString();
      confirmHref = `${baseUrl}/api/reserve/action?${qsBase}&a=c&s=${sigConfirm}`;
      rejectHref = `${baseUrl}/api/reserve/action?${qsBase}&a=r&s=${sigReject}`;
      actionText = `\nBestätigen: ${confirmHref}\nAblehnen: ${rejectHref}\n`;
    } else {
      const confirmSubject = encodeURIComponent(`✓ Reservierung bestätigt (${id}) — KING SHISHA LOUNGE`);
      const confirmBody = encodeURIComponent(
        `Hallo ${name},\n\nwir freuen uns auf euch! Deine Reservierung (${id}) für ${guests} (${area}) am ${date} um ${time} Uhr ist hiermit bestätigt.\nSetup: ${flavor}\nAdresse: 12-14 Domziegelhof, 24837 Schleswig\n\nBis bald!\nKING SHISHA LOUNGE`
      );
      const rejectSubject = encodeURIComponent(`Update zu deiner Anfrage (${id}) — KING SHISHA LOUNGE`);
      const rejectBody = encodeURIComponent(
        `Hallo ${name},\n\nleider sind für ${date} um ${time} Uhr aktuell alle Tische belegt, sodass wir deine Anfrage (${id}) diesmal nicht bestätigen können.\nSchreib uns gerne auf Instagram (@kingslounge.official), dann finden wir direkt eine andere Uhrzeit!\n\nKING SHISHA LOUNGE`
      );
      confirmHref = `mailto:${email}?subject=${confirmSubject}&body=${confirmBody}`;
      rejectHref = `mailto:${email}?subject=${rejectSubject}&body=${rejectBody}`;
      actionText = `\nZum Bestätigen oder Ablehnen einfach auf diese Mail antworten (Kunde: ${email}).\n`;
    }

    const detailsCardHtml = `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#0b0d12;border:1px solid rgba(212,162,83,0.48);border-radius:14px;overflow:hidden;">
        ${detailRow("Gast", esc(name), false)}
        ${detailRow("Personen", `${esc(guests)} · ${esc(area)}`, false)}
        ${detailRow("Datum & Zeit", `${esc(date)} · ${esc(time)} Uhr`, false)}
        ${detailRow("Wunsch-Shisha", esc(flavor), false)}
        ${detailRow("Telefon", esc(phone), false)}
        ${detailRow("E-Mail", esc(email), true)}
      </table>
    `;

    // 1. Luxury Schwarz-Gold Mail to Lounge Owner
    await transporter.sendMail({
      from: `"KING SHISHA LOUNGE" <${process.env.SMTP_USER}>`,
      to: ownerEmail,
      subject: `Neue Reservierung ${id}: ${name} (${guests}, ${date} ${time})`,
      attachments,
      text:
        `KING SHISHA LOUNGE · Neue Reservierungsanfrage (#${id})\n\n` +
        `Gast: ${name}\nPersonen: ${guests} (${area})\nDatum & Zeit: ${date} um ${time} Uhr\n` +
        `Wunsch-Shisha: ${flavor}\nTelefon: ${phone}\nE-Mail: ${email}\n` +
        actionText,
      html: emailShell({
        title: "Neue Reservierungsanfrage",
        badge: id,
        bodyHtml: `
          ${detailsCardHtml}
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:22px;">
            <tr>
              <td width="48%" style="padding-right:6px;">
                <a href="${confirmHref}" style="display:block;text-align:center;padding:13px 12px;border-radius:999px;background-color:#d4a253;background-image:linear-gradient(135deg,#f3cd82 0%,#34a86e 100%);color:#0b0d12;font-size:12px;font-weight:800;letter-spacing:0.1em;text-decoration:none;text-transform:uppercase;">
                  &#10003; BESTÄTIGEN
                </a>
              </td>
              <td width="48%" style="padding-left:6px;">
                <a href="${rejectHref}" style="display:block;text-align:center;padding:13px 12px;border-radius:999px;background-color:#1a1014;border:1px solid #9e333c;color:#f5c2c7;font-size:12px;font-weight:800;letter-spacing:0.1em;text-decoration:none;text-transform:uppercase;">
                  &#10005; ABLEHNEN
                </a>
              </td>
            </tr>
          </table>
        `,
      }),
    });

    // 2. Luxury Schwarz-Gold Receipt Mail to Customer
    await transporter.sendMail({
      from: `"KING SHISHA LOUNGE" <${process.env.SMTP_USER}>`,
      to: email,
      subject: `Deine Reservierungsanfrage #${id} — KING SHISHA LOUNGE`,
      attachments,
      text:
        `Hallo ${name},\n\n` +
        `vielen Dank für deine Anfrage (#${id}) für ${guests} (${area}) am ${date} um ${time} Uhr.\n` +
        `Wir prüfen kurz die Verfügbarkeit und senden dir gleich deine Bestätigung per E-Mail!\n\n` +
        `KING SHISHA LOUNGE · 12-14 Domziegelhof, 24837 Schleswig`,
      html: emailShell({
        title: "Anfrage eingegangen",
        badge: id,
        bodyHtml: `
          <p style="margin:0 0 18px;font-size:14px;line-height:1.65;color:#d8ceb8;text-align:center;">
            Hallo <strong style="color:#f6efe2;">${esc(name)}</strong>, vielen Dank für deine Anfrage! Wir prüfen kurz die Verfügbarkeit und melden uns gleich mit deiner finalen Bestätigung.
          </p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#0b0d12;border:1px solid rgba(212,162,83,0.48);border-radius:14px;overflow:hidden;">
            ${detailRow("Personen", `${esc(guests)} · ${esc(area)}`, false)}
            ${detailRow("Datum & Zeit", `${esc(date)} · ${esc(time)} Uhr`, false)}
            ${detailRow("Wunsch-Shisha", esc(flavor), false)}
            ${detailRow("Adresse", "12-14 Domziegelhof, Schleswig", true)}
          </table>
        `,
      }),
    });

    return res.status(200).json({ ok: true, id, mailSent: true });
  } catch (err) {
    console.error("Vercel reserve error:", err);
    return res.status(500).json({ ok: false, error: "Serverfehler beim Senden der E-Mail.", detail: err.message });
  }
};
