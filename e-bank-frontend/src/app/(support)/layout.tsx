import Image from "next/image";
import Link from "next/link";

const liens = [
  { href: "/tickets?vue=tous", label: "Tous les tickets" },
  { href: "/tickets?vue=mes", label: "Mes tickets" },
  { href: "/tickets?vue=sans", label: "Non assignés" },
  { href: "/tickets?vue=retard", label: "Suivis en retard" },
  { href: "/kyc", label: "Dossiers KYC" },
  { href: "/modeles-reponse", label: "Modèles de réponse" },
];

// Support portal — AGENT_SUPPORT + ADMIN (see src/proxy.ts)
export default function MiseEnPageSupport({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-background">
      <aside className="hidden w-64 shrink-0 border-r border-divider bg-surface-container-lowest md:block">
        <div className="flex items-center gap-3 bg-navy px-space-lg py-space-md">
          <Image
            src="/logo-ora-bank-clair.png"
            alt="Orabank"
            width={525}
            height={317}
            priority
            className="h-9 w-auto"
          />
          <span className="font-label-md text-label-md font-semibold uppercase tracking-wider text-ora-gold">
            Support
          </span>
        </div>
        <nav aria-label="Navigation support bureau" className="flex flex-col gap-1 p-space-md">
          {liens.map((lien) => <Link key={lien.href} href={lien.href} className="rounded-lg px-space-md py-2 font-body-md text-body-md hover:bg-surface-tint">{lien.label}</Link>)}
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center gap-3 border-b border-divider bg-surface-container-lowest px-space-lg">
          <Image
            src="/logo-ora-bank.png"
            alt="Orabank"
            width={525}
            height={317}
            priority
            className="h-8 w-auto md:hidden"
          />
          <span className="font-label-md text-label-md text-neutral-core">Espace agent support</span>

        </header>
        <nav className="flex gap-4 overflow-x-auto whitespace-nowrap border-b border-divider bg-surface-container-lowest px-space-md py-3 text-sm md:hidden" aria-label="Navigation support mobile">
          {liens.map((lien) => <Link key={lien.href} href={lien.href} className="shrink-0">{lien.label}</Link>)}
        </nav>
        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}

export { MiseEnPageSupport as SupportLayout };
