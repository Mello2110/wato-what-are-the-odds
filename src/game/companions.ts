export type CompanionId =
  | 'herbert'
  | 'schnurri'
  | 'mueller'
  | 'walter'
  | 'lena'
  | 'kevin'
  | 'gisela'
  | 'paolo'
  | 'felix'
  | 'chronos'
  | 'nova'
  | 'fortuna'

export type AscentPerkId = 'slot_2' | 'quantum_coin' | 'headstart_bot' | 'slot_3'

export interface CompanionDef {
  id: CompanionId
  icon: string
  nameDe: string
  nameEn: string
  roleDe: string
  roleEn: string
  effectDe: string
  effectEn: string
  unlockDe: string
  unlockEn: string
}

export const COMPANIONS: CompanionDef[] = [
  {
    id: 'herbert',
    icon: '👴',
    nameDe: 'Nachbar Herbert',
    nameEn: 'Neighbor Herbert',
    roleDe: 'Starter-Helfer',
    roleEn: 'Starter Helper',
    effectDe: '+15 % Basis-Shards auf alle Züge & öffnet das Begleiter-Netzwerk.',
    effectEn: '+15% base Shards on all moves & opens the Companion Guild.',
    unlockDe: 'Automatisch nach dem 1. Ascent',
    unlockEn: 'Automatic after 1st Ascent',
  },
  {
    id: 'schnurri',
    icon: '🐱',
    nameDe: 'Kater Schnurri',
    nameEn: 'Whiskers the Cat',
    roleDe: '100 %-Wetten-Schmuggler',
    roleEn: '100% Bet Smuggler',
    effectDe:
      'Zwackt bei JEDEM Zug (auch 100 %-Wetten!) Shards ab, erhöht aber den Verdachts-Pegel (Heat). Bei 100 % Heat droht eine Betriebsprüfung!',
    effectEn:
      'Skims Shards on EVERY move (including 100% bets!), but builds Heat. At 100% Heat, an Audit Penalty triggers!',
    unlockDe: 'Ascent 1 + Erfolg „Omi verzählt sich“ (100 %-Wette)',
    unlockEn: 'Ascent 1 + "Omi Miscounted" achievement (100% bet)',
  },
  {
    id: 'mueller',
    icon: '🕵️',
    nameDe: 'Finanzbeamter Müller',
    nameEn: 'Auditor Müller',
    roleDe: 'Akten-Schredder',
    roleEn: 'File Shredder',
    effectDe:
      'Baut Verdacht (Heat) um -8 %/s ab und halbiert die Finanzamt-Steuer. Perfekter Partner für Kater Schnurri!',
    effectEn:
      'Reduces Heat by -8%/s and halves Tax Office penalties. Perfect partner for Whiskers!',
    unlockDe: 'Ascent 1 + Finanzamt-Krise einmal überwunden',
    unlockEn: 'Ascent 1 + Tax Office Crisis defeated once',
  },
  {
    id: 'walter',
    icon: '🔧',
    nameDe: 'Werkstatt-Opa Walter',
    nameEn: 'Mechanic Walter',
    roleDe: 'Maschinen-Tuner',
    roleEn: 'Machine Tuner',
    effectDe: 'Alle Hintergrund-Maschinen im Rack laufen +30 % schneller.',
    effectEn: 'All background machines in the Rack run +30% faster.',
    unlockDe: 'Ascent 1 + Münz-Automat Lv. 5',
    unlockEn: 'Ascent 1 + Coin Machine Lv. 5',
  },
  {
    id: 'lena',
    icon: '⚡',
    nameDe: 'Elektrikerin Lena',
    nameEn: 'Electrician Lena',
    roleDe: 'Rack-Synergie',
    roleEn: 'Rack Synergy',
    effectDe: '+25 % Shard-Ertrag für alle Maschinen, sobald mindestens 2 Automaten aktiv sind.',
    effectEn: '+25% Shard output for all machines when at least 2 are online.',
    unlockDe: 'Ascent 1 + Münz- & Würfel-Automat aktiv',
    unlockEn: 'Ascent 1 + Coin & Dice Machines unlocked',
  },
  {
    id: 'kevin',
    icon: '🛹',
    nameDe: 'Stuntman-Enkel Kevin',
    nameEn: 'Stunt Grandson Kevin',
    roleDe: 'Risiko-Junkie',
    roleEn: 'Risk Junkie',
    effectDe: 'Erhöht deinen Risiko-Rate-Multiplikator um ×1,60.',
    effectEn: 'Boosts your Risk Rate multiplier by ×1.60.',
    unlockDe: 'Ascent 1 + Beste Risiko-Rate ≥ 2,0 bit/Zug',
    unlockEn: 'Ascent 1 + Best Risk Rate ≥ 2.0 bit/move',
  },
  {
    id: 'gisela',
    icon: '🛡️',
    nameDe: 'Schutzengel Gisela',
    nameEn: 'Guardian Gisela',
    roleDe: 'Schild-Meisterin',
    roleEn: 'Shield Master',
    effectDe: 'Verkürzt den Fehltritt-Schild-Cooldown um -40 %.',
    effectEn: 'Reduces Miss Shield cooldown by -40%.',
    unlockDe: 'Ascent 1 + Fehltritt-Schild Lv. 2',
    unlockEn: 'Ascent 1 + Miss Shield Lv. 2',
  },
  {
    id: 'paolo',
    icon: '📷',
    nameDe: 'Paparazzo Paolo',
    nameEn: 'Paparazzo Paolo',
    roleDe: 'Skandal-Verwerter',
    roleEn: 'Scandal Monetizer',
    effectDe: '+20 % zusätzliche Trost-Entropie bei Miss & +15 % Streak-Wachstum.',
    effectEn: '+20% extra Consolation Entropy on miss & +15% streak scaling.',
    unlockDe: 'Ascent 1 + 25 abgeschlossene Runs',
    unlockEn: 'Ascent 1 + 25 completed runs',
  },
  {
    id: 'felix',
    icon: '🦊',
    nameDe: 'Croupier-Fuchs Felix',
    nameEn: 'Croupier Fox Felix',
    roleDe: 'High-Risk-Spezialist',
    roleEn: 'High-Risk Specialist',
    effectDe: '+35 % Extra-Shards auf alle manuellen Treffer mit ≤ 25 % Chance.',
    effectEn: '+35% extra Shards on all manual hits with ≤25% probability.',
    unlockDe: 'Ascent 1 + Karten-Tisch freigeschaltet',
    unlockEn: 'Ascent 1 + Card Table unlocked',
  },
  {
    id: 'chronos',
    icon: '⏳',
    nameDe: 'Uhrmacher Chronos',
    nameEn: 'Watchmaker Chronos',
    roleDe: 'Zeit-Manipulator',
    roleEn: 'Time Weaver',
    effectDe: 'Offline-Tresor läuft auf 125 % & Rate-Surge dauert +50 % länger.',
    effectEn: 'Offline Vault runs at 125% & Rate Surge lasts +50% longer.',
    unlockDe: '2. Ascent erreicht',
    unlockEn: 'Reach 2nd Ascent',
  },
  {
    id: 'nova',
    icon: '⚛️',
    nameDe: 'Dr. Nova',
    nameEn: 'Dr. Nova',
    roleDe: '100 %-Wetten-Physikerin',
    roleEn: '100% Bet Physicist',
    effectDe: 'Jede 100 %-Wette am Haupttisch lädt +15 % der Rate-Surge-Leiste auf!',
    effectEn: 'Every 100% bet on the manual table charges +15% Rate Surge!',
    unlockDe: 'Ascent 2 + Rate-Tuner freigeschaltet',
    unlockEn: 'Ascent 2 + Rate Tuner unlocked',
  },
  {
    id: 'fortuna',
    icon: '✨',
    nameDe: 'Schicksals-Katze Fortuna',
    nameEn: 'Fate Cat Fortuna',
    roleDe: 'Karma-Legende',
    roleEn: 'Karma Legend',
    effectDe: 'Verdoppelt Omis Karma-Multiplikator aus allen Errungenschaften!',
    effectEn: "Doubles Omi's Karma multiplier from all Achievements!",
    unlockDe: 'Ascent 2 + mindestens 8 Errungenschaften',
    unlockEn: 'Ascent 2 + at least 8 Achievements',
  },
]

