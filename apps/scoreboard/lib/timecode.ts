export const TIMECODE_FPS = 60;

// Parses a Premiere Pro timecode (HH:MM:SS:FF, ";" also accepted for drop-frame) into milliseconds.
export function parseTimecode(timecode: string, fps: number = TIMECODE_FPS): number | null {
  const match = /^(\d+):(\d{2}):(\d{2})[:;](\d{2})$/.exec(timecode.trim());
  if (!match) return null;

  const [, hours, minutes, seconds, frames] = match.map(Number);
  return ((hours * 60 + minutes) * 60 + seconds) * 1000 + (frames / fps) * 1000;
}

// "4v4" -> 4. Both sides share rows, so the larger side decides the row count (max 6).
export function parseBattleFormat(format: string): number | null {
  const match = /^(\d+)\s*v\s*(\d+)$/i.exec(format.trim());
  if (!match) return null;

  const rows = Math.max(Number(match[1]), Number(match[2]));
  return rows >= 1 && rows <= 6 ? rows : null;
}
