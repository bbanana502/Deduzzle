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

/** 마지막으로 고른 게임 설정 (처음 화면의 "바로 시작"에 쓴다) */
const LAST_KEY = "deduzzle:last-setup";
export type LastSetup = { digitCount: number; difficulty: "easy" | "hard"; hintAmount: "few" | "normal" | "many" };

export function readLastSetup(): LastSetup | null {
  try {
    const v = JSON.parse(localStorage.getItem(LAST_KEY) ?? "null");
    return v && Number.isInteger(v.digitCount) && (v.difficulty === "easy" || v.difficulty === "hard") && ["few", "normal", "many"].includes(v.hintAmount) ? v : null;
  } catch {
    return null;
  }
}

export function writeLastSetup(s: LastSetup) {
  try {
    localStorage.setItem(LAST_KEY, JSON.stringify(s));
  } catch {
    // 못 쓰면 다음에 설정 화면을 거칠 뿐
  }
}
