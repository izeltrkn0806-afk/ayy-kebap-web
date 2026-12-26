// Netlify Function: erstellt eine Stripe-Checkout-Session.
// Der geheime Schlüssel bleibt hier auf dem Server (Netlify-Variable STRIPE_SECRET_KEY).
// WICHTIG: Preise stehen HIER und in index.html. Bei Preisänderungen beide anpassen!
const Stripe = require("stripe");
const { pruefeLieferung } = require("../lib/entfernung");

const S = ["Kräuter","Knoblauch","Scharf","Ketchup","Mayo","Ohne Soße"];
const K = ["Ketchup","Mayo","Kräuter","Knoblauch"];
const SALAT = ["Zwiebeln","Eisbergsalat","Rotkohl","Tomaten","Gurken"];
const GETRAENKE = ["Cola","Sprite","Fanta","Mezzo Mix","Clubmate","Uludag","Mineralwasser","Multivitaminsaft","Rubicon","Apfelschorle","Tymbark","Capri-Sonne","Stilles Wasser","Ayran"];

// Preise in Euro. Extras in "extra" sind Aufpreise.
const PREISE = {
  "Döner Menü": {"preis":13,"wahl":["Rind","Hähnchen"],"sosse":"S","ohne":1,"getraenk":1},
  "Köfte Menü": {"preis":14.5,"sosse":"S","ohne":1,"getraenk":1},
  "Chicken Nuggets Menü": {"preis":11.5,"sosse":"K"},
  "Döner": {"preis":7,"wahl":["Rind","Hähnchen"],"sosse":"S","ohne":1,"extra":{"Extra Soße":1,"Extra Käse":1}},
  "Döner mit Käse": {"preis":8,"wahl":["Rind","Hähnchen"],"sosse":"S","ohne":1,"extra":{"Extra Soße":1,"Extra Käse":1}},
  "Döner Brot": {"preis":2,"wahl":["Rind","Hähnchen"],"sosse":"S","ohne":1,"extra":{"Extra Soße":1,"Extra Käse":1}},
  "Big Döner im Brot": {"preis":8,"wahl":["Rind","Hähnchen"],"sosse":"S","ohne":1,"extra":{"Extra Soße":1,"Extra Käse":1}},
  "Big Döner im Brot mit Käse": {"preis":9,"wahl":["Rind","Hähnchen"],"sosse":"S","ohne":1,"extra":{"Extra Soße":1,"Extra Käse":1}},
  "Jumbo Döner im Brot": {"preis":9,"wahl":["Rind","Hähnchen"],"sosse":"S","ohne":1,"extra":{"Extra Soße":1,"Extra Käse":1}},
  "Jumbo Döner im Brot mit Käse": {"preis":10,"wahl":["Rind","Hähnchen"],"sosse":"S","ohne":1,"extra":{"Extra Soße":1,"Extra Käse":1}},
  "Dürüm Döner": {"preis":8,"wahl":["Rind","Hähnchen"],"sosse":"S","ohne":1,"extra":{"Extra Soße":1,"Extra Käse":1}},
  "Big Dürüm": {"preis":9,"wahl":["Rind","Hähnchen"],"sosse":"S","ohne":1,"extra":{"Extra Soße":1,"Extra Käse":1}},
  "Döner Box klein": {"preis":7,"wahl":["Rind","Hähnchen"],"wahl2":["Pommes","Salat"],"sosse":"S","ohne":1,"extra":{"Extra Soße":1,"Extra Käse":1}},
  "Döner Box klein mit Käse": {"preis":8,"wahl":["Rind","Hähnchen"],"wahl2":["Pommes","Salat"],"sosse":"S","ohne":1,"extra":{"Extra Soße":1,"Extra Käse":1}},
  "Döner Box groß": {"preis":8,"wahl":["Rind","Hähnchen"],"wahl2":["Pommes","Salat"],"sosse":"S","ohne":1,"extra":{"Extra Soße":1,"Extra Käse":1}},
  "Döner Box groß mit Käse": {"preis":9,"wahl":["Rind","Hähnchen"],"wahl2":["Pommes","Salat"],"sosse":"S","ohne":1,"extra":{"Extra Soße":1,"Extra Käse":1}},
  "Döner Teller": {"preis":11,"wahl":["Rind","Hähnchen"],"wahl2":["Pommes","Salat"],"sosse":"S","ohne":1,"extra":{"Extra Soße":1,"Extra Käse":1}},
  "Döner Teller groß": {"preis":14,"wahl":["Rind","Hähnchen"],"wahl2":["Pommes","Salat"],"sosse":"S","ohne":1,"extra":{"Extra Soße":1,"Extra Käse":1}},
  "Schnitzel im Brot": {"preis":7.5,"sosse":"S","ohne":1},
  "Schnitzel Teller": {"preis":14,"wahl":["Pommes","Reis"],"sosse":"S","ohne":1},
  "Schnitzel pur": {"preis":4},
  "Schnitzel mit Pommes": {"preis":8},
  "Türkische Pizza natur": {"preis":4},
  "Türkische Pizza mit Salat": {"preis":6.5,"sosse":"S","ohne":1},
  "Türkische Pizza mit Dönerfleisch": {"preis":8.5,"wahl":["Rind","Hähnchen"],"sosse":"S","ohne":1},
  "Türkische Pizza mit Dönerfleisch & Käse": {"preis":9,"wahl":["Rind","Hähnchen"],"sosse":"S","ohne":1},
  "Veggie Döner": {"preis":6,"sosse":"S","ohne":1},
  "Seitan Döner": {"preis":7,"sosse":"S","ohne":1},
  "Falafel im Brot": {"preis":7,"sosse":"S","ohne":1},
  "Falafel Dürüm": {"preis":8,"sosse":"S","ohne":1},
  "Falafel Teller": {"preis":14,"sosse":"S","ohne":1},
  "Halloumi im Brot": {"preis":7,"sosse":"S","ohne":1},
  "Halloumi Dürüm": {"preis":8,"sosse":"S","ohne":1},
  "Halloumi Teller": {"preis":14,"sosse":"S","ohne":1},
  "Köfte im Brot": {"preis":8,"sosse":"S","ohne":1},
  "Köfte Teller": {"preis":15,"wahl":["Pommes","Reis"],"sosse":"S","ohne":1},
  "Currywurst": {"preis":4,"variante":{"ohne Pommes":4,"mit Pommes":8},"sosse":"K"},
  "Hamburger": {"preis":7,"sosse":"S","ohne":1,"extra":{"Extra Patty":2}},
  "Cheeseburger": {"preis":7,"sosse":"S","ohne":1,"extra":{"Extra Patty":2}},
  "Crispy Chicken Burger": {"preis":7,"sosse":"S","ohne":1,"extra":{"Extra Patty":2}},
  "Chicken Nuggets (6er)": {"preis":6,"variante":{"ohne Pommes":6,"mit Pommes":10},"sosse":"K"},
  "Mozzarella Sticks (6er)": {"preis":6,"variante":{"ohne Pommes":6,"mit Pommes":10},"sosse":"K"},
  "Pommes frites": {"preis":4,"variante":{"klein":4,"groß":5.5},"sosse":"K"},
  "Soße in Schale": {"preis":2,"wahl":["Kräuter","Knoblauch","Scharf"]},
  "Extra Käse": {"preis":1},
  "Gemischter Salat": {"preis":6,"sosse":"S","ohne":1},
  "Ayy Chickensalat": {"preis":7,"sosse":"S","ohne":1},
  "Gemischter Salat mit Oliven & Käse": {"preis":7,"sosse":"S","ohne":1},
  "Softdrinks, Wasser & Säfte": {"preis":2.5,"variante":{"0,33 l":2.5,"0,5 l":3},"wahl":["Cola","Sprite","Fanta","Mezzo Mix","Clubmate","Uludag","Mineralwasser","Multivitaminsaft","Rubicon","Apfelschorle","Tymbark","Capri-Sonne","Stilles Wasser"]},
  "Red Bull": {"preis":3.5},
  "Ayran": {"preis":2.5},
  "Bier": {"preis":2.5,"variante":{"0,33 l":2.5,"0,5 l":3},"wahl":["Berliner Pilsner","Berliner Kindl","Budweiser","Tyskie","Flensburger","Efes","Gösser","Porter Kirsch","Köstritzer","Erdinger","Erdinger Schwarz","Beck's"]},
  "Helles Lagerbier": {"preis":3.5},
  "Vodka": {"preis":3.5},
  "Herzog": {"preis":3.5},
  "Pfeffi Flasche": {"preis":3.5},
  "Jägermeister": {"preis":5.5},
  "Kümmerling": {"preis":2},
};

