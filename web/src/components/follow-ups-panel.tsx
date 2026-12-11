import { useFollowUps } from '@/hooks/use-follow-ups';
import type { ActOnRun } from '@/lib/run-actions';

import { FollowUps } from './follow-ups';

interface FollowUpsPanelProps {
  readonly onAct: ActOnRun | null;
}

// The open follow-ups, read from the server, with the move that reports one failed.
export const FollowUpsPanel = ({ onAct }: FollowUpsPanelProps) => {
  const { followUps, onFail } = useFollowUps(onAct);
  return <FollowUps followUps={followUps} onFail={onFail} />;
};
