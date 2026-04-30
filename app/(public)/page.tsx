"use client";

import Link from "next/link";
import { motion } from "framer-motion";

// ─── Dados das features ────────────────────────────────────────────────────────

const features = [
  {
    title: "Resultado imutável on-chain",
    desc: "Cada voto é gravado na blockchain Ethereum. Ninguém — nem o administrador — pode alterar ou apagar após o registro.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    ),
    gradient: "from-urna-accent to-urna-accent-2",
    badge: "Blockchain",
  },
  {
    title: "Auditoria pública via Etherscan",
    desc: "O endereço do contrato inteligente é público. Qualquer pessoa pode verificar os resultados diretamente na blockchain, sem depender deste site.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.35-4.35" />
        <path d="M11 8v3l2 2" />
      </svg>
    ),
    gradient: "from-urna-green to-urna-accent",
    badge: "Ethereum",
  },
  {
    title: "Smart contract sem intermediário",
    desc: "O contrato ERC-compatível roda na EVM. Regras de votação são código — não promessa. Voto duplo é matematicamente impossível.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
      </svg>
    ),
    gradient: "from-purple-500 to-urna-accent",
    badge: "Solidity",
  },
  {
    title: "Eleições geolocalizadas",
    desc: "Restrinja eleições por UF ou cidade — apenas eleitores elegíveis participam. Validação automática por CEP.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
        <circle cx="12" cy="10" r="3" />
      </svg>
    ),
    gradient: "from-urna-accent-2 to-urna-accent",
    badge: null,
  },
  {
    title: "Sigilo criptográfico do voto",
    desc: "Hash SHA-256 anonimiza o eleitor antes de ir para a blockchain. Impossível vincular identidade à escolha.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="11" width="18" height="11" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    ),
    gradient: "from-urna-yellow to-urna-red",
    badge: null,
  },
  {
    title: "UI fiel à urna eletrônica",
    desc: "Teclado numérico, teclas CORRIGE / BRANCO / CONFIRMA e tela FIM com bip — igual à experiência real do TSE.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M7 9h.01M11 9h.01M15 9h.01M7 13h.01M11 13h.01M7 17h.01M11 17h.01" />
      </svg>
    ),
    gradient: "from-urna-green to-urna-accent-2",
    badge: null,
  },
];

// ─── Etapas "Como funciona" ────────────────────────────────────────────────────

const steps = [
  {
    num: "01",
    title: "Eleitor vota na urna",
    desc: "Login com MetaMask — assina uma mensagem para provar posse da carteira. Interface idêntica à urna do TSE.",
    color: "from-urna-accent to-urna-accent-2",
  },
  {
    num: "02",
    title: "Voto gravado na blockchain",
    desc: "O servidor assina uma transação Ethereum e registra o voto no smart contract. Imutável a partir daí.",
    color: "from-purple-500 to-urna-accent",
  },
  {
    num: "03",
    title: "Resultado verificável por qualquer pessoa",
    desc: "Acesse /verificar ou consulte diretamente no Etherscan com o endereço do contrato. Sem precisar confiar neste site.",
    color: "from-urna-green to-urna-accent",
  },
];

// ─── Stack técnica ─────────────────────────────────────────────────────────────

const stack = [
  { label: "Solidity", sub: "Smart contract EVM" },
  { label: "Ethereum", sub: "Rede de registro" },
  { label: "Hardhat", sub: "Dev & testes" },
  { label: "Ethers.js", sub: "Integração web3" },
  { label: "Next.js", sub: "Frontend + API" },
  { label: "Prisma", sub: "Banco local" },
];

// ─── Página ───────────────────────────────────────────────────────────────────

