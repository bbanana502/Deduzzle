import type { Metadata } from "next";
import { GameApp } from "@/components/GameApp";

export const metadata: Metadata = { title: "플레이 · Deduzzle" };

export default function PlayPage() {
  return (
    <div className="flex min-h-screen flex-1 flex-col bg-background">
      <GameApp />
    </div>
  );
}
