import { PauseIcon } from '@/layout/icons';
import { STRINGS } from '@/strings';

export function PauseButton() {
  return (
    <button type="button" className="pill mo-pause" data-pause aria-pressed="false">
      <PauseIcon />
      <span className="l-pause">{STRINGS.pause}</span>
      <span className="l-play">{STRINGS.resume}</span>
    </button>
  );
}
