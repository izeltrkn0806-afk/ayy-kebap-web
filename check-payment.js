// Netlify Function: prüft bei Stripe, ob wirklich bezahlt wurde, und liefert den WhatsApp-Text.
// So kann niemand durch bloßes Aufrufen von /?paid=1 eine "bezahlte" Bestellung vortäuschen.
const Stripe = require("stripe");

const antwort = (statusCode, daten) => ({ statusCode, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }, body: JSON.stringify(daten) });
const euro = cent => (cent / 100).toFixed(2).replace(".", ",") + " €";

exports.handler = async (event) => {
  const id = (event.queryStringParameters || {}).session_id || "";
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) return antwort(400, { fehler: "Keine gültige Zahlung gefunden." });
  if (!process.env.STRIPE_SECRET_KEY) return antwort(500, { fehler: "Online-Zahlung ist noch nicht eingerichtet." });
  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const s = await stripe.checkout.sessions.retrieve(id);
    if (s.payment_status !== "paid") return antwort(402, { fehler: "Die Zahlung ist noch nicht bestätigt." });
    // Der Link enthält Kundendaten, deshalb gilt er nur 48 Stunden
    if (Date.now() / 1000 - s.created > 48 * 3600) return antwort(410, { fehler: "Dieser Link ist abgelaufen." });

    const m = s.metadata || {};
    let bestellung = "";
    for (let i = 1; m["Bestellung_" + i]; i++) bestellung += m["Bestellung_" + i];

    const text = (s.livemode ? "" : "*** TESTZAHLUNG – NICHT ZUBEREITEN ***\n") +
      "Bestellung bei Ayy Kebap\n" + bestellung.replace(/; (?=\d+\) )/g, "\n") +
      `\nGesamt: ${euro(s.amount_total)}` +
      `\n\nName: ${m.Name}\nTelefon: ${m.Telefon}\nAdresse: ${m.Adresse}` +
      (m.Entfernung ? `\nEntfernung: ${m.Entfernung}` : "") +
      (m.Bemerkung ? `\nBemerkung: ${m.Bemerkung}` : "") +
      `\nZahlungsart: BEZAHLT per Stripe\nZahlungs-Nr.: ${s.id.slice(-8)}`;
    return antwort(200, { text });
  } catch (err) {
    console.error(err);
    return antwort(500, { fehler: "Die Zahlung konnte gerade nicht geprüft werden." });
  }
};
