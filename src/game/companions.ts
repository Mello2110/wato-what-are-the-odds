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

export type AscentPerkId =
  | 'slot_2'
  | 'quantum_coin'
  | 'headstart_bot'
  | 'instant_flow_keep'
  | 'aura_amplifier'
  | 'offline_mastery'
  | 'shield_battery'
  | 'dice_headstart'
  | 'core_magnet'
  | 'slot_3'

export type ChallengeId = 'no_shield' | 'high_risk_only' | 'minimalist' | 'tax_gauntlet'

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
    nameDe: 'Akten-Schredder',
    nameEn: 'File Shredder',
    descDe: '+45 % Schmuggel-Shards & -4 %/s zusätzlicher Verdachts-Abbau!',
    descEn: '+45% Smuggle Shards & -4%/s extra Heat decay!',
  },
  {
    id: 'overdrive',
    pair: ['walter', 'lena'],
    nameDe: 'Hochspannung',
    nameEn: 'High Voltage',
    descDe: '+25 % zusätzliches Tempo für alle Hintergrund-Maschinen!',
    descEn: '+25% extra speed for all background machines!',
  },
  {
    id: 'daredevil',
    pair: ['kevin', 'gisela'],
    nameDe: 'Draufgänger-Segen',
    nameEn: 'Daredevil Blessing',
    descDe: '+15 % permanente Kritische-Treffer-Chance!',
    descEn: '+15% permanent Critical Hit chance!',
  },
  {
    id: 'quantum_smuggle',
    pair: ['schnurri', 'nova'],
    nameDe: 'Quanten-Schmuggel',
    nameEn: 'Quantum Smuggle',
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
    descDe: 'Startet jeden Ascent mit 2×/3× Münz-Kombo & +25 % manuellen Shards.',
    descEn: 'Start every Ascent with 2×/3× Coin Combo & +25% manual Shards.',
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
    id: 'instant_flow_keep',
    costCores: 3,
    nameDe: 'Permanenter Sofort-Flow',
    nameEn: 'Permanent Instant Flow',
    descDe: 'Behält 1-Klick-Sofort-Flow dauerhaft über alle Ascents & Challenges.',
    descEn: 'Keeps 1-Click Instant Flow permanently across all Ascents & Challenges.',
  },
  {
    id: 'aura_amplifier',
    costCores: 4,
    requires: 'quantum_coin',
    nameDe: 'Odds-Aura-Verstärker',
    nameEn: 'Odds Aura Amplifier',
    descDe: 'Deine manuelle Tisch-Odds-Aura skaliert +25 % stärker auf alle Automaten!',
    descEn: 'Your manual Table Odds Aura scales +25% stronger on all machines!',
  },
  {
    id: 'offline_mastery',
    costCores: 4,
    requires: 'headstart_bot',
    nameDe: 'Langzeit-Tresor (24h)',
    nameEn: 'Long-Term Vault (24h)',
    descDe: 'Erhöht Offline-Limit von 8h auf 24h & gibt +20 % Offline-Effizienz.',
    descEn: 'Extends offline cap from 8h to 24h & grants +20% offline efficiency.',
  },
  {
    id: 'shield_battery',
    costCores: 5,
    requires: 'aura_amplifier',
    nameDe: 'Schild-Dynamo',
    nameEn: 'Shield Dynamo',
    descDe: 'Jeder CRIT deiner Automaten verkürzt den Schild-Cooldown um -1,5s.',
    descEn: 'Every machine CRIT cuts your Miss Shield cooldown by -1.5s.',
  },
  {
    id: 'dice_headstart',
    costCores: 6,
    requires: 'headstart_bot',
    nameDe: 'Würfel-Startpaket',
    nameEn: 'Dice Headstart',
    descDe: 'Startet jeden Ascent mit freigeschaltetem Würfel-Tisch & 500 Start-Shards.',
    descEn: 'Start every Ascent with Dice Table unlocked & 500 starter Shards.',
  },
  {
    id: 'core_magnet',
    costCores: 7,
    requires: 'offline_mastery',
    nameDe: 'Paradox-Magnet',
    nameEn: 'Paradox Magnet',
    descDe: '+20 % mehr Paradox-Kerne aus deinen Lifetime-Shards.',
    descEn: '+20% more Paradox Cores from your lifetime Shards.',
  },
  {
    id: 'slot_3',
    costCores: 10,
    requires: 'slot_2',
    nameDe: '3. Begleiter-Slot',
    nameEn: '3rd Companion Slot',
    descDe: 'Endgame-Power: 3 Begleiter gleichzeitig für verrückte Kombo-Builds!',
    descEn: 'Endgame power: 3 Companions at once for wild combo builds!',
  },
]

export interface AscentChallengeDef {
  id: ChallengeId
  goalShards: number
  nameDe: string
  nameEn: string
  ruleDe: string
  ruleEn: string
  rewardDe: string
  rewardEn: string
}

export const ASCENT_CHALLENGES: AscentChallengeDef[] = [
  {
    id: 'no_shield',
    goalShards: 100_000,
    nameDe: 'Ohne Sicherheitsnetz',
    nameEn: 'No Safety Net',
    ruleDe: 'Fehltritt-Schild ist im gesamten Run deaktiviert.',
    ruleEn: 'Miss Shield is disabled for the entire run.',
    rewardDe: 'Dauerhaft: Odds-Aura +20 % stärker!',
    rewardEn: 'Permanent: Odds Aura +20% stronger!',
  },
  {
    id: 'high_risk_only',
    goalShards: 250_000,
    nameDe: 'Hochrisiko-Gebot',
    nameEn: 'High-Risk Oath',
    ruleDe: 'Manuelle Wetten mit > 25 % Chance geben 0 Shards.',
    ruleEn: 'Manual bets with > 25% chance yield 0 Shards.',
    rewardDe: 'Dauerhaft: Odds-Aura-Cap steigt auf ×6,5!',
    rewardEn: 'Permanent: Odds Aura cap rises to ×6.5!',
  },
  {
    id: 'minimalist',
    goalShards: 150_000,
    nameDe: 'Minimalist',
    nameEn: 'Minimalist',
    ruleDe: 'Nur Münz- & Würfel-Automat erlaubt (höhere Automaten gesperrt).',
    ruleEn: 'Only Coin & Dice Automatons allowed (higher machines locked).',
    rewardDe: 'Dauerhaft: +15 % Offline-Effizienz!',
    rewardEn: 'Permanent: +15% Offline efficiency!',
  },
  {
    id: 'tax_gauntlet',
    goalShards: 500_000,
    nameDe: 'Steuer-Marathon',
    nameEn: 'Tax Gauntlet',
    ruleDe: 'Dauerhafte -35 % Steuer auf alle Shards (nicht freikaufbar).',
    ruleEn: 'Permanent -35% tax on all Shards (cannot be bribed).',
    rewardDe: 'Dauerhaft: Alle Automaten +25 % Shards!',
    rewardEn: 'Permanent: All machines +25% Shards!',
  },
]

export function getActiveSynergies(equipped: CompanionId[]): SynergyDef[] {
  return COMPANION_SYNERGIES.filter(
    (s) => equipped.includes(s.pair[0]) && equipped.includes(s.pair[1]),
  )
}
