"use client";

import Link from "next/link";
import { ClipboardList, Plus } from "lucide-react";
import { Carte } from "@/components/interface/Carte";
import { BanniereErreur } from "@/components/interface/BanniereErreur";
import { useDemandesCredit } from "@/features/client/hooks";
import { formaterDate } from "@/lib/formatage";

const couleursStatut: Record<string, string> = {
  EN_ATTENTE: "bg-[#fff8dc] text-[#9c6b06]",
  EN_ETUDE: "bg-[#e8f4ff] text-[#1565c0]",
  ACCEPTEE: "bg-[#e8f8f0] text-[#238b5c]",
  REFUSEE: "bg-[#fff1ed] text-[#d85d3f]",
};

export default function PageMesDemandesCredit() {
  const { data: demandes, isLoading, isError, error, refetch } =
    useDemandesCredit();

  return (
    <main className="mx-auto max-w-[1000px] px-margin py-space-xl">
      <div className="flex flex-wrap items-end justify-between gap-space-md">
        <div>
          <p className="font-label-sm uppercase tracking-wider text-on-surface-variant">
            Orabank — Opérations
          </p>

          <h1 className="mt-space-sm font-headline-md text-navy">
            Mes demandes de crédit
          </h1>

          <p className="mt-space-sm font-body-md text-neutral-core">
            Consultez le suivi de vos demandes envoyées au support.
          </p>
        </div>

        <Link
          href="/operations/demande-credit"
          className="inline-flex items-center gap-space-sm rounded-lg bg-primary-container px-space-lg py-2 font-label-md text-white hover:bg-primary"
        >
          <Plus size={17} />
          Nouvelle demande
        </Link>
      </div>

      {isError && (
        <div className="mt-space-xl">
          <BanniereErreur erreur={error} reessayer={refetch} />
        </div>
      )}

      {isLoading && (
        <p className="mt-space-xl font-body-md text-neutral-core">
          Chargement des demandes…
        </p>
      )}

      {!isLoading && !isError && demandes?.length === 0 && (
        <Carte className="mt-space-xl flex min-h-56 flex-col items-center justify-center text-center">
          <ClipboardList size={32} className="text-primary" />

          <p className="mt-space-md font-label-md font-semibold text-navy">
            Aucune demande de crédit
          </p>

          <p className="mt-space-xs font-body-sm text-neutral-core">
            Vous n’avez encore envoyé aucune demande.
          </p>
        </Carte>
      )}

      {!isLoading && !isError && demandes && demandes.length > 0 && (
        <div className="mt-space-xl space-y-space-md">
          {demandes.map((demande) => (
            <Carte key={demande.id}>
              <div className="flex flex-wrap items-start justify-between gap-space-md">
                <div>
                  <p className="font-label-md font-semibold text-navy">
                    Demande de crédit #{demande.id}
                  </p>

                  <p className="mt-space-xs font-body-sm text-neutral-core">
                    Envoyée le {formaterDate(demande.dateDemande)}
                  </p>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    couleursStatut[demande.statut] ??
                    "bg-surface-container text-on-surface-variant"
                  }`}
                >
                  {demande.statut.replace(/_/g, " ").toLowerCase()}
                </span>
              </div>

              <p className="mt-space-lg font-numeric-data text-xl font-semibold text-navy">
                {new Intl.NumberFormat("fr-FR", {
                  style: "currency",
                  currency: "MAD",
                }).format(demande.montant)}
              </p>

              <p className="mt-space-xs text-sm text-neutral-core">
                Durée souhaitée : {demande.dureeMois} mois
              </p>

              <p className="mt-space-md rounded-lg bg-surface-container p-space-md text-sm text-on-surface">
                {demande.motif}
              </p>
            </Carte>
          ))}
        </div>
      )}
    </main>
  );
}