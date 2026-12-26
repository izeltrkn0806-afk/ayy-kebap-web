// Netlify Function: Liegt die Adresse im 5-km-Liefergebiet?
const { pruefeLieferung } = require("../lib/entfernung");

exports.handler = async (event) => {
  const q = event.queryStringParameters || {};
  const ergebnis = await pruefeLieferung(String(q.strasse || "").slice(0, 200), String(q.plz || ""));
  return { statusCode: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }, body: JSON.stringify(ergebnis) };
};
