"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Display } from "@/components/urna/Display";
import { Teclado } from "@/components/urna/Teclado";
import { TelaFim } from "@/components/urna/TelaFim";
import type { Candidate } from "@/components/urna/types";

interface Props {
  electionId: string;
  title: string;
  cargo: string;
  numberLen: number;
  allowBlank: boolean;
  candidates: Candidate[];
}

type Mode = "typing" | "blank" | "null";

let audioCtx: AudioContext | null = null;
function beep(freq = 880, duration = 40) {
  if (typeof window === "undefined") return;
  try {
    audioCtx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = "square";
    o.frequency.value = freq;
    g.gain.value = 0.05;
    o.connect(g).connect(audioCtx.destination);
    o.start();
    setTimeout(() => o.stop(), duration);
  } catch {}
}

export function UrnaClient({ electionId, title, cargo, numberLen, allowBlank, candidates }: Props) {
  const router = useRouter();
  const [digits, setDigits] = useState("");
  const [mode, setMode] = useState<Mode>("typing");
  const [submitting, setSubmitting] = useState(false);
  const [showFim, setShowFim] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const candidateByNumber = useMemo(() => {
    const m = new Map<string, Candidate>();
    for (const c of candidates) {
      m.set(String(c.number).padStart(numberLen, "0"), c);
    }
    return m;
  }, [candidates, numberLen]);

  const selectedCandidate = useMemo(() => {
    if (digits.length !== numberLen) return null;
    return candidateByNumber.get(digits.padStart(numberLen, "0")) ?? null;
  }, [digits, numberLen, candidateByNumber]);

  useEffect(() => {
    if (digits.length === numberLen) {
      setMode(selectedCandidate ? "typing" : "null");
    } else {
      setMode("typing");
    }
  }, [digits, numberLen, selectedCandidate]);

  const reset = useCallback(() => {
    setDigits("");
    setMode("typing");
    setError(null);
  }, []);

  const pressDigit = useCallback(
    (d: string) => {
      setError(null);
      if (mode === "blank") return;
      setDigits((cur) => (cur.length >= numberLen ? cur : cur + d));
      beep(1200, 30);
    },
    [mode, numberLen],
  );

  const submit = useCallback(async () => {
    setError(null);
    setSubmitting(true);
    try {
      const body =
        mode === "blank"
          ? { branco: true }
          : { digitos: digits.padStart(numberLen, "0") };
      const res = await fetch(`/api/eleicoes/${electionId}/votar`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-requested-with": "fetch" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Falha ao registrar voto");
        return;
      }
      beep(660, 120);
      setTimeout(() => beep(880, 200), 140);
      setShowFim(true);
      setTimeout(() => {
        router.push(`/eleicoes/${electionId}/comprovante?v=${data.voteId}`);
        router.refresh();
      }, 1800);
    } finally {
      setSubmitting(false);
    }
  }, [mode, digits, numberLen, electionId, router]);

  const handleKey = useCallback(
    (k: string) => {
      if (submitting || showFim) return;
      if (k === "CORRIGE") {
        reset();
        beep(400, 80);
        return;
      }
      if (k === "BRANCO") {
        if (!allowBlank) return;
        setDigits("");
        setMode("blank");
        beep(700, 50);
        return;
      }
      if (k === "CONFIRMA") {
        if (mode === "blank") {
          submit();
          return;
        }
        if (digits.length !== numberLen) {
          setError(`Digite ${numberLen} dígito(s) ou pressione BRANCO`);
          return;
        }
        submit();
        return;
      }
      if (/^\d$/.test(k)) pressDigit(k);
    },
    [submitting, showFim, reset, allowBlank, mode, digits.length, numberLen, submit, pressDigit],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Backspace") {
        setDigits((cur) => cur.slice(0, -1));
        beep(400, 30);
        return;
      }
      if (e.key === "Enter") return handleKey("CONFIRMA");
      if (e.key === "Escape") return handleKey("CORRIGE");
      if (/^\d$/.test(e.key)) handleKey(e.key);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleKey]);

  return (
    <>
      <div className="max-w-5xl mx-auto">
        <div className="mb-6 flex items-start justify-between flex-wrap gap-3">
          <div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-urna-accent/70 font-mono mb-1">
              Você está votando em
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">{title}</h1>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-gray-500 font-mono">
            <kbd className="px-1.5 py-0.5 bg-white/5 border border-white/10 rounded">0–9</kbd>
            <kbd className="px-1.5 py-0.5 bg-white/5 border border-white/10 rounded">Enter</kbd>
            <kbd className="px-1.5 py-0.5 bg-white/5 border border-white/10 rounded">Esc</kbd>
          </div>
        </div>

        {error && (
          <div className="bg-urna-red/10 border border-urna-red/30 text-red-200 text-sm rounded-xl px-3.5 py-2.5 mb-4">
            {error}
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-4">
          <Display
            cargo={cargo}
            numberLen={numberLen}
            digits={digits}
            candidate={selectedCandidate}
            mode={mode}
            allowBlank={allowBlank}
          />
          <Teclado onKey={handleKey} disabled={submitting} allowBlank={allowBlank} />
        </div>
      </div>
      {showFim && <TelaFim />}
    </>
  );
}
