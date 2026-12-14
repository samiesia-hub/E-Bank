import { appelApi, messageErreurApi } from "@/lib/client-api";

export interface CreationClientPayload {
  nom: string;
  email: string;
  motDePasse: string;
  cin: string;
  telephone: number;
  adresse: string;
  dateNaissance: string;
}

export interface ClientAdmin {
  id: number;
  nom: string;
  email: string;
  cin: string;
  telephone: number;
  adresse: string;
  dateNaissance: string | null;
  numeroClient: string;
  actif: boolean;
}
// Réponse paginée retournée par Spring Data Page
export interface PageClients {
  content: ClientAdmin[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

// Récupérer les clients pour le formulaire d'ouverture de compte
export function listerClientsAdmin(): Promise<PageClients> {
  return appelApi<PageClients>(
    "/gestion-clients?page=0&size=100"
  );
}

/** Créer un nouveau client depuis l'espace Admin. */
export function creerClient(
  payload: CreationClientPayload
): Promise<ClientAdmin> {
  return appelApi<ClientAdmin>("/gestion-clients", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export const messageErreurClient = messageErreurApi;