class Eingabefehler extends Error {}
const pruefe = (ok, text = "Deine Auswahl ist nicht mehr aktuell. Bitte lade die Seite neu.") => { if (!ok) throw new Eingabefehler(text); };
const cent = euro => Math.round(euro * 100);
const hat = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

// Lässt nur erlaubte Werte durch
function liste(werte, erlaubt) {
  if (werte === undefined) return [];
  pruefe(Array.isArray(werte) && erlaubt && werte.every(w => erlaubt.includes(w)) && new Set(werte).size === werte.length);
  return werte;
}

// Berechnet Preis und Beschreibung eines Artikels allein aus der Server-Preisliste
function artikel(a) {
  pruefe(a && typeof a.name === "string" && hat(PREISE, a.name));
  const p = PREISE[a.name], details = [];
  let preis = p.preis;

  if (p.variante) {
    const [v] = liste(a.variante, Object.keys(p.variante));
    pruefe(v); preis = p.variante[v]; details.push(v);
  }
  const wahl = liste(a.wahl, [...(p.wahl || []), ...(p.wahl2 || [])]);
  if (p.wahl) {
    pruefe(wahl.filter(w => p.wahl.includes(w)).length === 1);
    if (p.wahl2) pruefe(wahl.filter(w => p.wahl2.includes(w)).length === 1);
    details.push(wahl.join(", "));
  }
  const sosse = liste(a.sosse, p.sosse === "S" ? S : p.sosse === "K" ? K : null);
  pruefe(!sosse.includes("Ohne Soße") || sosse.length === 1);
  if (sosse.length) details.push("Soße: " + sosse.join(", "));
  const ohne = liste(a.ohne, p.ohne ? SALAT : null);
  if (ohne.length) details.push("OHNE: " + ohne.join(", "));
  const extra = liste(a.extra, p.extra && Object.keys(p.extra));
  extra.forEach(x => preis += p.extra[x]);
  if (extra.length) details.push("Extra: " + extra.join(", "));
  if (p.getraenk) {
    pruefe(GETRAENKE.includes(a.getraenk));
    details.push("Getränk: " + a.getraenk);
  }
  return { name: a.name, preis: cent(preis), text: details.join(" | ") };
}

