"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  obtenirDashboard,
  obtenirMesComptes,
  obtenirMesTransactions,
  obtenirTransactionsDuCompte,
  obtenirMonProfil,
  obtenirMesReclamations,
  obtenirReclamation,
  creerReclamation,
  obtenirMesBeneficiaires,
  creerBeneficiaire,
  supprimerBeneficiaire,
  effectuerVirement,
  creerTicket,
  type CreerReclamationPayload,
  type CreerBeneficiairePayload,
  type EffectuerVirementPayload,
  creerDemandeCredit,
  obtenirMesDemandesCredit,
  type CreerDemandeCreditPayload,
  obtenirReclamationsSupport,
  obtenirReclamationSupport,
  repondreReclamationSupport,
  changerStatutReclamationSupport,
  type RepondreReclamationPayload,
  type ChangerStatutReclamationPayload,
  televerserPhotoProfil,
  type ProfilClient,
} from "@/services/api";

/** Tableau de bord complet (comptes + virements + réclamations). */
export function useDashboardClient() {
  return useQuery({
    queryKey: ["client", "dashboard"],
    queryFn: obtenirDashboard,
  });
}

/** Liste des comptes du client connecté. */
export function useComptes() {
  return useQuery({
    queryKey: ["client", "comptes"],
    queryFn: obtenirMesComptes,
  });
}

/** Transactions de tous les comptes du client, 5 premières pour le dashboard. */
export function useTransactionsClient(params?: {
  compteId?: number;
  page?: number;
  size?: number;
}) {
  return useQuery({
    queryKey: ["client", "transactions", params],
    queryFn: () => obtenirMesTransactions(params),
  });
}

/** Transactions d'un compte précis. */
export function useTransactionsDuCompte(
  compteId: number,
  params?: { page?: number; size?: number }
) {
  return useQuery({
    queryKey: ["client", "comptes", compteId, "transactions", params],
    queryFn: () => obtenirTransactionsDuCompte(compteId, params),
    enabled: compteId > 0,
  });
}

/** Profil du client connecté. */
export function useProfilClient() {
  return useQuery({
    queryKey: ["client", "profil"],
    queryFn: obtenirMonProfil,
  });
}

/** Mutation : téléverser la photo de profil, met à jour le cache du profil. */
export function useTeleverserPhotoProfil() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (photo: File) => televerserPhotoProfil(photo),

    onSuccess: (profil: ProfilClient) => {
      queryClient.setQueryData(["client", "profil"], profil);
    },
  });
}

/** Liste de toutes les réclamations du client connecté. */
export function useReclamations() {
  return useQuery({
    queryKey: ["client", "reclamations"],
    queryFn: obtenirMesReclamations,
  });
}

/** Détail d'une réclamation. */
export function useReclamation(id: number) {
  return useQuery({
    queryKey: ["client", "reclamations", id],
    queryFn: () => obtenirReclamation(id),
    enabled: id > 0,
  });
}

/** Mutation : créer une réclamation, invalide le cache liste. */
export function useCreerReclamation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreerReclamationPayload) => creerReclamation(payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["client", "reclamations"] }),
        queryClient.invalidateQueries({ queryKey: ["client", "dashboard"] }),
      ]);
    },
  });
}

/** Liste des bénéficiaires du client connecté. */
export function useBeneficiaires() {
  return useQuery({
    queryKey: ["client", "beneficiaires"],
    queryFn: obtenirMesBeneficiaires,
  });
}

/** Mutation : ajouter un bénéficiaire, invalide le cache liste. */
export function useCreerBeneficiaire() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreerBeneficiairePayload) =>
      creerBeneficiaire(payload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["client", "beneficiaires"] }),
  });
}

/** Mutation : effectuer un virement, invalide soldes et opérations. */
export function useEffectuerVirement() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: EffectuerVirementPayload) =>
      effectuerVirement(payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["client", "comptes"] }),
        queryClient.invalidateQueries({ queryKey: ["client", "dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["client", "transactions"] }),
      ]);
    },
  });
}

/** Mutation : supprimer un bénéficiaire, invalide le cache liste. */
export function useSupprimerBeneficiaire() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => supprimerBeneficiaire(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["client", "beneficiaires"] }),
  });
}

/** Mutation : créer une demande de crédit, invalide le cache liste. */
export function useCreerDemandeCredit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreerDemandeCreditPayload) =>
      creerDemandeCredit(payload),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ["client", "demandes-credit"],
      }),
  });
}

/** Liste des demandes de crédit du client connecté. */
export function useDemandesCredit() {
  return useQuery({
    queryKey: ["client", "demandes-credit"],
    queryFn: obtenirMesDemandesCredit,
  });
}

/** Liste des réclamations côté support. */
export function useReclamationsSupport() {
  return useQuery({
    queryKey: ["support", "reclamations"],
    queryFn: obtenirReclamationsSupport,
  });
}

/** Détail d'une réclamation côté support. */
export function useReclamationSupport(id: number) {
  return useQuery({
    queryKey: ["support", "reclamations", id],
    queryFn: () => obtenirReclamationSupport(id),
    enabled: id > 0,
  });
}

/** Mutation : répondre à une réclamation (support). */
export function useRepondreReclamationSupport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: RepondreReclamationPayload;
    }) => repondreReclamationSupport(id, payload),

    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["support", "reclamations"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["support", "reclamations", variables.id],
        }),
        queryClient.invalidateQueries({
          queryKey: ["client", "reclamations"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["client", "reclamations", variables.id],
        }),
      ]);
    },
  });
}

/** Mutation : changer le statut d'une réclamation (support). */
export function useChangerStatutReclamationSupport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: ChangerStatutReclamationPayload;
    }) => changerStatutReclamationSupport(id, payload),

    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["support", "reclamations"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["support", "reclamations", variables.id],
        }),
        queryClient.invalidateQueries({
          queryKey: ["client", "reclamations"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["client", "reclamations", variables.id],
        }),
      ]);
    },
  });
}
