import Link from "next/link";
import { Carte } from "@/components/interface/Carte";
import { ClipboardList, FileWarning, HandCoins, Send } from "lucide-react";
const operations = [
  {
    href: "/virements/nouveau",
    titre: "Faire un virement",
    description: "Envoyez de l'argent vers un bénéficiaire.",
    icon: Send,
  },
  {
    href: "/operations/demande-credit",
    titre: "Demande de crédit",
    description: "Envoyez une demande au service support.",
    icon: HandCoins,
  },
  {
    href: "/reclamations",
    titre: "Créer une réclamation",
    description: "Signalez un problème ou suivez une réclamation.",
    icon: FileWarning,
  },
  {
  href: "/operations/demandes-credit",
  titre: "Mes demandes de crédit",
  description: "Consultez le statut et l’historique de vos demandes.",
  icon: ClipboardList,
},
];

export default function PageOperations() {
  return (
    <main className="mx-auto max-w-[1000px] px-margin py-space-xl">
      <p className="font-label-sm uppercase tracking-wider text-on-surface-variant">
        Orabank — Opérations
      </p>

      <h1 className="mt-space-sm font-headline-md text-navy">
        Choisir une opération
      </h1>

      <p className="mt-space-sm font-body-md text-neutral-core">
        Sélectionnez l’opération que vous souhaitez effectuer.
      </p>

      <div className="mt-space-xl grid gap-gutter md:grid-cols-3">
        {operations.map(({ href, titre, description, icon: Icon }) => (
          <Link key={href} href={href} className="group">
            <Carte className="h-full transition group-hover:-translate-y-1 group-hover:shadow-md">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-primary-fixed/30 text-primary">
                <Icon size={24} aria-hidden="true" />
              </span>

              <h2 className="mt-space-lg font-headline-sm font-semibold text-navy">
                {titre}
              </h2>

              <p className="mt-space-sm font-body-sm text-neutral-core">
                {description}
              </p>
            </Carte>
          </Link>
        ))}
      </div>
    </main>
  );
}