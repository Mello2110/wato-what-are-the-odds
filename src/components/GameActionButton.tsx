interface GameActionButtonProps {
  playLabel: string
  restartLabel: string
  isRestart: boolean
  disabled: boolean
  onPlay: () => void
  onRestart?: () => void
}

/**
 * Primary game action button that seamlessly switches to Quick Restart when a run ends.
 * Uses CSS grid overlap so button dimensions never shift between labels.
 */
export function GameActionButton({
  playLabel,
  restartLabel,
  isRestart,
  disabled,
  onPlay,
  onRestart,
}: GameActionButtonProps) {
  const showRestart = isRestart && Boolean(onRestart)

  return (
    <button
      type="button"
      className="btn btn-primary"
      onClick={showRestart ? onRestart : onPlay}
      disabled={showRestart ? false : disabled}
    >
      <span className="btn-swap-label">
        <span aria-hidden={showRestart}>{playLabel}</span>
        <span aria-hidden={!showRestart}>{restartLabel}</span>
      </span>
    </button>
  )
}
