// Prüft, ob der Fahrweg (Auto) vom Laden zur Adresse höchstens 5 km lang ist.
// Dienst: openrouteservice von HeiGIT, Kartendaten © OpenStreetMap-Mitwirkende.
// Der Schlüssel kommt aus der Netlify-Variable ORS_API_KEY und steht nie im Frontend.
const MAX_METER = 5000;
const LADEN = { adresse: "Ludwigsluster Straße 22", plz: "12619" };
const cache = new Map();

// Nur Straße und Hausnummer weitergeben, Angaben wie "3. OG" entfallen
const nurAnschrift = a => {
  const t = a.match(/^(.*?[^\d\s]\s*\d+\s*[a-zA-Z]?)(?![.\wäöüÄÖÜß])/);
  return (t ? t[1] : a).trim();
};

async function abfrage(url, optionen = {}) {
  const r = await fetch(url, {
    ...optionen,
    headers: { Authorization: process.env.ORS_API_KEY, ...optionen.headers },
    signal: AbortSignal.timeout(4000),
  });
  if (!r.ok) throw new Error("openrouteservice " + r.status);
  return r.json();
}

// Koordinaten [Länge, Breite] oder null, wenn es die Adresse in dieser PLZ nicht gibt
async function koordinaten(adresse, plz) {
  const schluessel = (adresse + "|" + plz).toLowerCase();
  if (cache.has(schluessel)) return cache.get(schluessel);
  const q = new URLSearchParams({ text: `${adresse}, ${plz}`, "boundary.country": "DE", size: "10" });
  const daten = await abfrage("https://api.heigit.org/pelias/v1/search?" + q);
  const passend = daten.features.filter(f => ["address", "street"].includes(f.properties.layer) && f.properties.postalcode === plz);
  const treffer = passend.find(f => f.properties.layer === "address") || passend[0];
  const ergebnis = treffer ? treffer.geometry.coordinates : null;
  cache.set(schluessel, ergebnis);
  return ergebnis;
}

async function fahrweg(von, nach) {
  const daten = await abfrage("https://api.heigit.org/openrouteservice/v2/directions/driving-car", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ coordinates: [von, nach] }),
  });
  const meter = daten.routes[0].summary.distance;
  if (typeof meter !== "number") throw new Error("Keine Strecke erhalten");
  return meter;
}

// status: "ok" | "zu_weit" | "unbekannt" (Adresse nicht gefunden) | "fehler" (Prüfung nicht möglich)
async function pruefeLieferung(adresse, plz) {
  const anschrift = nurAnschrift(String(adresse || ""));
  if (!anschrift || !/^\d{5}$/.test(plz)) return { status: "unbekannt" };
  try {
    if (!process.env.ORS_API_KEY) throw new Error("ORS_API_KEY fehlt in den Netlify-Einstellungen.");
    const [laden, ziel] = await Promise.all([koordinaten(LADEN.adresse, LADEN.plz), koordinaten(anschrift, plz)]);
    if (!laden) throw new Error("Laden nicht gefunden");
    if (!ziel) return { status: "unbekannt" };
    const meter = await fahrweg(laden, ziel);
    // aufrunden, damit nie "5,0 km" bei einer zu weiten Strecke erscheint
    return { status: meter <= MAX_METER ? "ok" : "zu_weit", km: Math.ceil(meter / 100) / 10 };
  } catch (err) {
    console.error(err);
    return { status: "fehler" };
  }
}

module.exports = { pruefeLieferung, nurAnschrift };
