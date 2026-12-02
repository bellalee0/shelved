// 사용자가 조절한 노트 창 크기를 이 기기의 localStorage에 기억한다. 창을 닫았다 열거나 다른 사건에 들어가도 같은 크기로 연다.
// 화면 설정값일 뿐이라 사용자·세션별로 나누지 않는다. 저장소가 막혀 있어도 창은 기본 크기로 동작해야 하므로 try/catch로 감싼다.

export type NoteWindowSize = {
  width: number;
  height: number;
};

export const NOTE_WINDOW_SIZE_KEY = 'shelved:note-window-size';

function isNoteWindowSize(value: unknown): value is NoteWindowSize {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const size = value as Record<string, unknown>;
  return (
    typeof size.width === 'number' &&
    typeof size.height === 'number' &&
    size.width > 0 &&
    size.height > 0
  );
}

/** 저장된 크기. 없거나 읽을 수 없으면 null(기본 크기) */
export function readNoteWindowSize(): NoteWindowSize | null {
  try {
    const raw = localStorage.getItem(NOTE_WINDOW_SIZE_KEY);
    if (raw === null) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    return isNoteWindowSize(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function writeNoteWindowSize(size: NoteWindowSize) {
  try {
    localStorage.setItem(NOTE_WINDOW_SIZE_KEY, JSON.stringify(size));
  } catch {
    // 저장하지 못해도 이번 창 크기는 그대로 유지된다
  }
}
