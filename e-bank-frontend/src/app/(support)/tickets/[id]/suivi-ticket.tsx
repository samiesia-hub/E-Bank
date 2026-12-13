"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useHorloge } from "../horloge";
import { BanniereErreur } from "@/components/interface/BanniereErreur";
import { ajouterNote, modifierSuivi, obtenirNotes, type TicketSupportApi } from "@/services/supportService";

function dateLocale(date: string | null | undefined) {
  if (!date) return "";
  const valeur = new Date(date);
  if (Number.isNaN(valeur.getTime())) return "";
  return new Date(valeur.getTime() - valeur.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function SuiviTicket({ ticket }: { ticket: TicketSupportApi }) {
  const maintenant = useHorloge();
  const client = useQueryClient();
  const [date, setDate] = useState(() => dateLocale(ticket.dateSuivi));
  const [categorie, setCategorie] = useState(ticket.categorie ?? "");
  const [contenu, setContenu] = useState("");
  const notes = useQuery({ queryKey: ["support", "notes", ticket.id], queryFn: () => obtenirNotes(ticket.id) });
  const suivi = useMutation({
    mutationFn: () => modifierSuivi(ticket.id, date ? new Date(date).toISOString() : null, categorie.trim() || null),
    onSuccess: () => client.invalidateQueries({ queryKey: ["support", "tickets"] }),
  });
  const note = useMutation({
    mutationFn: () => ajouterNote(ticket.id, contenu.trim()),
    onSuccess: () => { setContenu(""); return client.invalidateQueries({ queryKey: ["support", "notes", ticket.id] }); },
  });
  return <>
    <form className="mt-space-lg border-t border-divider pt-space-lg" onSubmit={(e) => { e.preventDefault(); suivi.mutate(); }}>
      <h3 className="font-semibold">Suivi du ticket</h3>
      <label className="mt-space-sm block">Catégorie <input className="ml-space-sm rounded-lg border border-divider p-space-sm" maxLength={80} value={categorie} onChange={(e) => setCategorie(e.target.value)} /></label>
      <label className="mt-space-sm block">Date et heure de suivi <input className="ml-space-sm rounded-lg border border-divider p-space-sm" type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      {ticket.dateSuivi && new Date(ticket.dateSuivi).getTime() < maintenant && <p className="text-error">Suivi en retard</p>}
      {suivi.isError && <BanniereErreur erreur={suivi.error} />}
      {suivi.isSuccess && <p role="status">Suivi enregistré.</p>}
      <button type="submit" disabled={suivi.isPending} className="mt-space-sm rounded-lg border border-divider px-space-md py-2">Enregistrer le suivi</button>
    </form>
    <section className="mt-space-lg border-t border-divider pt-space-lg" aria-labelledby="notes-internes">
      <h3 id="notes-internes" className="font-semibold">Notes internes — visibles uniquement par le support et les administrateurs</h3>
      {notes.isPending && <p role="status">Chargement des notes…</p>}
      {notes.isError && <BanniereErreur erreur={notes.error} reessayer={() => void notes.refetch()} />}
      {notes.data?.length === 0 && <p>Aucune note interne.</p>}
      <ol>{notes.data?.map((item) => <li key={item.id} className="mt-space-sm rounded-lg border border-divider p-space-sm"><p className="whitespace-pre-wrap">{item.contenu}</p><p>{item.auteur} · <time dateTime={item.dateCreation}>{new Date(item.dateCreation).toLocaleString("fr-FR")}</time></p></li>)}</ol>
      <form onSubmit={(e) => { e.preventDefault(); note.mutate(); }}>
        <label htmlFor="note-interne" className="mt-space-sm block">Ajouter une note interne</label>
        <textarea id="note-interne" required maxLength={4000} value={contenu} onChange={(e) => setContenu(e.target.value)} className="w-full rounded-lg border border-divider p-space-sm" />
        {note.isError && <BanniereErreur erreur={note.error} />}
        <button type="submit" disabled={note.isPending || !contenu.trim()} className="rounded-lg border border-divider px-space-md py-2 disabled:opacity-50">Ajouter la note</button>
      </form>
    </section>
  </>;
}