export default function HomePage() {
  return (
    <main className="min-h-screen relative">

      {/* ── Navbar ── */}
      <div className="max-w-6xl mx-auto px-6 py-8 flex items-center justify-between">
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
          className="flex items-center gap-2.5"
        >
          <span className="relative inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-urna-accent to-urna-accent-2 shadow-glow">
            <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
              <rect x="4" y="7" width="16" height="13" rx="2" />
              <path d="M8 7V5a4 4 0 0 1 8 0v2" />
              <path d="M10 14l2 2 4-4" />
            </svg>
          </span>
          <span className="font-semibold tracking-tight text-white">Urna Simulado</span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="flex items-center gap-2"
        >
          <Link href="/login" className="btn-ghost text-sm">Entrar</Link>
          <Link href="/cadastro" className="btn-primary text-sm">Criar perfil</Link>
        </motion.div>
      </div>

      {/* ── Hero ── */}
      <section className="max-w-6xl mx-auto px-6 pt-12 pb-24 text-center">

        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium tracking-wider uppercase glass mb-8"
        >
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-urna-green opacity-75" />
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-urna-green" />
          </span>
          <span className="text-urna-green">Blockchain Ethereum · Smart Contract · Código aberto</span>
        </motion.div>

        {/* Título */}
        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.08 }}
          className="text-5xl md:text-7xl font-bold tracking-tight leading-[1.05] mb-6"
        >
          Urna eletrônica.<br />
          <span className="gradient-text">Resultado imutável.</span>
        </motion.h1>

        {/* Subtítulo */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="text-lg md:text-xl text-gray-400 max-w-2xl mx-auto mb-4"
        >
          Réplica da urna eletrônica brasileira com cada voto registrado em um
          smart contract na blockchain Ethereum — auditável por qualquer pessoa,
          a qualquer hora, sem depender deste servidor.
        </motion.p>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.28 }}
          className="text-sm text-gray-500 mb-10"
        >
          Login com MetaMask — sem senha, sem e-mail. O resultado fica público on-chain para quem quiser auditar.
        </motion.p>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="flex flex-col sm:flex-row gap-3 justify-center items-center"
        >
          <Link href="/cadastro" className="btn-primary text-base px-7 py-3">
            Cadastrar como eleitor
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 5l7 7-7 7" />
            </svg>
          </Link>
          <Link href="/login" className="btn-ghost text-base px-6 py-3 flex items-center gap-2">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
              <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
            </svg>
            Verificar resultado on-chain
          </Link>
        </motion.div>

        {/* Mock da urna + confirmação blockchain */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.4 }}
          className="relative mt-16 mx-auto max-w-3xl"
        >
          <div className="relative glass rounded-3xl p-6 md:p-8 shadow-glow">
            {/* Tela da urna */}
            <div className="urna-screen rounded-2xl p-6 md:p-10 font-mono">
              <div className="flex items-center justify-between text-xs text-urna-accent/80 mb-4 tracking-widest">
                <span>SEU VOTO · 2026</span>
                <span className="flex items-center gap-1.5">
                  <motion.span
                    animate={{ opacity: [0.4, 1, 0.4] }}
                    transition={{ repeat: Infinity, duration: 1.4 }}
                    className="w-1.5 h-1.5 rounded-full bg-urna-green"
                  />
                  AO VIVO
                </span>
              </div>
              <p className="text-gray-400 text-[10px] tracking-widest uppercase mb-1">Cargo</p>
              <p className="text-2xl md:text-3xl font-bold mb-6 text-white">PRESIDENTE</p>
              <div className="flex items-center gap-4 md:gap-8">
                <div>
                  <p className="text-gray-400 text-[10px] tracking-widest uppercase mb-2">Número</p>
                  <div className="flex gap-2">
                    {["1", "0"].map((d, i) => (
                      <motion.span
                        key={i}
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 0.9 + i * 0.25, type: "spring", stiffness: 220 }}
                        className="w-12 h-16 md:w-14 md:h-20 bg-white/5 border border-white/10 rounded-xl flex items-center justify-center text-3xl md:text-4xl font-bold"
                      >
                        {d}
                      </motion.span>
                    ))}
                  </div>
                </div>
                <div className="flex-1 pt-6">
                  <p className="text-gray-400 text-[10px] tracking-widest uppercase">Nome</p>
                  <p className="font-bold text-lg">JOÃO DA SILVA</p>
                  <p className="text-gray-400 text-xs mt-1">Chapa Azul</p>
                </div>
              </div>
            </div>

            {/* Badge de confirmação blockchain */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.6, duration: 0.5 }}
              className="mt-4 flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-urna-green/5 border border-urna-green/20"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-urna-green/10 flex items-center justify-center flex-shrink-0">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 text-urna-green">
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                </div>
                <div>
                  <p className="text-xs font-medium text-urna-green">Voto gravado na blockchain</p>
                  <p className="text-[10px] text-gray-500 font-mono mt-0.5">Tx: 0xf5c3...fa19 · Bloco #4</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-gray-500 uppercase tracking-widest">Rede</p>
                <p className="text-xs font-mono text-gray-300">Ethereum</p>
              </div>
            </motion.div>
          </div>
          <div className="absolute -z-10 inset-0 bg-urna-accent/20 blur-3xl rounded-full" />
        </motion.div>
      </section>

      {/* ── Como funciona ── */}
      <section className="max-w-6xl mx-auto px-6 pb-24">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-14"
        >
          <p className="text-xs uppercase tracking-widest text-urna-accent mb-3">Fluxo completo</p>
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
            Como o voto chega à <span className="gradient-text">blockchain.</span>
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-5 relative">
          {/* Linha conectora (desktop) */}
          <div className="hidden md:block absolute top-9 left-[calc(16.67%+1rem)] right-[calc(16.67%+1rem)] h-px bg-gradient-to-r from-urna-accent/30 via-purple-500/30 to-urna-green/30" />

          {steps.map((s, i) => (
            <motion.div
              key={s.num}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.4, delay: i * 0.12 }}
              className="glass rounded-2xl p-6 flex flex-col gap-4 relative"
            >
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center font-bold text-sm text-white shadow-lg`}>
                {s.num}
              </div>
              <div>
                <h3 className="font-semibold text-base mb-1.5">{s.title}</h3>
                <p className="text-sm text-gray-400 leading-relaxed">{s.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Detalhe técnico */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-6 glass rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center gap-4"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-urna-accent to-urna-accent-2 flex items-center justify-center flex-shrink-0">
            <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
              <circle cx="12" cy="12" r="3" />
              <path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83" />
            </svg>
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium mb-0.5">Por que o eleitor não precisa de MetaMask?</p>
            <p className="text-xs text-gray-400 leading-relaxed">
              O servidor mantém uma carteira Ethereum e assina as transações automaticamente ao receber cada voto.
              Isso reduz fricção para o eleitor sem abrir mão da imutabilidade — os resultados ficam gravados on-chain
              da mesma forma. Para auditar, basta o endereço público do contrato.
            </p>
          </div>
          <div className="text-xs text-gray-500 font-mono bg-white/5 px-3 py-2 rounded-lg whitespace-nowrap">
            server-side signing
          </div>
        </motion.div>
      </section>

      {/* ── Features ── */}
      <section className="max-w-6xl mx-auto px-6 pb-24">
        <motion.h2
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-3xl md:text-4xl font-bold text-center mb-12 tracking-tight"
        >
          Construído para <span className="gradient-text">ensinar na prática.</span>
        </motion.h2>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.4, delay: i * 0.07 }}
              className="stat-card group relative"
              onMouseMove={(e) => {
                const el = e.currentTarget;
                const rect = el.getBoundingClientRect();
                el.style.setProperty("--x", `${e.clientX - rect.left}px`);
                el.style.setProperty("--y", `${e.clientY - rect.top}px`);
              }}
            >
              {f.badge && (
                <span className="absolute top-4 right-4 text-[10px] font-mono px-2 py-0.5 rounded-full bg-urna-accent/10 text-urna-accent border border-urna-accent/20">
                  {f.badge}
                </span>
              )}
              <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${f.gradient} flex items-center justify-center mb-4 shadow-lg [&>svg]:w-5 [&>svg]:h-5 [&>svg]:text-white`}>
                {f.icon}
              </div>
              <h3 className="font-semibold text-base mb-1.5">{f.title}</h3>
              <p className="text-sm text-gray-400 leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Stack técnica ── */}
      <section className="max-w-6xl mx-auto px-6 pb-24">
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="glass rounded-3xl p-8 md:p-10"
        >
          <div className="text-center mb-8">
            <p className="text-xs uppercase tracking-widest text-gray-500 mb-2">Stack técnica</p>
            <h2 className="text-2xl font-bold tracking-tight">O que foi usado para construir isso.</h2>
          </div>
          <div className="grid grid-cols-3 md:grid-cols-6 gap-4">
            {stack.map((s, i) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: i * 0.06 }}
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-white/3 border border-white/5 text-center"
              >
                <span className="font-semibold text-sm text-white">{s.label}</span>
                <span className="text-[10px] text-gray-500">{s.sub}</span>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-white/5 max-w-6xl mx-auto px-6 py-6 text-xs text-gray-500 flex flex-col md:flex-row items-center justify-between gap-2">
        <span>Urna Simulado · projeto educacional open source</span>
        <div className="flex items-center gap-4 font-mono">
          <span>admin@urna.local · admin123</span>
          <span className="text-white/10">|</span>
          <span className="text-urna-accent/60">Ethereum · Solidity · Next.js</span>
        </div>
      </footer>

    </main>
  );
}
