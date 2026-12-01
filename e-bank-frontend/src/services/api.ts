/**
 * services/api.ts — couche d'appel REST pour l'espace client.
 * La session est un cookie httpOnly (jamais localStorage).
 * Le 401 déclenche une redirection vers /connexion.
 */
import {
  appelApi,
  BASE_API,
  ErreurApi,
} from "@/lib/client-api";
import type { CompteBancaire } from "@/types/banque";

// ─── Types miroir du backend ──────────────────────────────────────────────────

/** Réponse de GET /api/client/comptes (CompteResponse.java) */
export interface CompteClient {
  id: number;
  numeroCompte: string;
  rib: string;
  devise: string;
  solde: number;          // BigDecimal sérialisé en nombre JSON
  typeCompte: CompteBancaire["type"];
  statutCompte: CompteBancaire["statut"];
  dateCreation: string;
  clientId: number | null;
  clientEmail: string | null;
  clientNom: string | null;
}

/** Un élément de réponse paginée (PageResponse<TransactionResponse>) */
export interface TransactionClient {
  id: number;
  montant: number;        // BigDecimal côté Java → number JSON
  sens: "CREDIT" | "DEBIT";
  libelle: string;
  dateTransaction: string;
  statut: string;
  compteId: number;
  compteNumero: string;
}

/** Réponse paginée générique */
export interface PageClient<T> {
  contenu: T[];
  page: number;
  taille: number;
  total: number;
  totalPages: number;
}

/** Réponse de GET /api/client/dashboard (DashboardClientResponse.java) */
export interface DashboardClientApi {
    comptes: Array<{
    id: number;
    numeroCompte: string;
    typeCompte: string;
    solde: number;
    devise: string | null;
    statutCompte: string;
  }>;
  derniersVirements: Array<{
    id: number;
    dateTransaction: string;
    montant: number;
    beneficiaire: string;
    motif: string;
    statut: string;
  }>;
  nombreReclamationsOuvertes: number;
}

/** Réponse de GET /api/client/profile (ProfilClientResponse.java) */
export interface ProfilClient {
  id: number;
  numeroClient: string;
  nom: string;
  email: string;
  telephone: string | null;
  adresse: string | null;
  photoDisponible: boolean;
}

// ─── Fonctions d'appel ────────────────────────────────────────────────────────

/** Tableau de bord : comptes résumés + derniers virements + nb réclamations. */
export function obtenirDashboard(): Promise<DashboardClientApi> {
  return appelApi<DashboardClientApi>("/client/dashboard");
}

/** Liste des comptes du client connecté. */
export function obtenirMesComptes(): Promise<CompteClient[]> {
  return appelApi<CompteClient[]>("/client/comptes");
}

/** Transactions du client, paginées (tous comptes ou un compte précis). */
export function obtenirMesTransactions(params?: {
  compteId?: number;
  page?: number;
  size?: number;
}): Promise<PageClient<TransactionClient>> {
  const qs = new URLSearchParams();
  if (params?.compteId != null) qs.set("compteId", String(params.compteId));
  if (params?.page != null) qs.set("page", String(params.page));
  if (params?.size != null) qs.set("size", String(params.size));
  const query = qs.toString() ? `?${qs}` : "";
  return appelApi<PageClient<TransactionClient>>(`/client/transactions${query}`);
}

/** Transactions d'un compte précis, paginées. */
export function obtenirTransactionsDuCompte(
  compteId: number,
  params?: { page?: number; size?: number }
): Promise<PageClient<TransactionClient>> {
  const qs = new URLSearchParams();
  if (params?.page != null) qs.set("page", String(params.page));
  if (params?.size != null) qs.set("size", String(params.size));
  const query = qs.toString() ? `?${qs}` : "";
  return appelApi<PageClient<TransactionClient>>(
    `/comptes/${compteId}/transactions${query}`
  );
}

/** Profil du client connecté. */
export function obtenirMonProfil(): Promise<ProfilClient> {
  return appelApi<ProfilClient>("/client/profile");
}
export async function televerserPhotoProfil(
  photo: File
): Promise<ProfilClient> {
  const formData = new FormData();
  formData.append("photo", photo);

  const reponse = await fetch(`${BASE_API}/client/profile/photo`, {
    method: "POST",
    credentials: "include",
    body: formData,
  });

  if (!reponse.ok) {
    const message = await reponse.text().catch(() => "");
    throw new ErreurApi(
      reponse.status,
      message || `Erreur API (${reponse.status})`
    );
  }

  return (await reponse.json()) as ProfilClient;
}

export async function obtenirPhotoProfil(): Promise<Blob> {
  const reponse = await fetch(`${BASE_API}/client/profile/photo`, {
    credentials: "include",
  });

  if (!reponse.ok) {
    const message = await reponse.text().catch(() => "");
    throw new ErreurApi(
      reponse.status,
      message || `Erreur API (${reponse.status})`
    );
  }

  return reponse.blob();
}

