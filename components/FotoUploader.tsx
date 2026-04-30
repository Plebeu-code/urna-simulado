"use client";

import { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

type Props = {
  value: string | null;
  onChange: (url: string | null) => void;
  label?: string;
  required?: boolean;
};

export function FotoUploader({ value, onChange, label = "Foto do candidato", required }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  async function upload(file: File) {
    setError(null);
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload/candidato", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Falha no upload");
        return;
      }
      onChange(data.url);
    } catch {
      setError("Erro de rede");
    } finally {
      setUploading(false);
    }
  }

  function onFiles(files: FileList | null) {
    const f = files?.[0];
    if (!f) return;
    upload(f);
  }

  return (
    <div>
      <label className="block text-sm text-gray-300 mb-1.5 font-medium">
        {label} {required && <span className="text-urna-red">*</span>}
      </label>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          onFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={`relative cursor-pointer rounded-2xl border-2 border-dashed transition-all overflow-hidden ${
          dragOver
            ? "border-urna-accent bg-urna-accent/10"
            : value
              ? "border-white/10 bg-white/5"
              : "border-white/15 bg-white/5 hover:border-urna-accent/60 hover:bg-white/[0.07]"
        }`}
        style={{ minHeight: 180 }}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(e) => onFiles(e.target.files)}
        />
        <AnimatePresence mode="wait">
          {value ? (
            <motion.div
              key="preview"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-4 p-4"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={value}
                alt="Foto do candidato"
                className="w-28 h-28 rounded-xl object-cover border border-white/10 shadow-lg"
              />
              <div className="flex-1">
                <p className="text-sm text-gray-200 font-medium">Foto carregada</p>
                <p className="text-xs text-gray-500 mt-1 break-all">{value}</p>
                <div className="flex gap-2 mt-3">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      inputRef.current?.click();
                    }}
                    className="text-xs px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition"
                  >
                    Trocar
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onChange(null);
                    }}
                    className="text-xs px-3 py-1.5 rounded-lg bg-urna-red/20 hover:bg-urna-red/30 text-urna-red transition"
                  >
                    Remover
                  </button>
                </div>
              </div>
            </motion.div>
          ) : uploading ? (
            <motion.div
              key="uploading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center p-8"
            >
              <div className="w-10 h-10 rounded-full border-2 border-urna-accent border-t-transparent animate-spin" />
              <p className="text-sm text-gray-400 mt-3">Enviando imagem...</p>
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center p-8 text-center"
            >
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-urna-accent/30 to-urna-accent/10 flex items-center justify-center mb-3">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-urna-accent">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
              </div>
              <p className="text-sm text-gray-200 font-medium">
                Arraste uma foto ou clique para selecionar
              </p>
              <p className="text-xs text-gray-500 mt-1">JPG, PNG ou WEBP até 3MB</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {error && (
        <motion.p
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xs text-urna-red mt-2"
        >
          {error}
        </motion.p>
      )}
    </div>
  );
}
