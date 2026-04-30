import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { Header } from "@/components/Header";

export default async function VoterLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <>
      <Header
        title="Urna Simulado"
        badge="Eleitor"
        userEmail={session.email}
        links={[{ href: "/eleicoes", label: "Eleições" }]}
      />
      <div className="max-w-5xl mx-auto px-6 py-10">{children}</div>
    </>
  );
}
