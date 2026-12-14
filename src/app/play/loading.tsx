import { SetupSkeleton } from "@/components/feedback/skeletons";

export default function Loading() {
  return (
    <div className="flex min-h-screen flex-col bg-background px-4 pt-24">
      <SetupSkeleton />
    </div>
  );
}
