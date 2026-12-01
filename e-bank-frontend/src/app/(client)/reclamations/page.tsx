"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ChevronRight,
  FileWarning,
  MessageCircle,
  Plus,
} from "lucide-react";
import { Carte } from "@/components/interface/Carte";
import { BanniereErreur } from "@/components/interface/BanniereErreur";
import { useCreerReclamation, useReclamations } from "@/features/client/hooks";
import { messageErreurApi } from "@/lib/client-api";
import { formaterDate } from "@/lib/formatage";

const couleursStatut: Record<string, string> = {
  OUVERTE: "bg-[#fff1ed] text-[#d85d3f]",
  EN_COURS: "bg-[#e8f4ff] text-[#1565c0]",
  RESOLUE: "bg-[#e8f8f0] text-[#238b5c]",
  FERMEE: "bg-surface-container text-on-surface-variant",
};

export default function PageReclamations() {
  const { data: reclamations, isLoading, isError, error, refetch } =
    useReclamations();

  const creation = useCreerReclamation();

  const [afficherFormulaire, setAfficherFormulaire] = useState(false);
  const [objet, setObjet] = useState("");
  const [message, setMessage] = useState("");

  function soumettre(e: React.FormEvent) {
    e.preventDefault();

    if (!objet.trim() || message.trim().length < 10) {
      return;
    }

    creation.mutate(
      {
        objet: objet.trim(),
        message: message.trim(),
      },
      {
        onSuccess: () => {
          setObjet("");
          setMessage("");
          setAfficherFormulaire(false);
        },
      }
    );
  }

  return (
    <main className="mx-auto max-w-[1100px] px-margin py-space-xl">
      <div className="flex flex-wrap items-end justify-between gap-space-md">
        <div>
          <p className="font-label-sm uppercase tracking-wider text-on-surface-variant">
            Orabank — Réclamations
          </p>

          <h1 className="mt-space-sm font-headline-md text-navy">
            Mes réclamations
          </h1>

          <p className="mt-space-sm text-neutral-core">
            Créez et suivez vos réclamations auprès du service client.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setAfficherFormulaire((valeur) => !valeur);
            creation.reset();
          }}
          className="inline-flex items-center gap-space-sm rounded-lg bg-primary-container px-space-lg py-2 font-label-md text-white hover:bg-primary"
        >
          <Plus size={17} />
          Nouvelle réclamation
        </button>
      </div>

      {afficherFormulaire && (
        <Carte className="mt-space-xl">
          <h2 className="font-headline-sm font-semibold text-navy">
            Nouvelle réclamation
          </h2>

          <form onSubmit={soumettre} className="mt-space-lg space-y-space-lg">
            <div>
              <label
                htmlFor="objet"
                className="block font-label-md font-semibold text-on-surface"
              >
                Objet
              </label>

              <input
                id="objet"
                type="text"
                maxLength={120}
                placeholder="Ex. Frais bancaires contestés"
                value={objet}
                onChange={(e) => setObjet(e.target.value)}
                className="mt-space-sm w-full rounded-lg border border-divider bg-surface-container-lowest px-space-md py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label
                htmlFor="message"
                className="block font-label-md font-semibold text-on-surface"
              >
                Description
              </label>

              <textarea
                id="message"
                rows={5}
                minLength={10}
                maxLength={1000}
                placeholder="Décrivez votre problème en détail."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-space-sm w-full rounded-lg border border-divider bg-surface-container-lowest px-space-md py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              />

              <p className="mt-space-xs text-sm text-neutral-core">
                Minimum 10 caractères.
              </p>
            </div>

            {creation.error && (
              <p className="text-sm text-[#c0392b]">
                {messageErreurApi(creation.error)}
              </p>
            )}

            <button
              type="submit"
              disabled={
                creation.isPending ||
                !objet.trim() ||
                message.trim().length < 10
              }
              className="rounded-lg bg-primary-container px-space-lg py-2 font-label-md text-white hover:bg-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              {creation.isPending
                ? "Envoi en cours…"
                : "Envoyer la réclamation"}
            </button>
          </form>
        </Carte>
      )}

      {isError && (
        <div className="mt-space-xl">
          <BanniereErreur erreur={error} reessayer={refetch} />
        </div>
      )}

      {isLoading && (
        <p className="mt-space-xl text-neutral-core">
          Chargement des réclamations…
        </p>
      )}

      {!isLoading && !isError && reclamations?.length === 0 && (
        <Carte className="mt-space-xl flex min-h-56 flex-col items-center justify-center text-center">
          <FileWarning size={32} className="text-primary" />

          <p className="mt-space-md font-semibold text-navy">
            Aucune réclamation
          </p>

          <p className="mt-space-xs text-neutral-core">
            Vous n’avez encore envoyé aucune réclamation.
          </p>
        </Carte>
      )}

      {!isLoading && !isError && reclamations && reclamations.length > 0 && (
        <div className="mt-space-xl space-y-space-md">
          {reclamations.map((reclamation) => {
            const derniereReponse =
              reclamation.reponses[reclamation.reponses.length - 1];

            return (
              <Link
                key={reclamation.id}
                href={`/reclamations/${reclamation.id}`}
                className="block"
              >
                <Carte className="transition hover:shadow-md">
                  <div className="flex flex-wrap items-start justify-between gap-space-md">
                    <div>
                      <p className="font-label-md font-semibold text-navy">
                        {reclamation.objet}
                      </p>

                      <p className="mt-space-xs text-sm text-neutral-core">
                        Créée le {formaterDate(reclamation.dateCreation)}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          couleursStatut[reclamation.statut] ??
                          "bg-surface-container text-on-surface-variant"
                        }`}
                      >
                        {reclamation.statut.replace(/_/g, " ").toLowerCase()}
                      </span>

                      <ChevronRight size={20} className="text-primary" />
                    </div>
                  </div>

                  <p className="mt-space-md line-clamp-2 text-sm text-on-surface">
                    {reclamation.message}
                  </p>

                  <div className="mt-space-lg rounded-lg bg-surface-container p-space-md">
                    <div className="flex items-center gap-2">
                      <MessageCircle size={17} className="text-primary" />

                      <p className="text-sm font-semibold text-navy">
                        Réponse du support
                      </p>
                    </div>

                    <p className="mt-space-sm text-sm text-neutral-core">
                      {derniereReponse
                        ? derniereReponse.contenu
                        : "En attente de réponse"}
                    </p>
                  </div>
                </Carte>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}