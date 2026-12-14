"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BanniereErreur } from "@/components/interface/BanniereErreur";
import { obtenirTickets, repondreTicket } from "@/services/supportService";
import { SuiviTicket } from "./suivi-ticket";
import { ModelesReponse } from "./modeles-reponse";
import type { PrioriteTicket, StatutTicket } from "@/types/banque";

const libellesStatut: Record<StatutTicket, string> = {
  OUVERT: "Ouvert",
  EN_TRAITEMENT: "En traitement",
  EN_ATTENTE_CLIENT: "En attente du client",
  RESOLU: "Résolu",
  FERME: "Clôturé",
};

const libellesPriorite: Record<PrioriteTicket, string> = {
  BASSE: "Basse",
  MOYENNE: "Moyenne",
  HAUTE: "Haute",
  CRITIQUE: "Critique",
};

function dateOuNonRenseignee(date: string | null): string {
  return date ? new Date(date).toLocaleString("fr-FR") : "Non renseignée";
}

export default function PageDetailTicket() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const [contenu, setContenu] = useState("");
  const queryClient = useQueryClient();
  const tickets = useQuery({ queryKey: ["support", "tickets"], queryFn: obtenirTickets });
  const ticket = tickets.data?.find((element) => element.id === id);
  const reponse = useMutation({
    mutationFn: () => repondreTicket(id, contenu.trim()),
    onSuccess: () => {
      setContenu("");
      void queryClient.invalidateQueries({ queryKey: ["support", "tickets"] });
    },
  });

  return (
    <main className="mx-auto max-w-[1000px] px-margin py-space-xl">
      <Link href="/tickets" className="text-primary-container underline">Retour aux tickets</Link>
      <h1 className="mt-space-md font-headline-md text-headline-md text-navy">Détail du ticket #{params.id}</h1>
      {tickets.isPending && <p className="mt-space-lg" role="status">Chargement du ticket…</p>}
      {tickets.isError && <div className="mt-space-lg"><BanniereErreur erreur={tickets.error} reessayer={() => void tickets.refetch()} /></div>}
      {tickets.isSuccess && !ticket && <p className="mt-space-lg" role="status">Ticket introuvable.</p>}
      {ticket && (
        <article className="mt-space-lg rounded-lg border border-divider bg-surface-container-lowest p-space-lg">
          <h2 className="font-label-md text-label-md font-semibold text-navy">{ticket.objet || "Sans objet"}</h2>
          <dl className="mt-space-md grid gap-space-sm sm:grid-cols-2">
            <div><dt className="font-semibold">Statut</dt><dd>{ticket.statut ? libellesStatut[ticket.statut] : "Inconnu"}</dd></div>
            <div><dt className="font-semibold">Priorité</dt><dd>{ticket.priorite ? libellesPriorite[ticket.priorite] : "Inconnue"}</dd></div>
            <div><dt className="font-semibold">Client</dt><dd>{ticket.clientEmail || "Non renseigné"}</dd></div>
            <div><dt className="font-semibold">Agent assigné</dt><dd>{ticket.agentEmail || "Non assigné"}</dd></div>
            <div><dt className="font-semibold">Ouverture</dt><dd>{dateOuNonRenseignee(ticket.dateOuverture)}</dd></div>
            <div><dt className="font-semibold">Clôture</dt><dd>{dateOuNonRenseignee(ticket.dateFermeture)}</dd></div>
          </dl>
          <SuiviTicket ticket={ticket} />
          <section className="mt-space-lg" aria-labelledby="description-ticket">
            <h3 id="description-ticket" className="font-semibold">Description de la demande</h3>
            <p className="mt-space-sm whitespace-pre-wrap">{ticket.description || "Aucune description."}</p>
          </section>
          <section className="mt-space-lg" aria-labelledby="historique-ticket">
            <h3 id="historique-ticket" className="font-semibold">Réponses enregistrées</h3>
            {!ticket.reponses.length ? <p className="mt-space-sm text-neutral-core">Aucune réponse enregistrée.</p> : (
              <ol className="mt-space-sm space-y-space-sm">
                {ticket.reponses.map((reponse, index) => (
                  <li key={`${reponse.date}-${index}`} className="rounded-lg border border-divider p-space-md">
                    <p className="whitespace-pre-wrap">{reponse.contenu}</p>
                    <time className="mt-space-xs block text-sm text-neutral-core" dateTime={reponse.date}>{dateOuNonRenseignee(reponse.date)}</time>
                  </li>
                ))}
              </ol>
            )}
          </section>
          <section className="mt-space-lg" aria-labelledby="historique-client">
            <h3 id="historique-client" className="font-semibold">Autres tickets du client</h3>
            {!ticket.clientEmail ? <p>Client non renseigné.</p> : (() => {
              const historique = tickets.data?.filter((autre) => autre.id !== ticket.id && autre.clientEmail?.toLowerCase() === ticket.clientEmail?.toLowerCase()) ?? [];
              return historique.length ? <ul className="mt-space-sm space-y-space-sm">{historique.map((autre) => (
                <li key={autre.id}><Link className="text-primary-container underline" href={`/tickets/${autre.id}`}>#{autre.id} — {autre.objet || "Sans objet"}</Link> · {autre.statut ? libellesStatut[autre.statut] : "Inconnu"} · {dateOuNonRenseignee(autre.dateOuverture)}</li>
              ))}</ul> : <p className="mt-space-sm text-neutral-core">Aucun autre ticket pour ce client.</p>;
            })()}
          </section>
          {ticket.statut !== "FERME" && (
            <form className="mt-space-lg border-t border-divider pt-space-lg" onSubmit={(event) => { event.preventDefault(); reponse.mutate(); }}>
              <ModelesReponse appliquer={setContenu} />
              <label htmlFor="reponse-ticket" className="font-semibold">Répondre au client</label>
              <textarea id="reponse-ticket" required maxLength={4000} value={contenu}
                onChange={(event) => setContenu(event.target.value)}
                className="mt-space-sm w-full rounded-lg border border-divider p-space-sm"
                placeholder="Saisissez votre réponse…" />
              <p className="mt-space-xs text-sm text-neutral-core">{contenu.length}/4000 caractères</p>
              {reponse.isError && <div className="mt-space-sm"><BanniereErreur erreur={reponse.error} /></div>}
              <button type="submit" disabled={reponse.isPending || !contenu.trim()}
                className="mt-space-sm rounded-lg bg-primary-container px-space-lg py-2 text-white disabled:opacity-50">
                {reponse.isPending ? "Envoi…" : "Envoyer la réponse"}
              </button>
              {reponse.isSuccess && <p role="status" className="mt-space-sm">Réponse ajoutée au suivi du ticket.</p>}
            </form>
          )}
        </article>
      )}
    </main>
  );
}
