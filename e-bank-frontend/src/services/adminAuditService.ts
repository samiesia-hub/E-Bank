import { appelApi } from "@/lib/client-api";

/** Une entrée du journal d'audit : GET /api/admin/audit. */
export interface EntreeAudit {
  id: number;
  action: string;
  auteur: string | null;
  details: string | null;
  dateAction: string;
}

/** Page Spring Data renvoyée par le backend. */
export interface PageAudit {
  content: EntreeAudit[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface FiltresAudit {
  action?: string;
  auteur?: string;
  /** Date ISO (AAAA-MM-JJ), borne incluse. */
  du?: string;
  au?: string;
  page?: number;
  taille?: number;
}

/** Page du journal, la plus récente d'abord (ADMIN). */
export function listerJournalAudit(filtres: FiltresAudit = {}): Promise<PageAudit> {
  const parametres = new URLSearchParams();
  if (filtres.action) parametres.set("action", filtres.action);
  if (filtres.auteur) parametres.set("auteur", filtres.auteur.trim());
  if (filtres.du) parametres.set("du", filtres.du);
  if (filtres.au) parametres.set("au", filtres.au);
  parametres.set("page", String(filtres.page ?? 0));
  parametres.set("size", String(filtres.taille ?? 25));

  return appelApi<PageAudit>(`/admin/audit?${parametres.toString()}`);
}

/** Actions présentes dans le journal, pour le filtre. */
export function listerActionsAudit(): Promise<string[]> {
  return appelApi<string[]>("/admin/audit/actions");
}
