"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BanniereErreur } from "@/components/interface/BanniereErreur";
import { messageErreurApi } from "@/lib/client-api";
import { changerStatutTicket, obtenirMesTickets, obtenirTickets, prendreTicket } from "@/services/supportService";
import { useHorloge } from "./horloge";
import type { PrioriteTicket, StatutTicket } from "@/types/banque";

const statuts: Record<StatutTicket, string> = {
  OUVERT: "Ouvert",
  EN_TRAITEMENT: "En traitement",
  EN_ATTENTE_CLIENT: "En attente du client",
  RESOLU: "Résolu",
  FERME: "Clôturé",
};

const priorites: Record<PrioriteTicket, string> = {
  BASSE: "Basse",
  MOYENNE: "Moyenne",
  HAUTE: "Haute",
  CRITIQUE: "Critique",
};

type ActionTicket = { id: number; action: "prendre" | "attendre" | "resoudre" | "cloturer" };

export default function PageTickets() {
  return <Suspense fallback={<p role="status">Chargement des tickets…</p>}><VueTicketsDepuisUrl /></Suspense>;
}

function VueTicketsDepuisUrl() {
  const parametres = useSearchParams();
  const vue = parametres.get("vue") ?? "";
  return <FileTickets key={vue} vueInitiale={vue} />;
}

