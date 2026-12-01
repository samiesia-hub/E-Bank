"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, FileWarning, MessageCircle } from "lucide-react";
import { Carte } from "@/components/interface/Carte";
import { BanniereErreur } from "@/components/interface/BanniereErreur";
import { useReclamation } from "@/features/client/hooks";
import { formaterDate } from "@/lib/formatage";

const couleursStatut: Record<string, string> = {
  OUVERTE: "bg-[#fff1ed] text-[#d85d3f]",
  EN_COURS: "bg-[#e8f4ff] text-[#1565c0]",
  RESOLUE: "bg-[#e8f8f0] text-[#238b5c]",
  FERMEE: "bg-surface-container text-on-surface-variant",
};

export default function PageDetailReclamation() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);

  const { data: reclamation, isLoading, isError, error, refetch } =
    useReclamation(id);

  if (isLoading) {
    return (
      <main className="mx-auto max-w-[900px] px-margin py-space-xl">
        Chargement de la réclamation…
      </main>
    );
  }

  if (isError || !reclamation) {
    return (
      <main className="mx-auto max-w-[900px] px-margin py-space-xl">
        <BanniereErreur erreur={error} reessayer={refetch} />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[900px] px-margin py-space-xl">
      <Link
        href="/reclamations"
        className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft size={17} />
        Retour aux réclamations
      </Link>

      <div className="mt-space-lg flex flex-wrap items-start justify-between gap-space-md">
        <div>
          <p className="font-label-sm uppercase tracking-wider text-on-surface-variant">
            Réclamation #{reclamation.id}
          </p>

          <h1 className="mt-space-sm font-headline-md text-navy">
            {reclamation.objet}
          </h1>

          <p className="mt-space-sm text-sm text-neutral-core">
            Créée le {formaterDate(reclamation.dateCreation)}
          </p>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            couleursStatut[reclamation.statut] ??
            "bg-surface-container text-on-surface-variant"
          }`}
        >
          {reclamation.statut.replace(/_/g, " ").toLowerCase()}
        </span>
      </div>

      <Carte className="mt-space-xl">
        <h2 className="font-headline-sm font-semibold text-navy">
          Votre message
        </h2>

        <p className="mt-space-md whitespace-pre-wrap text-on-surface">
          {reclamation.message}
        </p>
      </Carte>

      <section className="mt-space-xl">
        <div className="flex items-center gap-2">
          <MessageCircle size={21} className="text-primary" />

          <h2 className="font-headline-sm font-semibold text-navy">
            Réponse du support
          </h2>
        </div>

        {reclamation.reponses.length === 0 ? (
          <Carte className="mt-space-md flex items-center gap-3">
            <FileWarning size={22} className="text-[#9c6b06]" />

            <p className="font-body-md text-neutral-core">
              En attente de réponse.
            </p>
          </Carte>
        ) : (
          <div className="mt-space-md space-y-space-md">
            {reclamation.reponses.map((reponse) => (
              <Carte key={reponse.id}>
                <p className="whitespace-pre-wrap text-on-surface">
                  {reponse.contenu}
                </p>

                <p className="mt-space-md text-sm text-neutral-core">
                  Réponse envoyée le {formaterDate(reponse.date)}
                </p>
              </Carte>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}