import { appelApi } from "@/lib/client-api";
import type { UtilisateurAdmin } from "@/services/adminUserService";

/** Profil du compte administrateur connecté : GET /api/admin/profil. */
export function recupererMonProfil(): Promise<UtilisateurAdmin> {
  return appelApi<UtilisateurAdmin>("/admin/profil");
}

/** Change le mot de passe du compte connecté après vérification de l'ancien. */
export function changerMonMotDePasse(
  motDePasseActuel: string,
  nouveauMotDePasse: string
): Promise<void> {
  return appelApi<{ message: string }>("/admin/profil/mot-de-passe", {
    method: "POST",
    body: JSON.stringify({ motDePasseActuel, nouveauMotDePasse }),
  }).then(() => undefined);
}
