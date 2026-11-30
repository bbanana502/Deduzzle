/** 첫 화면에서 "익명으로 플레이"를 고른 적이 있는지 (이 브라우저에만 저장) */
const KEY = "deduzzle:entry";

export type EntryChoice = "anon" | null;

export function readEntryChoice(): EntryChoice {
  try {
    return localStorage.getItem(KEY) === "anon" ? "anon" : null;
  } catch {
    return null;
  }
}

export function writeEntryChoice(choice: EntryChoice) {
  try {
    if (choice) localStorage.setItem(KEY, choice);
    else localStorage.removeItem(KEY);
  } catch {
    // 저장소를 못 쓰면 다음 방문 때 첫 화면이 다시 보일 뿐
  }
}
