import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { Header } from "@/components/Header";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") redirect("/login");

  return (
    <>
      <Header
        title="Urna Simulado"
        badge="Admin"
        userEmail={session.email}
        links={[
          { href: "/admin", label: "Dashboard" },
          { href: "/admin/eleicoes", label: "Eleições" },
          { href: "/admin/candidatos", label: "Candidatos" },
          { href: "/admin/eleitores", label: "Eleitores" },
        ]}
      />
      <div className="max-w-7xl mx-auto px-6 py-10">{children}</div>
    </>
  );
}
