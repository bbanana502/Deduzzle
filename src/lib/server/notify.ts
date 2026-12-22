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
 * 문의한 사람에게 답변 메일 보내기. 둘 중 설정된 방법으로 보낸다:
 * 1) Gmail (GMAIL_USER + GMAIL_APP_PASSWORD): 내 Gmail 계정으로 누구에게나. 도메인이 없어도 된다
 * 2) Resend + 인증한 도메인 주소 (ADMIN_NOTIFY_FROM)
 * 둘 다 없으면 조용히 건너뛴다 (사이트 안 알림 배지는 항상 동작).
 */
export async function notifyUser(to: string, mail: { subject: string; html: string; text: string }) {
  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = process.env.GMAIL_APP_PASSWORD;
  if (gmailUser && gmailPass) {
    try {
      const { createTransport } = await import("nodemailer");
      const transport = createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: gmailUser, pass: gmailPass.replace(/\s+/g, "") } });
      await transport.sendMail({ from: `"Deduzzle" <${gmailUser}>`, to, replyTo: process.env.ADMIN_NOTIFY_EMAIL || gmailUser, ...mail });
      return true;
    } catch (e) {
      console.error("[notify] Gmail 답변 메일 실패", e instanceof Error ? e.message : e);
      return false;
    }
  }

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
