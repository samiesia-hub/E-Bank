import { appelApi } from "@/lib/client-api";

export interface DossierKyc {
  id: number;
  statut: string;
  dateSoumission: string | null;
  clientId: number | null;
  clientEmail: string | null;
  clientNom: string | null;
}

export interface DocumentKyc {
  id: number;
  typeDocument: string | null;
  url: string | null;
}

export const listerDossiersKyc = () =>
  appelApi<DossierKyc[]>("/support/kyc/pending");

export const listerDocumentsKyc = (id: number) =>
  appelApi<DocumentKyc[]>(`/support/kyc/${id}/documents`);

export const validerDossierKyc = (id: number) =>
  appelApi<DossierKyc>(`/support/kyc/${id}/validate`, { method: "POST" });

export const rejeterDossierKyc = (id: number, motif: string) =>
  appelApi<DossierKyc>(`/support/kyc/${id}/reject`, {
    method: "POST",
    body: JSON.stringify({ motif: motif.trim() }),
  });
