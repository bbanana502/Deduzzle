import { GameApp } from "@/components/GameApp";
import { Splash } from "@/components/Splash";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-background">
      <Splash />
      <GameApp />
    </div>
  );
}
