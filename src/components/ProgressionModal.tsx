import { useState } from 'react'
import type { Lang } from '../game/i18n'
import {
  ACHIEVEMENTS,
  BADGE_OPTIONS,
  CARD_BACK_OPTIONS,
  CATEGORY_LABELS_EN,
  CHARM_OPTIONS,
  COIN_SKIN_OPTIONS,
  DICE_SKIN_OPTIONS,
  isStudioUnlocked,
  THEME_OPTIONS,
  type AchievementCategory,
} from '../game/progression'
import type { PlayerCosmetics, PlayerProfile } from '../game/types'
import { Modal } from './Modal'

interface ProgressionModalProps {
  open: boolean
  profile: PlayerProfile
  lang?: Lang
  onClose: () => void
  onUpdateCosmetics: (next: PlayerCosmetics) => void
}

const CATEGORIES: AchievementCategory[] = [
  'Wahrscheinlichkeit',
  'Kunststücke',
  'Run-Stil',
  'Ausdauer',
]

const STUDIO_SWATCHES = [
  '#dfa5b1',
  '#82c4b6',
  '#9ec5e6',
  '#e4c697',
  '#c5a4de',
  '#e5989b',
  '#a8d5ba',
  '#d4b2d8',
]

function hslToHex(h: number, s: number, l: number): string {
  const sNorm = s / 100
  const lNorm = l / 100
  const a = sNorm * Math.min(lNorm, 1 - lNorm)
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    const color = lNorm - a * Math.max(Math.min(k - 3, 9 - k, 1), -1)
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`
}

export function ProgressionModal({
  open,
  profile,
  lang = 'en',
  onClose,
  onUpdateCosmetics,
}: ProgressionModalProps) {
  const [tab, setTab] = useState<'achievements' | 'cosmetics' | 'studio'>('achievements')
  const [hue, setHue] = useState<number>(348)
  const unlockedSet = new Set(profile.unlockedIds)
  const studioUnlocked = isStudioUnlocked(profile.unlockedIds)
  const cosmetics = profile.cosmetics
  const isEn = lang === 'en'

  const isUnlocked = (unlockBy?: string) => !unlockBy || unlockedSet.has(unlockBy)

  const unlockHint = (unlockBy?: string) => {
    if (!unlockBy) return ''
    const def = ACHIEVEMENTS.find((a) => a.id === unlockBy)
    if (!def) return ''
    return isEn ? `Requires: ${def.titleEn}` : `Benötigt: ${def.title}`
  }

  const optLabel = (opt: { label: string; labelEn?: string }) =>
    isEn ? (opt.labelEn ?? opt.label) : opt.label

  return (
    <Modal
      open={open}
      title={isEn ? 'Achievements & Studio' : 'Erfolge & Anpassung'}
      closeLabel={isEn ? 'Close' : 'Schließen'}
      onClose={onClose}
    >
      <div
        className="segmented"
        role="tablist"
        aria-label={isEn ? 'Progression and Customization' : 'Fortschritt und Anpassung'}
        style={{ marginBottom: 18, width: '100%', justifyContent: 'space-between' }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'achievements'}
          className={`segmented-btn ${tab === 'achievements' ? 'active' : ''}`}
          style={{ flex: 1 }}
          onClick={() => setTab('achievements')}
        >
          {isEn ? 'Achievements' : 'Erfolge'} ({profile.unlockedIds.length}/{ACHIEVEMENTS.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'cosmetics'}
          className={`segmented-btn ${tab === 'cosmetics' ? 'active' : ''}`}
          style={{ flex: 1 }}
          onClick={() => setTab('cosmetics')}
        >
          {isEn ? 'Skins & Themes' : 'Skins & Themes'}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'studio'}
          className={`segmented-btn ${tab === 'studio' ? 'active' : ''}`}
          style={{ flex: 1 }}
          onClick={() => setTab('studio')}
        >
          {isEn ? 'UI Studio' : 'UI-Studio'}{' '}
          {studioUnlocked ? '' : isEn ? '(Locked)' : '(Gesperrt)'}
        </button>
      </div>

      {tab === 'achievements' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="stack-row" style={{ justifyContent: 'space-between', fontSize: 13 }}>
            <span className="subtitle">
              {isEn ? 'Runs:' : 'Runs:'}{' '}
              <strong style={{ color: 'var(--text)' }}>{profile.stats.runsPlayed}</strong>
            </span>
            <span className="subtitle">
              {isEn ? 'Total hits:' : 'Treffer gesamt:'}{' '}
              <strong style={{ color: 'var(--text)' }}>{profile.stats.totalHits}</strong>
            </span>
          </div>

          {CATEGORIES.map((category) => {
            const items = ACHIEVEMENTS.filter((a) => a.category === category)
            return (
              <div key={category}>
                <div className="field-label">
                  {isEn ? CATEGORY_LABELS_EN[category] : category}
                </div>
                <div className="sequence-list" style={{ marginTop: 6 }}>
                  {items.map((item) => {
                    const done = unlockedSet.has(item.id)
                    const reward = isEn ? item.rewardLabelEn : item.rewardLabel
                    return (
                      <div
                        key={item.id}
                        className={`sequence-item ${done ? 'achievement-done' : ''}`}
                      >
                        <div>
                          <div style={{ fontWeight: 600, color: done ? 'var(--text)' : 'var(--text-muted)' }}>
                            {isEn ? item.titleEn : item.title}
                          </div>
                          <div className="subtitle" style={{ fontSize: 12 }}>
                            {isEn ? item.descriptionEn : item.description}
                          </div>
                          {reward && (
                            <div
                              style={{
                                fontSize: 11,
                                color: done ? 'var(--mint)' : 'var(--text-dim)',
                                marginTop: 3,
                              }}
                            >
                              {isEn ? 'Reward:' : 'Belohnung:'} {reward}
                            </div>
                          )}
                        </div>
                        <span
                          className={`history-chip ${done ? 'hit' : ''}`}
                          style={{ whiteSpace: 'nowrap' }}
                        >
                          {done ? (isEn ? 'Unlocked' : 'Frei') : isEn ? 'Locked' : 'Offen'}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {tab === 'cosmetics' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <div className="field-label">{isEn ? 'Color Theme' : 'Farb-Theme'}</div>
            <div className="choice-grid">
              {THEME_OPTIONS.map((opt) => {
                const ok = isUnlocked(opt.unlockBy)
                const active = cosmetics.theme === opt.id && !cosmetics.customStudio.enabled
                const label = optLabel(opt)
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`choice-btn ${active ? 'selected' : ''} ${!ok ? 'choice-btn-locked' : ''}`}
                    disabled={!ok}
                    title={ok ? label : unlockHint(opt.unlockBy)}
                    aria-label={ok ? label : `${isEn ? 'Locked' : 'Gesperrt'} – ${unlockHint(opt.unlockBy)}`}
                    onClick={() =>
                      onUpdateCosmetics({
                        ...cosmetics,
                        theme: opt.id,
                        customStudio: { ...cosmetics.customStudio, enabled: false },
                      })
                    }
                  >
                    {ok ? label : '?'}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <div className="field-label">{isEn ? 'Coin Skin' : 'Münz-Skin'}</div>
            <div className="choice-grid">
              {COIN_SKIN_OPTIONS.map((opt) => {
                const ok = isUnlocked(opt.unlockBy)
                const label = optLabel(opt)
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`choice-btn ${cosmetics.coinSkin === opt.id ? 'selected' : ''} ${!ok ? 'choice-btn-locked' : ''}`}
                    disabled={!ok}
                    title={ok ? label : unlockHint(opt.unlockBy)}
                    aria-label={ok ? label : `${isEn ? 'Locked' : 'Gesperrt'} – ${unlockHint(opt.unlockBy)}`}
                    onClick={() => onUpdateCosmetics({ ...cosmetics, coinSkin: opt.id })}
                  >
                    {ok ? label : '?'}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <div className="field-label">{isEn ? 'Dice Skin' : 'Würfel-Skin'}</div>
            <div className="choice-grid">
              {DICE_SKIN_OPTIONS.map((opt) => {
                const ok = isUnlocked(opt.unlockBy)
                const label = optLabel(opt)
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`choice-btn ${cosmetics.diceSkin === opt.id ? 'selected' : ''} ${!ok ? 'choice-btn-locked' : ''}`}
                    disabled={!ok}
                    title={ok ? label : unlockHint(opt.unlockBy)}
                    aria-label={ok ? label : `${isEn ? 'Locked' : 'Gesperrt'} – ${unlockHint(opt.unlockBy)}`}
                    onClick={() => onUpdateCosmetics({ ...cosmetics, diceSkin: opt.id })}
                  >
                    {ok ? label : '?'}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <div className="field-label">{isEn ? 'Card Back' : 'Kartenrücken'}</div>
            <div className="choice-grid">
              {CARD_BACK_OPTIONS.map((opt) => {
                const ok = isUnlocked(opt.unlockBy)
                const label = optLabel(opt)
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`choice-btn ${cosmetics.cardBack === opt.id ? 'selected' : ''} ${!ok ? 'choice-btn-locked' : ''}`}
                    disabled={!ok}
                    title={ok ? label : unlockHint(opt.unlockBy)}
                    aria-label={ok ? label : `${isEn ? 'Locked' : 'Gesperrt'} – ${unlockHint(opt.unlockBy)}`}
                    onClick={() => onUpdateCosmetics({ ...cosmetics, cardBack: opt.id })}
                  >
                    {ok ? label : '?'}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <div className="field-label">
              {isEn ? 'Lucky Charm (Reactive Cursor)' : 'Glücksbringer (Reaktiver Cursor)'}
            </div>
            <div className="choice-grid">
              {CHARM_OPTIONS.map((opt) => {
                const ok = isUnlocked(opt.unlockBy)
                const label = optLabel(opt)
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`choice-btn ${cosmetics.charm === opt.id ? 'selected' : ''} ${!ok ? 'choice-btn-locked' : ''}`}
                    disabled={!ok}
                    title={ok ? label : unlockHint(opt.unlockBy)}
                    aria-label={ok ? label : `${isEn ? 'Locked' : 'Gesperrt'} – ${unlockHint(opt.unlockBy)}`}
                    onClick={() => onUpdateCosmetics({ ...cosmetics, charm: opt.id })}
                  >
                    {ok ? label : '?'}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <div className="field-label">{isEn ? 'Leaderboard Title' : 'Bestenlisten-Titel'}</div>
            <div className="choice-grid">
              {BADGE_OPTIONS.map((opt) => {
                const ok = isUnlocked(opt.unlockBy)
                const label = optLabel(opt)
                return (
                  <button
                    key={opt.id || 'none'}
                    type="button"
                    className={`choice-btn ${cosmetics.badge === opt.id ? 'selected' : ''} ${!ok ? 'choice-btn-locked' : ''}`}
                    disabled={!ok}
                    title={ok ? label : unlockHint(opt.unlockBy)}
                    aria-label={ok ? label : `${isEn ? 'Locked' : 'Gesperrt'} – ${unlockHint(opt.unlockBy)}`}
                    onClick={() => onUpdateCosmetics({ ...cosmetics, badge: opt.id })}
                  >
                    {ok ? label : '?'}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {tab === 'studio' && (
        <div>
          {!studioUnlocked ? (
            <p className="subtitle">
              {isEn ? (
                <>
                  The custom <strong>UI Studio</strong> unlocks once you reach under{' '}
                  <strong>0.1%</strong> (One in a Thousand) or collect at least{' '}
                  <strong>10 achievements</strong>.
                </>
              ) : (
                <>
                  Das stufenlose <strong>UI-Studio</strong> wird freigeschaltet, sobald du unter{' '}
                  <strong>0,1 %</strong> (Promille-Club) kommst oder mindestens{' '}
                  <strong>10 Erfolge</strong> gesammelt hast.
                </>
              )}
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="setting-row">
                <div>
                  <div style={{ fontWeight: 600 }}>
                    {isEn ? 'Enable Custom UI Studio' : 'Eigenes UI-Studio aktivieren'}
                  </div>
                  <div className="subtitle">
                    {isEn
                      ? 'Overrides the default theme with your custom color and glass values.'
                      : 'Überschreibt das Standard-Theme mit deinen stufenlosen Werten.'}
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={cosmetics.customStudio.enabled}
                  className={`choice-btn ${cosmetics.customStudio.enabled ? 'selected' : ''}`}
                  onClick={() =>
                    onUpdateCosmetics({
                      ...cosmetics,
                      customStudio: {
                        ...cosmetics.customStudio,
                        enabled: !cosmetics.customStudio.enabled,
                      },
                    })
                  }
                >
                  {cosmetics.customStudio.enabled ? (isEn ? 'Active' : 'Aktiv') : isEn ? 'Off' : 'Aus'}
                </button>
              </div>

              <div className="studio-color-box">
                <div className="stack-row" style={{ justifyContent: 'space-between' }}>
                  <span style={{ fontWeight: 600 }}>{isEn ? 'Accent Color' : 'Akzentfarbe'}</span>
                  <span className="mono" style={{ fontSize: 13, color: cosmetics.customStudio.accentHex }}>
                    {cosmetics.customStudio.accentHex.toUpperCase()}
                  </span>
                </div>

                <div
                  className="studio-swatches"
                  role="group"
                  aria-label={isEn ? 'Color swatches' : 'Farbauswahl'}
                >
                  {STUDIO_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      className={`studio-swatch ${cosmetics.customStudio.accentHex.toLowerCase() === hex ? 'active' : ''}`}
                      style={{ background: hex }}
                      aria-label={isEn ? `Color ${hex}` : `Farbe ${hex}`}
                      onClick={() =>
                        onUpdateCosmetics({
                          ...cosmetics,
                          customStudio: {
                            ...cosmetics.customStudio,
                            enabled: true,
                            accentHex: hex,
                          },
                        })
                      }
                    />
                  ))}
                </div>

                <div>
                  <label
                    htmlFor="studio-hue-slider"
                    className="field-label"
                    style={{ fontSize: 11, marginBottom: 6 }}
                  >
                    {isEn ? 'Continuous Hue' : 'Stufenloser Farbton'}
                  </label>
                  <input
                    id="studio-hue-slider"
                    type="range"
                    className="studio-hue-range"
                    min={0}
                    max={360}
                    value={hue}
                    onChange={(e) => {
                      const nextHue = Number(e.target.value)
                      setHue(nextHue)
                      onUpdateCosmetics({
                        ...cosmetics,
                        customStudio: {
                          ...cosmetics.customStudio,
                          enabled: true,
                          accentHex: hslToHex(nextHue, 52, 74),
                        },
                      })
                    }}
                  />
                </div>
              </div>

              <div className="setting-row">
                <label htmlFor="studio-opacity-slider" style={{ fontWeight: 600 }}>
                  {isEn ? 'Glass Opacity' : 'Glas-Deckkraft'} (
                  {Math.round(cosmetics.customStudio.glassOpacity * 100)} %)
                </label>
                <input
                  id="studio-opacity-slider"
                  type="range"
                  className="studio-range"
                  style={{ maxWidth: 200 }}
                  min={0.25}
                  max={0.88}
                  step={0.02}
                  value={cosmetics.customStudio.glassOpacity}
                  onChange={(e) =>
                    onUpdateCosmetics({
                      ...cosmetics,
                      customStudio: {
                        ...cosmetics.customStudio,
                        enabled: true,
                        glassOpacity: Number(e.target.value),
                      },
                    })
                  }
                />
              </div>

              <div className="setting-row">
                <label htmlFor="studio-blur-slider" style={{ fontWeight: 600 }}>
                  {isEn ? 'Glass Blur' : 'Glas-Unschärfe'} ({cosmetics.customStudio.glassBlur} px)
                </label>
                <input
                  id="studio-blur-slider"
                  type="range"
                  className="studio-range"
                  style={{ maxWidth: 200 }}
                  min={4}
                  max={36}
                  step={1}
                  value={cosmetics.customStudio.glassBlur}
                  onChange={(e) =>
                    onUpdateCosmetics({
                      ...cosmetics,
                      customStudio: {
                        ...cosmetics.customStudio,
                        enabled: true,
                        glassBlur: Number(e.target.value),
                      },
                    })
                  }
                />
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}