export interface SynergyDef {
  id: string
  pair: [CompanionId, CompanionId]
  nameDe: string
  nameEn: string
  descDe: string
  descEn: string
}

export const COMPANION_SYNERGIES: SynergyDef[] = [
  {
    id: 'shredder',
    pair: ['schnurri', 'mueller'],
    nameDe: '⚡ Akten-Schredder',
    nameEn: '⚡ File Shredder',
    descDe: '+45 % Schmuggel-Shards & -4 %/s zusätzlicher Verdachts-Abbau!',
    descEn: '+45% Smuggle Shards & -4%/s extra Heat decay!',
  },
  {
    id: 'overdrive',
    pair: ['walter', 'lena'],
    nameDe: '⚡ Hochspannung',
    nameEn: '⚡ High Voltage',
    descDe: '+25 % zusätzliches Tempo für alle Hintergrund-Maschinen!',
    descEn: '+25% extra speed for all background machines!',
  },
  {
    id: 'daredevil',
    pair: ['kevin', 'gisela'],
    nameDe: '⚡ Draufgänger-Segen',
    nameEn: '⚡ Daredevil Blessing',
    descDe: '+15 % permanente Kritische-Treffer-Chance!',
    descEn: '+15% permanent Critical Hit chance!',
  },
  {
    id: 'quantum_smuggle',
    pair: ['schnurri', 'nova'],
    nameDe: '⚡ Quanten-Schmuggel',
    nameEn: '⚡ Quantum Smuggle',
    descDe: '100 %-Wetten schmuggeln Shards UND laden Rate-Surge gleichzeitig!',
    descEn: '100% bets smuggle Shards AND charge Rate Surge simultaneously!',
  },
]

