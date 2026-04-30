"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";

type Snapshot = {
  type: "snapshot";
  at: number;
  status: string;
  totalVotes: number;
  counts: Record<string, number>;
  blank: number;
  null: number;
  eligibleCount: number;
};

interface CandidateLite {
  id: string;
  number: number;
  ballotName: string;
  party: string | null;
  photoUrl: string;
}

interface Props {
  electionId: string;
  numberLen: number;
  allowBlank: boolean;
  initialStatus: string;
  candidates: CandidateLite[];
}

function useAnimatedNumber(target: number) {
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = performance.now();
    const fromV = from.current;
    const diff = target - fromV;
    if (diff === 0) {
      setValue(target);
      return;
    }
    const duration = 600;
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(fromV + diff * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
      else from.current = target;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return value;
}

export function LiveResults({ electionId, numberLen, allowBlank, initialStatus, candidates }: Props) {
  const router = useRouter();
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [connected, setConnected] = useState(false);
  const [flashVote, setFlashVote] = useState(false);
  const prevVotes = useRef<number | null>(null);
  const prevStatus = useRef(initialStatus);

  useEffect(() => {
    const es = new EventSource(`/api/eleicoes/${electionId}/stream`);
    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);
    es.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data) as Snapshot;
        setSnap((prev) => {
          if (prev && data.totalVotes > prev.totalVotes) {
            setFlashVote(true);
            setTimeout(() => setFlashVote(false), 900);
          }
          return data;
        });
        if (prevStatus.current !== data.status) {
          prevStatus.current = data.status;
          router.refresh();
        }
      } catch {}
    };
    return () => es.close();
  }, [electionId, router]);

  const total = snap?.totalVotes ?? 0;
  const animatedTotal = useAnimatedNumber(total);
  const blank = snap?.blank ?? 0;
  const nullVotes = snap?.null ?? 0;
  const eligible = snap?.eligibleCount ?? 0;
  const turnout = eligible > 0 ? Math.min(100, (total / eligible) * 100) : 0;

  const rows = useMemo(() => {
    const max = Math.max(1, ...candidates.map((c) => snap?.counts[c.id] ?? 0));
    return candidates
      .map((c) => ({ ...c, count: snap?.counts[c.id] ?? 0 }))
      .sort((a, b) => b.count - a.count)
      .map((c) => ({ ...c, pct: total === 0 ? 0 : (c.count / total) * 100, width: max === 0 ? 0 : (c.count / max) * 100 }));
  }, [candidates, snap, total]);

  useEffect(() => {
    prevVotes.current = total;
  }, [total]);

  const statusCls =
    snap?.status === "OPEN"
      ? "bg-urna-green/15 text-urna-green border-urna-green/30"
      : snap?.status === "CLOSED"
      ? "bg-urna-red/10 text-red-300 border-urna-red/25"
      : "bg-gray-500/15 text-gray-300 border-gray-500/20";

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-xs uppercase tracking-widest text-urna-accent/70 font-semibold">
            Resultado ao vivo
          </h2>
          <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wider border ${statusCls}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${connected ? "bg-urna-green animate-pulse" : "bg-gray-500"}`} />
            {connected ? "streaming" : "conectando"}
          </span>
        </div>
        {snap && (
          <div className="text-[11px] text-gray-500">
            última atualização{" "}
            <span className="tabular-nums text-gray-300">{new Date(snap.at).toLocaleTimeString("pt-BR")}</span>
          </div>
        )}
      </div>

      <div className="relative glass rounded-2xl p-6 overflow-hidden">
        <AnimatePresence>
          {flashVote && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.5, 0] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.9 }}
              className="absolute inset-0 pointer-events-none bg-urna-green/10"
            />
          )}
        </AnimatePresence>

        <div className="grid sm:grid-cols-4 gap-4 relative">
          <LiveStat label="Total" value={animatedTotal} gradient="from-urna-accent to-urna-accent-2" />
          <LiveStat label="Brancos" value={blank} gradient="from-urna-yellow to-amber-500" muted={!allowBlank} />
          <LiveStat label="Nulos" value={nullVotes} gradient="from-urna-red to-rose-500" />
          <LiveStat label="Elegíveis" value={eligible} gradient="from-gray-500 to-gray-700" />
        </div>

        <div className="mt-5">
          <div className="flex justify-between text-[10px] uppercase tracking-widest text-gray-500 mb-1.5">
            <span>comparecimento</span>
            <span className="tabular-nums text-gray-300">{turnout.toFixed(1)}%</span>
          </div>
          <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${turnout}%` }}
              transition={{ duration: 0.9, ease: "easeOut" }}
              className="h-full bg-gradient-to-r from-urna-accent to-urna-accent-2"
            />
          </div>
        </div>
      </div>

      {candidates.length > 0 && (
        <div className="glass rounded-2xl overflow-hidden divide-y divide-white/5">
          <AnimatePresence initial={false}>
            {rows.map((r, i) => (
              <motion.div
                key={r.id}
                layout
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="p-4 relative"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xs text-gray-500 tabular-nums w-6">#{i + 1}</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={r.photoUrl} alt={r.ballotName} className="w-10 h-10 rounded-lg object-cover border border-white/10 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono font-bold gradient-text">
                        {String(r.number).padStart(numberLen, "0")}
                      </span>
                      <span className="font-medium truncate">{r.ballotName}</span>
                    </div>
                    {r.party && <div className="text-xs text-gray-500 truncate">{r.party}</div>}
                  </div>
                  <div className="text-right flex items-baseline gap-2 flex-shrink-0">
                    <LiveCount target={r.count} />
                    <span className="text-xs text-gray-500 tabular-nums w-12 text-right">{r.pct.toFixed(1)}%</span>
                  </div>
                </div>
                <div className="mt-2 h-1.5 bg-white/5 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: "0%" }}
                    animate={{ width: `${r.width}%` }}
                    transition={{ duration: 0.7, ease: "easeOut" }}
                    className="h-full bg-gradient-to-r from-urna-accent to-urna-accent-2 relative"
                  >
                    <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.25),transparent)] bg-[length:200%_100%] animate-shimmer" />
                  </motion.div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}

function LiveStat({
  label,
  value,
  gradient,
  muted,
}: {
  label: string;
  value: number;
  gradient: string;
  muted?: boolean;
}) {
  const v = useAnimatedNumber(value);
  return (
    <div className={`relative ${muted ? "opacity-50" : ""}`}>
      <div className="text-[10px] uppercase tracking-widest text-gray-500 mb-1">{label}</div>
      <div className="flex items-baseline gap-2">
        <div className={`text-3xl font-bold tabular-nums bg-gradient-to-r ${gradient} bg-clip-text text-transparent`}>
          {v}
        </div>
      </div>
    </div>
  );
}

function LiveCount({ target }: { target: number }) {
  const v = useAnimatedNumber(target);
  return <span className="font-mono font-bold text-lg tabular-nums">{v}</span>;
}
