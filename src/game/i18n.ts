export type Lang = 'de' | 'en'

export const TRANSLATIONS: Record<
  Lang,
  {
    skipToMain: string
    rules: string
    options: string
    streamObs: string
    achievements: string
    logout: string
    registerTitle: string
    loginTitle: string
    registerTab: string
    loginTab: string
    registerSubtitle: string
    loginSubtitle: string
    playerName: string
    password: string
    playerPlaceholder: string
    passwordPlaceholder: string
    checking: string
    registerBtn: string
    loginBtn: string
    top10Title: string
    top10Subtitle: string
    chooseGame: string
    chooseFirstGame: string
    streakActive: (n: number) => string
    showLeaderboard: string
    hideLeaderboard: string
    globalLeaderboard: string
    coinTitle: string
    coinDesc: string
    diceTitle: string
    diceDesc: string
    cardTitle: string
    cardDesc: string
    moveLabel: (n: number) => string
    otherGame: string
    readyPrompt: string
    hitLabel: string
    missLabel: string
    tipLabel: string
    resultLabel: string
    quickRestart: string
    endScreen: string
    runEndedNoHit: string
    runEndedScore: (p: string) => string
    runEndedFirstMiss: string
    runEndedUnder50: (n: number, p: string) => string
    runEndedSummary: (n: number, odds: string, rank: number | null) => string
    runEndedNotTop: (cap: string, cutoff: string) => string
    newRun: string
    leaderboardTitle: string
    rulesTitle: string
    optionsTitle: string
    reducedMotionTitle: string
    reducedMotionDesc: string
    languageTitle: string
    languageDesc: string
    on: string
    off: string
    close: string
    cumProb: string
    oddsLabel: string
    previousPage: string
    nextPage: string
    pageOf: (p: number, t: number) => string
    entriesCount: (n: string) => string
    colPlayer: string
    colChance: string
    colOdds: string
    colMoves: string
    emptyLeaderboard: string
    loadingLeaderboard: string
    retry: string
    unlockedToast: string
    throwCoin: string
    rollDice: string
    drawCard: string
  }