function FileTickets({ vueInitiale }: { vueInitiale: string }) {
  const maintenant = useHorloge();
  const [vue, setVue] = useState(vueInitiale === "mes" ? "MES" : vueInitiale === "sans" ? "SANS" : "TOUS");
  const [enRetard, setEnRetard] = useState(vueInitiale === "retard");
  const [statut, setStatut] = useState(vueInitiale === "tous" ? "" : "ACTIFS");
  const [priorite, setPriorite] = useState("");
  const [recherche, setRecherche] = useState("");
  const queryClient = useQueryClient();
  const tickets = useQuery({ queryKey: ["support", "tickets"], queryFn: obtenirTickets });
  const mesTickets = useQuery({ queryKey: ["support", "tickets", "mine"], queryFn: obtenirMesTickets, enabled: vue === "MES" });
  const actionTicket = useMutation({
    mutationFn: ({ id, action }: ActionTicket) => {
      if (action === "prendre") return prendreTicket(id);
      const prochainStatut: Record<Exclude<ActionTicket["action"], "prendre">, StatutTicket> = {
        attendre: "EN_ATTENTE_CLIENT",
        resoudre: "RESOLU",
        cloturer: "FERME",
      };
      return changerStatutTicket(id, prochainStatut[action]);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["support", "tickets"] }),
  });

  const ticketsSource = tickets.data ?? [];
  const compteurs = [
    { label: "Ouverts", value: ticketsSource.filter((ticket) => ticket.statut === "OUVERT").length, accent: "border-l-primary-container" },
    { label: "En traitement", value: ticketsSource.filter((ticket) => ticket.statut === "EN_TRAITEMENT").length, accent: "border-l-blue-500" },
    { label: "En attente client", value: ticketsSource.filter((ticket) => ticket.statut === "EN_ATTENTE_CLIENT").length, accent: "border-l-amber-500" },
    {
      label: "Priorité élevée",
      value: ticketsSource.filter((ticket) =>
        (ticket.statut === "OUVERT" || ticket.statut === "EN_TRAITEMENT" || ticket.statut === "EN_ATTENTE_CLIENT")
        && (ticket.priorite === "HAUTE" || ticket.priorite === "CRITIQUE")
      ).length,
      accent: "border-l-red-500",
    },
  ];
  const terme = recherche.trim().toLocaleLowerCase("fr-FR");
  const ticketsFiltres = ticketsSource.filter((ticket) => {
    const statutCorrespond = statut === "" || (statut === "ACTIFS"
      ? ticket.statut !== "FERME"
      : ticket.statut === statut);
    const prioriteCorrespond = !priorite || ticket.priorite === priorite;
    const texteTicket = [ticket.id, ticket.objet, ticket.description, ticket.clientEmail, ticket.agentEmail]
      .filter(Boolean).join(" ").toLocaleLowerCase("fr-FR");
    const affectationCorrespond = vue === "TOUS" || (vue === "SANS" ? !ticket.agentEmail : mesTickets.data?.some((mien) => mien.id === ticket.id));
    const suiviEnRetard = ticket.dateSuivi && new Date(ticket.dateSuivi).getTime() < maintenant;
    return affectationCorrespond && statutCorrespond && prioriteCorrespond && (!enRetard || suiviEnRetard) && (!terme || texteTicket.includes(terme));
  }).sort((a, b) => {
    const rangPriorite: Record<PrioriteTicket, number> = { CRITIQUE: 0, HAUTE: 1, MOYENNE: 2, BASSE: 3 };
    const prioriteA = a.priorite ? rangPriorite[a.priorite] : 4;
    const prioriteB = b.priorite ? rangPriorite[b.priorite] : 4;
    if (prioriteA !== prioriteB) return prioriteA - prioriteB;
    const dateA = a.dateOuverture ? new Date(a.dateOuverture).getTime() : Number.MAX_SAFE_INTEGER;
    const dateB = b.dateOuverture ? new Date(b.dateOuverture).getTime() : Number.MAX_SAFE_INTEGER;
    return dateA - dateB;
  });
  const filtresActifs = Boolean(terme || priorite || statut !== "ACTIFS" || vue !== "TOUS" || enRetard);

  return (
    <main className="mx-auto max-w-[1200px] px-margin py-space-xl">
      <p className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">Orabank — Tickets support</p>
      <h1 className="mt-space-sm font-headline-md text-headline-md text-navy">Tickets support</h1>
      <p className="mt-space-sm font-body-md text-body-md text-neutral-core">Consultez et traitez les demandes des clients.</p>

      <section aria-label="Résumé des tickets" className="mt-space-lg grid gap-space-md sm:grid-cols-2 xl:grid-cols-4">
        {compteurs.map((compteur) => (
          <article key={compteur.label} className={"rounded-lg border border-divider border-l-4 " + compteur.accent + " bg-surface-container-lowest p-space-lg"}>
            <p className="font-body-sm text-neutral-core">{compteur.label}</p>
            <p className="mt-space-xs text-3xl font-semibold text-navy" aria-label={String(compteur.value) + " " + compteur.label.toLocaleLowerCase("fr-FR")}>{compteur.value}</p>
          </article>
        ))}
      </section>

      <div className="mt-space-lg flex flex-wrap gap-space-md">
        <label className="flex flex-col gap-space-xs font-label-md text-label-md text-on-surface">
          Affectation
          <select value={vue} onChange={(e) => setVue(e.target.value)} className="rounded-lg border border-divider bg-white px-space-md py-2">
            <option value="TOUS">Tous les tickets</option>
            <option value="SANS">Non assignés</option>
            <option value="MES">Mes tickets</option>
          </select>
        </label>
        <label className="flex items-center gap-space-xs"><input type="checkbox" checked={enRetard} onChange={(e) => setEnRetard(e.target.checked)} /> Suivis en retard</label>
        <label className="flex min-w-64 flex-1 flex-col gap-space-xs font-label-md text-label-md text-on-surface">
          Rechercher
          <input
            type="search"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="N° ticket, sujet, description ou client"
            className="rounded-lg border border-divider bg-white px-space-md py-2"
          />
        </label>
        <label className="flex flex-col gap-space-xs font-label-md text-label-md text-on-surface">
          Statut
          <select value={statut} onChange={(e) => setStatut(e.target.value)} className="rounded-lg border border-divider bg-white px-space-md py-2">
            <option value="ACTIFS">Tickets actifs</option>
            <option value="">Tous les statuts</option>
            {Object.entries(statuts).map(([valeur, libelle]) => <option key={valeur} value={valeur}>{libelle}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-space-xs font-label-md text-label-md text-on-surface">
          Priorité
          <select value={priorite} onChange={(e) => setPriorite(e.target.value)} className="rounded-lg border border-divider bg-white px-space-md py-2">
            <option value="">Toutes les priorités</option>
            {Object.entries(priorites).map(([valeur, libelle]) => <option key={valeur} value={valeur}>{libelle}</option>)}
          </select>
        </label>
      </div>
      <div className="mt-space-md flex flex-wrap items-center justify-between gap-space-sm">
        <p className="font-body-sm text-neutral-core" aria-live="polite">
          {ticketsFiltres.length} ticket{ticketsFiltres.length === 1 ? "" : "s"} affiché{ticketsFiltres.length === 1 ? "" : "s"} sur {ticketsSource.length}
        </p>
        {filtresActifs && <button type="button" onClick={() => { setRecherche(""); setStatut("ACTIFS"); setPriorite(""); setVue("TOUS"); setEnRetard(false); }} className="rounded-lg border border-divider px-space-md py-2 text-sm hover:bg-surface-tint">Effacer les filtres</button>}
      </div>

      {vue === "MES" && mesTickets.isPending && <p role="status">Chargement de mes tickets…</p>}
      {vue === "MES" && mesTickets.isError && <BanniereErreur erreur={mesTickets.error} reessayer={() => void mesTickets.refetch()} />}
      {tickets.isPending && <p className="mt-space-lg" role="status">Chargement des tickets…</p>}
      {tickets.isError && <div className="mt-space-lg"><BanniereErreur erreur={tickets.error} reessayer={tickets.refetch} /></div>}
      {actionTicket.isError && <p role="alert" className="mt-space-lg text-error">{messageErreurApi(actionTicket.error)}</p>}
      {ticketsFiltres.length === 0 && !tickets.isPending && !tickets.isError && (vue !== "MES" || mesTickets.isSuccess) && <p className="mt-space-lg text-neutral-core">Aucun ticket ne correspond aux filtres.</p>}
      {ticketsFiltres && ticketsFiltres.length > 0 && (
        <ul className="mt-space-lg space-y-space-md">
          {ticketsFiltres.map((ticket) => (
            <li key={ticket.id} className="rounded-lg border border-divider bg-surface-container-lowest p-space-lg">
              <div className="flex flex-wrap items-start justify-between gap-space-sm">
                <h2 className="font-label-md text-label-md font-semibold text-navy">
                  <Link href={`/tickets/${ticket.id}`} className="hover:underline">#{ticket.id} — {ticket.objet || "Sans objet"}</Link>
                </h2>
                <p className="font-label-sm text-label-sm text-neutral-core">
                  {ticket.statut ? statuts[ticket.statut] : "Statut inconnu"} · {ticket.priorite ? priorites[ticket.priorite] : "Priorité inconnue"}
                </p>
              </div>
              {ticket.description && <p className="mt-space-sm whitespace-pre-wrap font-body-md text-body-md text-on-surface">{ticket.description}</p>}
              <p className="mt-space-sm font-body-sm text-body-sm text-neutral-core">
                Client : {ticket.clientEmail || "Non renseigné"} · Agent : {ticket.agentEmail || "Non assigné"}
              </p>
              {ticket.categorie && <p>Catégorie : {ticket.categorie}</p>}
              {ticket.dateSuivi && <p>Suivi : {new Date(ticket.dateSuivi).toLocaleString("fr-FR")} {new Date(ticket.dateSuivi).getTime() < maintenant && <strong className="text-error">En retard</strong>}</p>}
              <div className="mt-space-md flex flex-wrap gap-space-sm">
                {ticket.statut === "OUVERT" && !ticket.agentEmail && <button type="button" disabled={actionTicket.isPending} onClick={() => actionTicket.mutate({ id: ticket.id, action: "prendre" })} className="rounded-lg bg-primary-container px-space-md py-2 text-white hover:bg-primary disabled:opacity-50">Prendre en charge</button>}
                {ticket.statut === "EN_TRAITEMENT" && <button type="button" disabled={actionTicket.isPending} onClick={() => actionTicket.mutate({ id: ticket.id, action: "attendre" })} className="rounded-lg border border-divider px-space-md py-2 hover:bg-surface-container disabled:opacity-50">En attente du client</button>}
                {(ticket.statut === "EN_TRAITEMENT" || ticket.statut === "EN_ATTENTE_CLIENT") && <button type="button" disabled={actionTicket.isPending} onClick={() => actionTicket.mutate({ id: ticket.id, action: "resoudre" })} className="rounded-lg bg-primary-container px-space-md py-2 text-white hover:bg-primary disabled:opacity-50">Résoudre</button>}
                {ticket.statut === "RESOLU" && <button type="button" disabled={actionTicket.isPending} onClick={() => actionTicket.mutate({ id: ticket.id, action: "cloturer" })} className="rounded-lg border border-divider px-space-md py-2 hover:bg-surface-container disabled:opacity-50">Clôturer</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
