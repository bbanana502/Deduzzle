import { Splash } from "@/components/Splash";
import { WelcomeScreen } from "@/components/WelcomeScreen";

/** 처음 화면: 서비스 소개 + 시작하기 (게임은 /play) */
export default function Home() {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-background px-4">
      <Splash />
      <WelcomeScreen />
    </div>
  );
}
