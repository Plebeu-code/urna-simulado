import { prisma } from "@/lib/prisma";
import { FadeIn } from "@/components/ui/Motion";

function roleLabel(r: string) {
  return r === "ADMIN" ? "Admin" : r === "CANDIDATE" ? "Candidato" : "Eleitor";
}

function roleCls(r: string) {
  return r === "ADMIN"
    ? "bg-urna-accent-2/20 text-purple-300 border-urna-accent-2/30"
    : r === "CANDIDATE"
    ? "bg-urna-accent/20 text-urna-accent border-urna-accent/30"
    : "bg-urna-green/15 text-urna-green border-urna-green/25";
}

export default async function EleitoresPage() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      cidade: true,
      uf: true,
      cep: true,
      emailVerified: true,
      createdAt: true,
    },
  });

  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return (
    <div className="space-y-10">
      <FadeIn>
        <h1 className="text-3xl font-bold tracking-tight">Eleitores e usuários</h1>
        <p className="text-sm text-gray-400 mt-1">
          Validação automática: após confirmar o código por e-mail, o eleitor está apto a votar.
        </p>
      </FadeIn>

      <FadeIn delay={0.08}>
        <div className="glass rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-white/[0.03] text-gray-400 text-[10px] uppercase tracking-widest">
                <tr>
                  <th className="text-left px-5 py-3 font-semibold">Nome</th>
                  <th className="text-left px-5 py-3 font-semibold">E-mail</th>
                  <th className="text-left px-5 py-3 font-semibold">Perfil</th>
                  <th className="text-left px-5 py-3 font-semibold">Localidade</th>
                  <th className="text-left px-5 py-3 font-semibold">Verificado</th>
                  <th className="text-left px-5 py-3 font-semibold">Cadastro</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-white/[0.02] transition">
                    <td className="px-5 py-3 font-medium">{u.name}</td>
                    <td className="px-5 py-3 text-gray-300">{u.email}</td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-medium border ${roleCls(u.role)}`}>
                        {roleLabel(u.role)}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-gray-300">
                      {u.cidade}/{u.uf}
                      {u.cep && <div className="text-[10px] text-gray-600 font-mono">CEP {u.cep}</div>}
                    </td>
                    <td className="px-5 py-3">
                      {u.emailVerified ? (
                        <span className="inline-flex items-center gap-1 text-urna-green text-xs">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
                          sim
                        </span>
                      ) : (
                        <span className="text-urna-yellow text-xs">pendente</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-gray-500 text-xs">{new Date(u.createdAt).toLocaleString("pt-BR")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </FadeIn>

      <FadeIn delay={0.16}>
        <section>
          <h2 className="text-xs uppercase tracking-widest text-urna-accent/70 font-semibold mb-3">Auditoria · últimas 20 ações</h2>
          <div className="glass rounded-2xl divide-y divide-white/5 text-sm">
            {logs.length === 0 && (
              <div className="p-5 text-gray-500 text-center text-sm">Nenhum evento registrado.</div>
            )}
            {logs.map((l) => (
              <div key={l.id} className="px-5 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-[10px] uppercase tracking-wider bg-urna-accent/10 text-urna-accent px-2 py-0.5 rounded">{l.action}</span>
                  <span className="text-gray-300 text-xs">{l.entity}</span>
                  {l.entityId && <span className="text-gray-500 text-[10px] font-mono truncate">{l.entityId}</span>}
                </div>
                <span className="text-[11px] text-gray-500 flex-shrink-0">{new Date(l.createdAt).toLocaleString("pt-BR")}</span>
              </div>
            ))}
          </div>
        </section>
      </FadeIn>
    </div>
  );
}
