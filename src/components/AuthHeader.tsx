import Link from "next/link";
import { signOut } from "@/app/auth/actions";

export default function AuthHeader({ email }: { email: string | null }) {
  return (
    <div className="flex items-center justify-end gap-3 px-4 py-3 text-sm">
      {email ? (
        <>
          <span className="hidden text-muted sm:inline">{email}</span>
          <form action={signOut}>
            <button className="rounded-lg border border-border bg-surface px-3 py-1.5 font-semibold hover:bg-surface-2">
              Sign out
            </button>
          </form>
        </>
      ) : (
        <Link
          href="/login"
          className="rounded-lg bg-pl-magenta px-3 py-1.5 font-semibold text-white hover:opacity-90"
        >
          Sign in
        </Link>
      )}
    </div>
  );
}
