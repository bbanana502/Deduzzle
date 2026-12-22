import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = {
  title: "개인정보처리방침 · Deduzzle",
  description: "Deduzzle이 어떤 정보를 왜 수집하고 어떻게 보관하는지 안내합니다.",
};

const CONTACT = "https://github.com/bbanana502/Deduzzle/issues";
const UPDATED = "2026년 12월 14일";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-lg font-bold text-ink-900 dark:text-ink-50">{title}</h2>
      <div className="flex flex-col gap-2 text-[15px] leading-relaxed text-ink-600 dark:text-ink-300">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-10 sm:py-14">
      <Link href="/" className="inline-flex items-center gap-3 text-2xl font-bold tracking-tight text-ink-900 dark:text-white">
        <Logo size={36} className="rounded-xl" />
        Deduzzle
      </Link>

      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-ink-900 dark:text-ink-50">개인정보처리방침</h1>
        <p className="text-sm text-ink-500">시행일: {UPDATED}</p>
        <p className="text-[15px] leading-relaxed text-ink-600 dark:text-ink-300">
          Deduzzle(이하 “서비스”)은 힌트로 숨겨진 숫자를 추리하는 무료 웹 퍼즐 게임입니다.
          <br />
          서비스는 게임 진행과 랭킹 표시에 꼭 필요한 정보만 수집하며, 광고나 판매 목적으로 개인정보를 쓰지 않습니다.
        </p>
      </header>

      <Section title="1. 수집하는 정보">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <b>게스트(로그인하지 않고)로 플레이할 때</b>: 무작위로 만든 익명 사용자 ID, 직접 입력한 닉네임(선택), 게임 기록(자릿수, 점수,
            시도 횟수, 사용한 힌트 수, 완료 시각).
          </li>
          <li>
            <b>Google로 로그인할 때</b>: 위 정보에 더해 Google이 제공하는 이메일 주소, 이름, 프로필 사진 URL.
            <br />
            비밀번호는 서비스가 받거나 저장하지 않습니다.
          </li>
          <li>
            <b>진행 중인 게임</b>: 새로고침하거나 다른 기기에서 이어 풀 수 있도록 입력한 숫자, 메모, 푼 시간을 서버에 자동으로 저장합니다.
            정답을 맞히거나 이어하기에서 삭제하면 지웁니다.
          </li>
          <li>
            <b>문의를 올릴 때</b>: 문의 내용과 분류, 닉네임, 답장받을 이메일 주소(직접 적은 경우에만).
            <br />
            공개글은 내용·분류·닉네임·답변이 문의 게시판에서 누구나 볼 수 있게 표시되고, 비밀글은 작성자와 관리자만 볼 수 있습니다. 이메일은 어느 경우에도 공개되지 않습니다.
          </li>
          <li>
            <b>내 브라우저에만 저장되는 정보</b>: 로그인 상태 유지용 쿠키와 마지막으로 고른 게임 설정.
          </li>
        </ul>
      </Section>

      <Section title="2. 이용 목적">
        <ul className="list-disc space-y-1 pl-5">
          <li>로그인 유지와 같은 계정으로 기록 이어가기</li>
          <li>게임 진행, 점수 계산, 부정한 반복 요청 제한</li>
          <li>문의 확인과 답변, 공개 문의 게시판 운영</li>
          <li>랭킹 표시: 랭킹에는 닉네임, 자릿수, 점수만 공개되며 이메일과 사진은 공개되지 않습니다.</li>
        </ul>
      </Section>

      <Section title="3. 보관과 처리 위탁">
        <p>정보는 서비스 운영에 필요한 아래 업체의 인프라에 저장·처리됩니다.</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Supabase: 계정 인증과 게임 기록 데이터베이스</li>
          <li>Vercel: 웹사이트 호스팅</li>
          <li>Google: Google 로그인(사용자가 선택한 경우)</li>
        </ul>
        <p>정보는 계정 삭제를 요청하거나 서비스가 종료될 때까지 보관하며, 요청 시 지체 없이 삭제합니다.</p>
      </Section>

      <Section title="4. 제3자 제공">
        <p>법령에 따른 요청이 있는 경우를 제외하고, 개인정보를 제3자에게 판매하거나 제공하지 않습니다.</p>
      </Section>

      <Section title="5. 이용자의 권리">
        <p>
          언제든지 내 정보의 열람, 수정, 삭제를 요청할 수 있습니다.
          <br />
          로그아웃은 시작 화면 오른쪽 위에서 할 수 있고, Google 계정 연결 해제는 Google 계정 설정의 “타사 앱 및 서비스”에서도 할 수 있습니다.
        </p>
      </Section>

      <Section title="6. 문의">
        <p>
          개인정보 관련 문의와 삭제 요청은{" "}
          <Link href="/contact/new" className="font-semibold text-sage-700 underline dark:text-sage-300">
            문의하기
          </Link>{" "}
          또는{" "}
          <a href={CONTACT} className="font-semibold text-sage-700 underline dark:text-sage-300" target="_blank" rel="noreferrer">
            GitHub 이슈
          </a>
          로 남겨 주세요.
        </p>
      </Section>

      <Section title="7. 변경">
        <p>이 방침이 바뀌면 이 페이지에 시행일과 함께 알립니다.</p>
      </Section>

      <Link href="/" className="self-start rounded-2xl bg-sage-600 px-6 py-3 font-semibold text-white hover:bg-sage-500">
        게임으로 돌아가기
      </Link>
    </main>
  );
}
