import AuthHeader from "@/components/AuthHeader";
import ModeNav from "@/components/ModeNav";
import PredictGame from "@/components/PredictGame";
import Leaderboards from "@/components/Leaderboards";
import { getSessionProfile } from "@/lib/supabase/profile";
import { getLeaderboardData } from "@/lib/predict/server";

export default async function PredictPage() {
  const { email } = await getSessionProfile();
  const leaderboard = await getLeaderboardData();

  return (
    <>
      <AuthHeader email={email} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-8">
        <ModeNav />
        <PredictGame isSignedIn={!!email} />
        <Leaderboards data={leaderboard} />
        <footer className="mt-12 border-t border-border pt-4 text-xs text-muted">
          Picks are saved on this device, and to your account when signed in.
          Unofficial.
        </footer>
      </main>
    </>
  );
}
