"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const MODES = [
  { href: "/", label: "Classic" },
  { href: "/build", label: "AI Builder" },
  { href: "/predict", label: "Predict" },
  { href: "/challenge", label: "Challenge" },
];

export default function ModeNav() {
  const path = usePathname();
  return (
    <nav className="mb-6 flex gap-1 rounded-xl border border-border bg-surface p-1">
      {MODES.map((m) => {
        const active = m.href === "/" ? path === "/" : path.startsWith(m.href);
        return (
          <Link
            key={m.href}
            href={m.href}
            className={`flex-1 rounded-lg px-3 py-2 text-center text-sm font-semibold transition ${
              active
                ? "bg-pl-magenta text-white"
                : "text-muted hover:text-foreground"
            }`}
          >
            {m.label}
          </Link>
        );
      })}
    </nav>
  );
}