export interface AscentPerkDef {
  id: AscentPerkId
  costCores: number
  requires?: AscentPerkId
  nameDe: string
  nameEn: string
  descDe: string
  descEn: string
}

export const ASCENT_PERKS: AscentPerkDef[] = [
  {
    id: 'slot_2',
    costCores: 2,
    nameDe: '2. Begleiter-Slot',
    nameEn: '2nd Companion Slot',
    descDe: 'Ermöglicht 2 gleichzeitige Begleiter – schaltet alle 2er-Synergien frei!',
    descEn: 'Equip 2 Companions simultaneously—unlocks all 2-Companion Synergies!',
  },
  {
    id: 'quantum_coin',
    costCores: 2,
    nameDe: 'Quanten-Münze',
    nameEn: 'Quantum Coin',
    descDe: 'Startet jeden Ascent mit 2×/3× Münz-Kombo & +50 % Münz-Shards.',
    descEn: 'Start every Ascent with 2×/3× Coin Combo & +50% Coin Shards.',
  },
  {
    id: 'headstart_bot',
    costCores: 3,
    nameDe: 'Start-Münz-Automat',
    nameEn: 'Starter Coin Machine',
    descDe: 'Nach jedem Ascent startet dein Münz-Automat direkt auf Lv. 1!',
    descEn: 'After every Ascent, your Coin Machine starts online at Lv. 1!',
  },
  {
    id: 'slot_3',
    costCores: 8,
    requires: 'slot_2',
    nameDe: '3. Begleiter-Slot',
    nameEn: '3rd Companion Slot',
    descDe: 'Endgame-Power: 3 Begleiter gleichzeitig für verrückte Kombo-Builds!',
    descEn: 'Endgame power: 3 Companions at once for wild combo builds!',
  },
]

export function getActiveSynergies(equipped: CompanionId[]): SynergyDef[] {
  return COMPANION_SYNERGIES.filter(
    (s) => equipped.includes(s.pair[0]) && equipped.includes(s.pair[1]),
  )
}
