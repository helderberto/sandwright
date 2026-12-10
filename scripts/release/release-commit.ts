const RELEASE_SUBJECT = /^chore\(release\): v(\d+\.\d+\.\d+)(?: \(#\d+\))?$/;

export function releaseVersionOf(subject: string): string | null {
  return RELEASE_SUBJECT.exec(subject)?.[1] ?? null;
}
