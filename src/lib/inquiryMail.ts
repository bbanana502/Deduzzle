import { INQUIRY_CATEGORY_LABEL, type InquiryCategory } from "./inquiry";

/** 새 문의 알림 메일 내용 (제목은 받은편지함에서 눈에 띄게) */
export function inquiryMail(input: {
  category: InquiryCategory;
  nickname: string | null;
  message: string;
  /** 제목이 있으면 제목 앞부분을, 없으면 본문 앞부분을 메일 제목에 */
  title?: string;
  isPrivate: boolean;
  replyTo: string | null;
  adminUrl: string;
  /** 함께 보낸 게임 기록 링크 */
  gameUrl?: string | null;
  photoCount?: number;
}) {
  const label = INQUIRY_CATEGORY_LABEL[input.category] ?? "기타";
  // 받은편지함에서 눈에 띄게: 대괄호 머리말 (오류 신고는 [긴급])
  const urgent = input.category === "bug" ? "[긴급]" : "[NEW]";
  const source = (input.title?.trim() || input.message).replace(/\s+/g, " ").trim();
  const preview = source.slice(0, 30);
  const subject = `${urgent} [Deduzzle 새 문의] ${label}${input.isPrivate ? " · 비밀글" : ""} — ${preview}${source.length > 30 ? "…" : ""}`;
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
  const html = `
<div style="font-family:system-ui,sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e3ddcd;border-radius:16px;background:#fffcf3">
  <p style="margin:0 0 4px;color:#a3543e;font-weight:700;font-size:13px">● 새 문의가 왔어요${input.category === "bug" ? " · 오류 신고" : ""}</p>
  <h2 style="margin:0 0 16px;color:#26251f">${input.title ? `${esc(input.title)} <span style="color:#7b7665;font-size:14px">· ${esc(label)}</span>` : esc(label)}${input.isPrivate ? " · 비밀글" : ""}</h2>
  <p style="margin:0 0 8px;color:#7b7665;font-size:13px">보낸 사람: ${esc(input.nickname ?? "(이름 없음)")}${input.replyTo ? ` · 답장 받을 메일 ${esc(input.replyTo)}` : ""}</p>
  <div style="white-space:pre-wrap;padding:16px;border-radius:12px;background:#fbf9f3;color:#26251f;line-height:1.6">${esc(input.message)}</div>
  ${input.gameUrl ? `<p style="margin:12px 0 0">게임 기록: <a href="${esc(input.gameUrl)}">${esc(input.gameUrl)}</a></p>` : ""}
  ${input.photoCount ? `<p style="margin:8px 0 0;color:#7b7665">사진 ${input.photoCount}장 (관리자 화면에서 볼 수 있어요)</p>` : ""}
  <p style="margin:20px 0 0"><a href="${esc(input.adminUrl)}" style="display:inline-block;padding:12px 20px;border-radius:999px;background:#57734d;color:#fff;font-weight:700;text-decoration:none">관리자 화면에서 답변하기 →</a></p>
</div>`;
  const text = `${subject}\n\n보낸 사람: ${input.nickname ?? "(이름 없음)"}${input.replyTo ? ` · 답장 메일 ${input.replyTo}` : ""}\n\n${input.message}${input.gameUrl ? `\n\n게임 기록: ${input.gameUrl}` : ""}${input.photoCount ? `\n사진 ${input.photoCount}장` : ""}\n\n답변하기: ${input.adminUrl}`;
  return { subject, html, text };
}

/** 문의한 사람에게 보내는 답변 알림 메일 */
export function replyMail(input: { title: string; reply: string; boardUrl: string }) {
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
  const subject = `[Deduzzle] 문의에 답변이 달렸어요 — ${input.title.slice(0, 30)}`;
  const html = `
<div style="font-family:system-ui,sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e3ddcd;border-radius:16px;background:#fffcf3">
  <p style="margin:0 0 4px;color:#465d3f;font-weight:700;font-size:13px">● 문의에 답변이 달렸어요</p>
  <h2 style="margin:0 0 16px;color:#26251f">${esc(input.title)}</h2>
  <div style="white-space:pre-wrap;padding:16px;border-radius:12px;border-left:4px solid #57734d;background:#f3f6f0;color:#26251f;line-height:1.6">${esc(input.reply)}</div>
  <p style="margin:20px 0 0"><a href="${esc(input.boardUrl)}" style="display:inline-block;padding:12px 20px;border-radius:999px;background:#57734d;color:#fff;font-weight:700;text-decoration:none">내 문의에서 보기 →</a></p>
</div>`;
  return { subject, html, text: `${subject}\n\n${input.reply}\n\n내 문의에서 보기: ${input.boardUrl}` };
}

/** 댓글 알림 메일: 관리자 댓글 → 작성자에게 / 작성자 댓글 → 관리자에게 */
export function commentMail(input: { title: string; body: string; link: string; fromAdmin: boolean }) {
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
  const subject = input.fromAdmin
    ? `[Deduzzle] 문의에 새 댓글이 달렸어요 — ${input.title.slice(0, 30)}`
    : `[NEW] [Deduzzle 문의 댓글] ${input.title.slice(0, 30)}`;
  const head = input.fromAdmin ? "● 관리자가 댓글을 달았어요" : "● 문의 작성자가 댓글을 달았어요";
  const html = `
<div style="font-family:system-ui,sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e3ddcd;border-radius:16px;background:#fffcf3">
  <p style="margin:0 0 4px;color:#465d3f;font-weight:700;font-size:13px">${head}</p>
  <h2 style="margin:0 0 16px;color:#26251f">${esc(input.title)}</h2>
  <div style="white-space:pre-wrap;padding:16px;border-radius:12px;border-left:4px solid #57734d;background:#f3f6f0;color:#26251f;line-height:1.6">${esc(input.body)}</div>
  <p style="margin:20px 0 0"><a href="${esc(input.link)}" style="display:inline-block;padding:12px 20px;border-radius:999px;background:#57734d;color:#fff;font-weight:700;text-decoration:none">대화 보기 →</a></p>
</div>`;
  return { subject, html, text: `${subject}\n\n${input.body}\n\n대화 보기: ${input.link}` };
}
