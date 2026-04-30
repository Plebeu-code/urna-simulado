"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";

export interface HeaderProps {
  title: string;
  userEmail?: string | null;
  links?: { href: string; label: string }[];
  badge?: string;
}

export function Header({ title, userEmail, links = [], badge }: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST", headers: { "x-requested-with": "fetch" } });
    router.push("/");
    router.refresh();
  }

  return (
    <motion.header
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="sticky top-0 z-40 glass-strong border-b border-white/5"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-3.5">
        <div className="flex items-center gap-7">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="relative inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-urna-accent to-urna-accent-2 shadow-glow">
              <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                <rect x="4" y="7" width="16" height="13" rx="2" />
                <path d="M8 7V5a4 4 0 0 1 8 0v2" />
                <path d="M10 14l2 2 4-4" />
              </svg>
            </span>
            <div className="flex flex-col leading-tight">
              <span className="font-semibold text-[15px] tracking-tight text-white group-hover:gradient-text transition">
                {title}
              </span>
              {badge && (
                <span className="text-[10px] uppercase tracking-[0.14em] text-urna-accent/80 font-medium">
                  {badge}
                </span>
              )}
            </div>
          </Link>
          <nav className="hidden md:flex items-center gap-1 text-sm">
            {links.map((l) => {
              const active = pathname === l.href || pathname?.startsWith(l.href + "/");
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`relative px-3 py-1.5 rounded-lg transition ${
                    active ? "text-white" : "text-gray-400 hover:text-white"
                  }`}
                >
                  {l.label}
                  {active && (
                    <motion.span
                      layoutId="nav-underline"
                      className="absolute inset-0 rounded-lg bg-white/10 -z-10"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          {userEmail && (
            <span className="hidden sm:flex items-center gap-2 text-xs text-gray-400 px-3 py-1.5 rounded-full bg-white/5 border border-white/5">
              <span className="w-1.5 h-1.5 rounded-full bg-urna-green shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
              {userEmail}
            </span>
          )}
          <button onClick={logout} className="btn-ghost text-xs">
            Sair
          </button>
        </div>
      </div>
    </motion.header>
  );
}
