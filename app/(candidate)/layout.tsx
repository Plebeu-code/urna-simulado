import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { Header } from "@/components/Header";

export default async function CandidateLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "CANDIDATE" && session.role !== "ADMIN") redirect("/eleicoes");

  return (
    <>
      <Header
        title="Urna Simulado"
        badge="Candidato"
        userEmail={session.email}
        links={[{ href: "/candidato", label: "Minhas candidaturas" }]}
      />
      <div className="max-w-5xl mx-auto px-6 py-10">{children}</div>
    </>
  );
}