// ─── Réclamations ─────────────────────────────────────────────────────────────

export interface ReponseReclamationClient {
  id: number;
  contenu: string;
  date: string;
}

export interface ReclamationClient {
  id: number;
  objet: string;
  message: string;
  statut: "OUVERTE" | "EN_COURS" | "RESOLUE" | "FERMEE";
  dateCreation: string;
  dateMiseAJour: string;
  clientEmail: string | null;
  reponses: ReponseReclamationClient[];
}

export interface CreerReclamationPayload {
  objet: string;
  message: string;
}

export interface RepondreReclamationPayload {
  contenu: string;
}

export interface ChangerStatutReclamationPayload {
  statut: "EN_COURS" | "RESOLUE" | "FERMEE";
}

export function obtenirMesReclamations(): Promise<ReclamationClient[]> {
  return appelApi<ReclamationClient[]>("/client/reclamations");
}

export function obtenirReclamation(id: number): Promise<ReclamationClient> {
  return appelApi<ReclamationClient>(`/client/reclamations/${id}`);
}

export function creerReclamation(
  payload: CreerReclamationPayload
): Promise<ReclamationClient> {
  return appelApi<ReclamationClient>("/client/reclamations", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function obtenirReclamationsSupport(): Promise<ReclamationClient[]> {
  return appelApi<ReclamationClient[]>("/support/reclamations");
}

export function obtenirReclamationSupport(
  id: number
): Promise<ReclamationClient> {
  return appelApi<ReclamationClient>(`/support/reclamations/${id}`);
}

export function repondreReclamationSupport(
  id: number,
  payload: RepondreReclamationPayload
): Promise<ReclamationClient> {
  return appelApi<ReclamationClient>(`/support/reclamations/${id}/reponses`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function changerStatutReclamationSupport(
  id: number,
  payload: ChangerStatutReclamationPayload
): Promise<ReclamationClient> {
  return appelApi<ReclamationClient>(`/support/reclamations/${id}/statut`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}
// ─── Demandes de crédit ──────────────────────────────────────────────────────

export interface DemandeCreditClient {
  id: number;
  montant: number;
  dureeMois: number;
  motif: string;
  statut: "EN_ATTENTE" | "EN_ETUDE" | "ACCEPTEE" | "REFUSEE";
  dateDemande: string;
}

export interface CreerDemandeCreditPayload {
  montant: number;
  dureeMois: number;
  motif: string;
}

export function creerDemandeCredit(
  payload: CreerDemandeCreditPayload
): Promise<DemandeCreditClient> {
  return appelApi<DemandeCreditClient>("/client/demandes-credit", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function obtenirMesDemandesCredit(): Promise<DemandeCreditClient[]> {
  return appelApi<DemandeCreditClient[]>("/client/demandes-credit");
}
// ─── Bénéficiaires ────────────────────────────────────────────────────────────

/** Réponse de GET/POST /api/client/beneficiaires (BeneficiaireResponse.java) */
export interface BeneficiaireClient {
  id: number;
  nom: string;
  prenom: string;
  numeroCompte: string;
}

export interface CreerBeneficiairePayload {
  nom: string;
  prenom: string;
  numeroCompte: string;
}

/** Liste des bénéficiaires du client connecté. */
export function obtenirMesBeneficiaires(): Promise<BeneficiaireClient[]> {
  return appelApi<BeneficiaireClient[]>("/client/beneficiaires");
}

/** Ajouter un bénéficiaire. */
export function creerBeneficiaire(
  payload: CreerBeneficiairePayload
): Promise<BeneficiaireClient> {
  return appelApi<BeneficiaireClient>("/client/beneficiaires", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/** Supprimer un bénéficiaire. */
export function supprimerBeneficiaire(id: number): Promise<void> {
  return appelApi<void>(`/client/beneficiaires/${id}`, { method: "DELETE" });
}
// ─── Tickets / demandes de crédit ────────────────────────────────────────────

export interface CreerTicketPayload {
  objet: string;
  description: string;
  priorite?: "FAIBLE" | "MOYENNE" | "HAUTE";
}

export function creerTicket(payload: CreerTicketPayload): Promise<void> {
  return appelApi<void>("/client/tickets", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// ─── Virements ────────────────────────────────────────────────────────────────

/** Réponse de POST /api/virements (VirementResponse.java) */
export interface VirementEffectue {
  transactionId: number;
  reference: string;
  compteSourceId: number;
  montant: number;
  beneficiaire: string;
  motif: string;
  statut: string;
  dateTransaction: string;
}

export interface EffectuerVirementPayload {
  compteSourceId: number;
  numeroCompteBeneficiaire: string;
  montant: number;
  motif: string;
}

/** Effectuer un virement vers un bénéficiaire enregistré. */
export function effectuerVirement(
  payload: EffectuerVirementPayload
): Promise<VirementEffectue> {
  return appelApi<VirementEffectue>("/virements", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

