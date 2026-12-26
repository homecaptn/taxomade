// Rechenmodell für den Kostenrechner. Läuft beim Build (Startwerte) und im Browser.
// Richtwerte passend zu /leben/lebenshaltungskosten/, /leben/strom-nebenkosten/ und /leben/internet-handy/.
// Wer hier Werte ändert, sollte die Tabellen dort mitziehen.

export const REGION_MIETE = { chania: 10.63, rethymno: 10.0, heraklion: 10.4, lasithi: 8.67 }; // € pro m², Inserate Q3 2026
export const REGION_NAME = { chania: 'Chania', rethymno: 'Rethymno', heraklion: 'Heraklion', lasithi: 'Lasithi' };
const LAGE = { stadt: 1, meer: 1.25, dorf: 0.8 };
const KLIMA = { wenig: 0.8, normal: 1, viel: 1.4 };
const STIL = { sparsam: 0.8, normal: 1, gross: 1.4 };
// Private Krankenversicherung pro Erwachsenem: Krankenhaustarif bis Vollschutz
const PKV = { u40: [80, 180], u60: [130, 300], ab60: [250, 450] };

export interface Eingabe {
  erw: 1 | 2;
  kinder: number;
  region: keyof typeof REGION_MIETE;
  lage: keyof typeof LAGE;
  wohnen: 'miete' | 'eigen';
  qm: number;
  moebliert: boolean;
  klima: keyof typeof KLIMA;
  autos: number;
  kv: 'gesetzlich' | 'privat';
  alter: keyof typeof PKV;
  stil: keyof typeof STIL;
  fluege: number;
  budget: number;
}

export const START: Eingabe = {
  erw: 2, kinder: 0, region: 'heraklion', lage: 'stadt', wohnen: 'miete', qm: 70, moebliert: false,
  klima: 'normal', autos: 1, kv: 'gesetzlich', alter: 'u60', stil: 'normal', fluege: 1, budget: 0,
};

export interface Posten { id: string; name: string; von: number; bis: number }

const auf5 = (n: number) => Math.round(n / 5) * 5;

export function berechne(e: Eingabe) {
  const personen = e.erw + e.kinder;
  const paar = e.erw === 2;
  const stil = STIL[e.stil];
  const posten: Posten[] = [];
  const add = (id: string, name: string, von: number, bis: number) => posten.push({ id, name, von: auf5(von), bis: auf5(bis) });

  if (e.wohnen === 'miete') {
    const kalt = e.qm * REGION_MIETE[e.region] * LAGE[e.lage] * (e.moebliert ? 1.15 : 1);
    add('wohnen', 'Kaltmiete', kalt, kalt * 1.2);
  } else {
    add('wohnen', 'Eigenes Haus: Steuer, Versicherung, Reparaturen', e.qm * 0.8, e.qm * 2);
  }
  add('strom', 'Strom, Kühlen und Heizen', (30 + 0.3 * e.qm + 10 * (personen - 1)) * KLIMA[e.klima], (60 + 0.85 * e.qm + 40 * (personen - 1)) * KLIMA[e.klima]);
  const mehr = Math.max(0, personen - 2);
  add('wasser', 'Wasser und Gemeindeabgaben', 15 + 5 * mehr, 30 + 10 * mehr);
  add('netz', 'Internet und Handy', paar ? 55 : 40, paar ? 80 : 60);
  add('essen', 'Lebensmittel und Drogerie', ((paar ? 500 : 300) + 120 * e.kinder) * stil, ((paar ? 700 : 450) + 180 * e.kinder) * stil);
  if (e.autos) add('auto', e.autos > 1 ? 'Autos' : 'Auto', 150 * e.autos, 250 * e.autos);
  add('freizeit', 'Taverne, Kaffee, Freizeit', ((paar ? 250 : 150) + 40 * e.kinder) * stil, ((paar ? 450 : 300) + 90 * e.kinder) * stil);
  if (e.kv === 'privat') add('kv', 'Private Krankenversicherung', PKV[e.alter][0] * e.erw + 25 * e.kinder, PKV[e.alter][1] * e.erw + 60 * e.kinder);
  if (e.fluege) add('fluege', 'Flüge nach Deutschland', (200 * e.fluege * personen) / 12, (350 * e.fluege * personen) / 12);

  const von = posten.reduce((s, p) => s + p.von, 0);
  const bis = posten.reduce((s, p) => s + p.bis, 0);
  // Start bei Miete: erste Monatsmiete plus ein bis zwei Monatsmieten Kaution
  const start = e.wohnen === 'miete' ? { von: posten[0].von * 2, bis: posten[0].bis * 3 } : null;
  return { posten, von, bis, start };
}

export const euro = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 0 }) + '\u00a0€';
export const spanne = (von: number, bis: number) => `${von.toLocaleString('de-DE')} bis ${euro(bis)}`;
