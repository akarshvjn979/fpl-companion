import AuthHeader from "@/components/AuthHeader";
import HomeClient from "@/components/HomeClient";
import ModeNav from "@/components/ModeNav";
import { getSessionProfile } from "@/lib/supabase/profile";

export default async function Home() {
  const { email, fplManagerId } = await getSessionProfile();

  return (
    <>
      <AuthHeader email={email} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-8">
        <ModeNav />
        <HomeClient isSignedIn={!!email} savedFplId={fplManagerId} />
      </main>
    </>
  );
}
