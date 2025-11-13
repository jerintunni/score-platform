import { ScorePlatformDemo } from "@/components/ScorePlatformDemo";

/**
 * Home page component
 * Main entry point for the Score Platform application
 */
export default function Home() {
  return (
    <main className="">
      <div className="flex flex-col gap-8 items-center sm:items-start w-full px-3 md:px-0">
        <ScorePlatformDemo />
      </div>
    </main>
  );
}

