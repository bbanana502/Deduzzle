import "server-only";

/**
 * 관리자에게 메일 보내기 (Resend). 설정이 없으면 조용히 건너뛴다 — 메일이 실패해도 문의 접수는 그대로 성공.
 *   RESEND_API_KEY        Resend API 키
 *   ADMIN_NOTIFY_EMAIL    받을 메일 (없으면 ADMIN_EMAIL)
 *   ADMIN_NOTIFY_FROM     보내는 사람 (없으면 Resend 기본 주소 — 이때는 Resend 가입 메일로만 보낼 수 있음)
 */
export async function notifyAdmin(mail: { subject: string; html: string; text: string; replyTo?: string | null }) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.ADMIN_NOTIFY_EMAIL || process.env.ADMIN_EMAIL;
  if (!key || !to) return;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.ADMIN_NOTIFY_FROM || "Deduzzle 알림 <onboarding@resend.dev>",
        to: [to],
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
        ...(mail.replyTo ? { reply_to: mail.replyTo } : {}),
      }),
    });
    if (!res.ok) console.error("[notify] 메일 전송 실패", res.status, await res.text().catch(() => ""));
  } catch (e) {
    console.error("[notify] 메일 전송 오류", e);
  }
}

/**
 * 문의한 사람에게 답변 메일 보내기.
 * Resend 기본 주소(onboarding@resend.dev)로는 가입한 메일에만 보낼 수 있으므로,
 * 인증한 도메인 주소(ADMIN_NOTIFY_FROM, 예: "Deduzzle <noreply@내도메인>")가 있을 때만 보낸다. 없으면 조용히 건너뛴다.
 */
export async function notifyUser(to: string, mail: { subject: string; html: string; text: string }) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.ADMIN_NOTIFY_FROM;
  if (!key || !from || from.includes("resend.dev")) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], ...mail }),
    });
    if (!res.ok) console.error("[notify] 답변 메일 실패", res.status, await res.text().catch(() => ""));
    return res.ok;
  } catch (e) {
    console.error("[notify] 답변 메일 오류", e);
    return false;
  }
}
