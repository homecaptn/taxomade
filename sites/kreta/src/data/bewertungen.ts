// Google-Bewertungen von taxomade. Werden beim Build einmal über die Places API geladen
// (kein Aufruf im Browser der Besucher). Ohne Schlüssel oder bei einem Fehler
// bleibt der Block einfach weg. Schreibt keine Datei und berührt taxomade nicht.
// Bewusst KEIN Review-/AggregateRating-Schema: Es sind Bewertungen von taxomade auf Google.

export interface Bewertung { autor: string; url: string; sterne: number; wann: string; text: string; uebersetzt: boolean }
export interface Bewertungen { schnitt: number; anzahl: number; mapsUrl: string; liste: Bewertung[] }

const PLACE_ID = 'ChIJo49bvYmDPiUR59Jbta_gexc'; // Google-Unternehmensprofil taxomade

async function lade(): Promise<Bewertungen | null> {
  if (process.env.KRETA_BEWERTUNGEN_MOCK) {
    const text = 'Platzhalter für den lokalen Test. '.repeat(4).trim();
    return {
      schnitt: 5, anzahl: 5, mapsUrl: 'https://maps.google.com/',
      liste: [1, 2, 3, 4, 5].map((n) => ({ autor: `Testname ${n}`, url: 'https://maps.google.com/', sterne: 5, wann: 'vor 2 Monaten', text: n === 2 ? text.repeat(5) : text, uebersetzt: n > 2 })),
    };
  }
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) {
    console.warn('[bewertungen] kein GOOGLE_PLACES_API_KEY, Block wird ausgeblendet');
    return null;
  }
  try {
    const r = await fetch(`https://places.googleapis.com/v1/places/${PLACE_ID}?languageCode=de`, {
      headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'rating,userRatingCount,googleMapsUri,reviews' },
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const p = await r.json();
    const liste: Bewertung[] = (p.reviews ?? [])
      .map((b: any) => {
        const text = (b.text?.text ?? b.originalText?.text ?? '').trim();
        return {
          autor: b.authorAttribution?.displayName ?? 'Google-Nutzer',
          url: b.googleMapsUri ?? b.authorAttribution?.uri ?? p.googleMapsUri,
          sterne: b.rating,
          wann: b.relativePublishTimeDescription ?? '',
          text,
          uebersetzt: Boolean(b.originalText?.text) && b.originalText.text.trim() !== text,
        };
      })
      .filter((b: Bewertung) => b.text);
    if (!p.rating || !liste.length) throw new Error('keine Bewertungen erhalten');
    console.log(`[bewertungen] ${liste.length} geladen, Schnitt ${p.rating} (${p.userRatingCount})`);
    for (const b of liste) console.log(`[bewertungen] ${b.sterne}★ ${b.wann}, ${b.text.length} Zeichen, übersetzt: ${b.uebersetzt}: ${b.text.slice(0, 160).replace(/\s+/g, ' ')}`);
    return { schnitt: p.rating, anzahl: p.userRatingCount, mapsUrl: p.googleMapsUri, liste };
  } catch (e) {
    console.warn('[bewertungen] nicht verfügbar, Block wird ausgeblendet:', (e as Error).message);
    return null;
  }
}

let cache: Promise<Bewertungen | null> | undefined;
export const holeBewertungen = () => (cache ??= lade());