const antwort = (statusCode, daten) => ({ statusCode, headers: { "Content-Type": "application/json" }, body: JSON.stringify(daten) });
const feld = (wert, max, pflicht) => {
  const t = typeof wert === "string" ? wert.trim() : "";
  pruefe(t || !pflicht, "Bitte Name, Telefonnummer und Adresse eintragen.");
  pruefe(t.length <= max, "Eine Eingabe ist zu lang.");
  return t;
};

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return antwort(405, { fehler: "Nur POST erlaubt." });
  if (!process.env.STRIPE_SECRET_KEY) {
    console.error("STRIPE_SECRET_KEY fehlt in den Netlify-Einstellungen.");
    return antwort(500, { fehler: "Online-Zahlung ist noch nicht eingerichtet: STRIPE_SECRET_KEY fehlt in Netlify." });
  }
  try {
    let daten;
    try { daten = JSON.parse(event.body); } catch { pruefe(false); }
    pruefe(daten && daten.kunde && Array.isArray(daten.artikel));
    pruefe(daten.artikel.length > 0, "Der Warenkorb ist leer.");
    pruefe(daten.artikel.length <= 50, "Bitte ruf uns für so große Bestellungen an.");

    const kunde = {
      Name: feld(daten.kunde.name, 100, true),
      Telefon: feld(daten.kunde.telefon, 40, true),
      Adresse: feld(daten.kunde.adresse, 250, true),
      Bemerkung: feld(daten.kunde.bemerkung, 450),
    };
    const plz = feld(daten.kunde.plz, 5, true);
    const lage = await pruefeLieferung(kunde.Adresse, plz);
    pruefe(lage.status !== "zu_weit", `Leider liefern wir nur bis 5 km Fahrweg. Zu dir sind es ca. ${String(lage.km).replace(".", ",")} km.`);
    pruefe(lage.status !== "unbekannt", "Adresse nicht gefunden. Bitte prüfe Schreibweise, Hausnummer und PLZ.");
    pruefe(lage.status === "ok", "Die Entfernung kann gerade nicht geprüft werden. Bitte versuch es gleich noch einmal.");
    kunde.Adresse += ", " + plz;
    kunde.Entfernung = `ca. ${String(lage.km).replace(".", ",")} km`;
    const posten = daten.artikel.map(artikel);
    const bestellung = posten.map((p, i) => `${i + 1}) ${p.name}${p.text ? " [" + p.text + "]" : ""}`).join("; ");

    // Stripe erlaubt 500 Zeichen je Metadaten-Feld, deshalb wird die Bestellung aufgeteilt
    const metadata = { ...kunde };
    const teile = bestellung.match(/[\s\S]{1,500}/g);
    pruefe(teile.length <= 40, "Bitte ruf uns für so große Bestellungen an.");
    teile.forEach((t, i) => metadata["Bestellung_" + (i + 1)] = t);

    const beschreibung = `${kunde.Name}, ${kunde.Telefon}, ${kunde.Adresse} | ${bestellung}` + (kunde.Bemerkung ? ` | Bemerkung: ${kunde.Bemerkung}` : "");
    const basis = process.env.URL || `https://${event.headers.host}`;
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

    // Ohne "payment_method_types": Stripe zeigt die im Dashboard aktivierten Zahlarten an
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      locale: "de",
      line_items: posten.map(p => ({
        quantity: 1,
        price_data: { currency: "eur", unit_amount: p.preis, product_data: { name: p.name, ...(p.text && { description: p.text }) } },
      })),
      metadata,
      payment_intent_data: { description: beschreibung.slice(0, 1000), metadata }, // sichtbar bei der Zahlung
      success_url: `${basis}/?paid=1&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${basis}/#karte`,
    });
    return antwort(200, { url: session.url });
  } catch (err) {
    if (err instanceof Eingabefehler) return antwort(400, { fehler: err.message });
    console.error(err);
    // Genaue Meldung anzeigen, Schlüssel dabei unkenntlich machen
    const meldung = String(err.message || err).replace(/(sk|rk)_(test|live)_[^\s"']+/g, "$1_$2_…");
    return antwort(500, { fehler: "Stripe: " + meldung });
  }
};
