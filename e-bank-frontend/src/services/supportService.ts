import { appelApi } from "@/lib/client-api";
import type { PrioriteTicket, StatutTicket } from "@/types/banque";

/** Réponse de l'API des tickets support. */
export interface TicketSupportApi {
  id: number;
  objet: string | null;
  description: string | null;
  statut: StatutTicket | null;
  priorite: PrioriteTicket | null;
  dateOuverture: string | null;
  dateFermeture: string | null;
  dateSuivi?: string | null;
  categorie?: string | null;
  clientEmail: string | null;
  agentEmail: string | null;
  reponses: { contenu: string; date: string }[];
}

export function obtenirTickets(): Promise<TicketSupportApi[]> {
  return appelApi<TicketSupportApi[]>("/support/tickets");
}

export function obtenirMesTickets(): Promise<TicketSupportApi[]> {
  return appelApi<TicketSupportApi[]>("/support/tickets/mine");
}

export function prendreTicket(id: number): Promise<TicketSupportApi> {
  return appelApi<TicketSupportApi>(`/support/tickets/${id}/take`, { method: "PATCH" });
}

export function changerStatutTicket(id: number, statut: StatutTicket): Promise<TicketSupportApi> {
  return appelApi<TicketSupportApi>(`/support/tickets/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ statut }),
  });
}

export function repondreTicket(id: number, contenu: string): Promise<{ contenu: string; date: string }> {
  return appelApi<{ contenu: string; date: string }>(`/support/tickets/${id}/replies`, {
    method: "POST",
    body: JSON.stringify({ contenu }),
  });
}

export interface NoteInterne { id: number; contenu: string; auteur: string; dateCreation: string }

export function obtenirNotes(id: number): Promise<NoteInterne[]> {
  return appelApi<NoteInterne[]>(`/support/tickets/${id}/notes`);
}
export function ajouterNote(id: number, contenu: string): Promise<NoteInterne> {
  return appelApi<NoteInterne>(`/support/tickets/${id}/notes`, { method: "POST", body: JSON.stringify({ contenu }) });
}
export function modifierSuivi(id: number, dateSuivi: string | null, categorie: string | null): Promise<TicketSupportApi> {
  return appelApi<TicketSupportApi>(`/support/tickets/${id}/suivi`, { method: "PATCH", body: JSON.stringify({ dateSuivi, categorie }) });
}

export interface ModeleReponse { id: number; nom: string; texte: string; version: number }
export function obtenirModeles(): Promise<ModeleReponse[]> {
  return appelApi<ModeleReponse[]>("/support/modeles-reponse");
}
export function creerModele(nom: string, texte: string): Promise<ModeleReponse> {
  return appelApi<ModeleReponse>("/support/modeles-reponse", { method: "POST", body: JSON.stringify({ nom, texte }) });
}
export function modifierModele(modele: ModeleReponse): Promise<ModeleReponse> {
  return appelApi<ModeleReponse>(`/support/modeles-reponse/${modele.id}`, { method: "PUT", body: JSON.stringify({ nom: modele.nom, texte: modele.texte, version: modele.version }) });
}
export function supprimerModele(modele: ModeleReponse): Promise<void> {
  return appelApi<void>(`/support/modeles-reponse/${modele.id}?version=${modele.version}`, { method: "DELETE" });
}