> = {
  de: {
    skipToMain: 'Zum Hauptinhalt springen',
    rules: 'Regeln',
    options: 'Optionen',
    streamObs: 'Stream / OBS',
    achievements: 'Erfolge',
    logout: 'Abmelden',
    registerTitle: 'Namen sichern',
    loginTitle: 'Einloggen',
    registerTab: 'Registrieren',
    loginTab: 'Login',
    registerSubtitle:
      'Lege deinen Spielernamen mit einem Passwort fest (ohne E-Mail). Jeder Name ist eindeutig und schützt deine Erfolge und Runs.',
    loginSubtitle:
      'Melde dich mit deinem Spielernamen und Passwort an, um deine Runs und Erfolge weiterzuführen.',
    playerName: 'Spielername',
    password: 'Passwort',
    playerPlaceholder: 'z. B. Max',
    passwordPlaceholder: 'Mind. 4 Zeichen',
    checking: 'Prüfe…',
    registerBtn: 'Registrieren & Starten',
    loginBtn: 'Einloggen & Starten',
    top10Title: 'Top 10 Bestenliste',
    top10Subtitle: 'Nur Runs unter 50 % · Klick auf Chance öffnet Sequenz.',
    chooseGame: 'Spiel wählen',
    chooseFirstGame: 'Wähle dein erstes Spiel für diesen Run.',
    streakActive: (n) => `Aktuell ${n} Treffer in Folge. Wähle deinen nächsten Zug.`,
    showLeaderboard: 'Bestenliste',
    hideLeaderboard: 'Bestenliste ausblenden',
    globalLeaderboard: 'Globale Bestenliste',
    coinTitle: 'Münzwurf',
    coinDesc: 'Kopf oder Zahl – einzeln oder als freigeschaltete Serie.',
    diceTitle: 'Würfelwurf',
    diceDesc: 'Klassischer W6, später auch W4 und W20. Mehrfachauswahl möglich.',
    cardTitle: 'Kartenziehen',
    cardDesc: '52er-Blatt: von Rot/Schwarz bis zur exakten 1:52-Karte.',
    moveLabel: (n) => `Zug #${n}`,
    otherGame: 'Anderes Spiel',
    readyPrompt: 'Wähle deine Vorhersage für den nächsten Zug.',
    hitLabel: 'Treffer',
    missLabel: 'Daneben – Run beendet',
    tipLabel: 'Tipp',
    resultLabel: 'Ergebnis',
    quickRestart: 'Direkt neu starten',
    endScreen: 'Bestenliste',
    runEndedNoHit: 'Run beendet · Kein Treffer',
    runEndedScore: (p) => `Run beendet · ${p}`,
    runEndedFirstMiss:
      'Leider direkt im ersten Zug daneben gelegen – kein Eintrag in die Bestenliste.',
    runEndedUnder50: (n, p) =>
      `${n} Treffer (${p}), aber für die Bestenliste muss die Wahrscheinlichkeit unter 50 % liegen.`,
    runEndedSummary: (n, odds, rank) =>
      `${n} richtige Vorhersage${n === 1 ? '' : 'n'} in Folge (${odds}).${rank !== null ? ` Platz ${rank} in der Bestenliste.` : ''}`,
    runEndedNotTop: (cap, cutoff) =>
      `Nicht in den Top ${cap} (aktueller Cutoff: ${cutoff}).`,
    newRun: 'Neuer Run',
    leaderboardTitle: 'Bestenliste',
    rulesTitle: 'Spielregeln',
    optionsTitle: 'Optionen',
    reducedMotionTitle: 'Bewegung reduzieren',
    reducedMotionDesc: 'Deaktiviert Wurf- und Zieh-Animationen sowie Partikeleffekte.',
    languageTitle: 'Sprache',
    languageDesc: 'Zwischen Deutsch und Englisch umschalten.',
    on: 'An',
    off: 'Aus',
    close: 'Schließen',
    cumProb: 'Kumulative Wahrscheinlichkeit',
    oddsLabel: 'Quote',
    previousPage: 'Vorherige',
    nextPage: 'Nächste',
    pageOf: (p, t) => `Seite ${p} / ${t}`,
    entriesCount: (n) => `${n} Einträge`,
    colPlayer: 'Spieler',
    colChance: 'Chance',
    colOdds: 'Quote',
    colMoves: 'Züge',
    emptyLeaderboard: 'Noch keine abgeschlossenen Runs vorhanden.',
    loadingLeaderboard: 'Bestenliste wird geladen…',
    retry: 'Erneut laden',
    unlockedToast: 'Erfolg freigeschaltet',
    throwCoin: 'Münze werfen',
    rollDice: 'Würfeln',
    drawCard: 'Karte ziehen',
  },
  en: {
    skipToMain: 'Skip to main content',
    rules: 'Rules',
    options: 'Options',
    streamObs: 'Stream / OBS',
    achievements: 'Achievements',
    logout: 'Sign out',
    registerTitle: 'Claim Name',
    loginTitle: 'Sign In',
    registerTab: 'Register',
    loginTab: 'Login',
    registerSubtitle:
      'Pick your player name and password (no email needed). Every name is unique and protects your runs and unlocks.',
    loginSubtitle:
      'Sign in with your player name and password to continue your runs and progression.',
    playerName: 'Player name',
    password: 'Password',
    playerPlaceholder: 'e.g. Alex',
    passwordPlaceholder: 'Min. 4 characters',
    checking: 'Checking…',
    registerBtn: 'Register & Play',
    loginBtn: 'Sign In & Play',
    top10Title: 'Top 10 Leaderboard',
    top10Subtitle: 'Runs under 50% only · Click probability to inspect sequence.',
    chooseGame: 'Choose Game',
    chooseFirstGame: 'Pick your first game for this run.',
    streakActive: (n) => `Current streak: ${n} hit${n === 1 ? '' : 's'}. Pick your next move.`,
    showLeaderboard: 'Leaderboard',
    hideLeaderboard: 'Hide Leaderboard',
    globalLeaderboard: 'Global Leaderboard',
    coinTitle: 'Coin Flip',
    coinDesc: 'Heads or tails – single flips or unlocked multi-flip streaks.',
    diceTitle: 'Dice Roll',
    diceDesc: 'Classic d6, plus unlockable d4 and d20. Multi-select supported.',
    cardTitle: 'Card Draw',
    cardDesc: '52-card deck: from Red/Black all the way to an exact 1:52 card.',
    moveLabel: (n) => `Move #${n}`,
    otherGame: 'Switch Game',
    readyPrompt: 'Pick your prediction for the next move.',
    hitLabel: 'Hit',
    missLabel: 'Missed – Run Over',
    tipLabel: 'Pick',
    resultLabel: 'Result',
    quickRestart: 'Quick Restart',
    endScreen: 'Leaderboard',
    runEndedNoHit: 'Run Over · No Hits',
    runEndedScore: (p) => `Run Over · ${p}`,
    runEndedFirstMiss: 'Missed on the very first move – not recorded on the leaderboard.',
    runEndedUnder50: (n, p) =>
      `${n} hit${n === 1 ? '' : 's'} (${p}), but leaderboard entries require under 50%.`,
    runEndedSummary: (n, odds, rank) =>
      `${n} correct prediction${n === 1 ? '' : 's'} in a row (${odds}).${rank !== null ? ` Ranked #${rank} on the leaderboard.` : ''}`,
    runEndedNotTop: (cap, cutoff) => `Outside Top ${cap} (current cutoff: ${cutoff}).`,
    newRun: 'New Run',
    leaderboardTitle: 'Leaderboard',
    rulesTitle: 'Rules',
    optionsTitle: 'Options',
    reducedMotionTitle: 'Reduce Motion',
    reducedMotionDesc: 'Disables flip/roll animations and ember particles.',
    languageTitle: 'Language',
    languageDesc: 'Switch between German and English.',
    on: 'On',
    off: 'Off',
    close: 'Close',
    cumProb: 'Cumulative Probability',
    oddsLabel: 'Odds',
    previousPage: 'Previous',
    nextPage: 'Next',
    pageOf: (p, t) => `Page ${p} / ${t}`,
    entriesCount: (n) => `${n} entries`,
    colPlayer: 'Player',
    colChance: 'Chance',
    colOdds: 'Odds',
    colMoves: 'Moves',
    emptyLeaderboard: 'No completed runs yet.',
    loadingLeaderboard: 'Loading leaderboard…',
    retry: 'Retry',
    unlockedToast: 'Achievement unlocked',
    throwCoin: 'Flip Coin',
    rollDice: 'Roll Dice',
    drawCard: 'Draw Card',
  },
}
