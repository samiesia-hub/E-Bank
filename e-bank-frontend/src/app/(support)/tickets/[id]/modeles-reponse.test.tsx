import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ModelesReponse } from "./modeles-reponse";
import { creerModele, modifierModele, obtenirModeles, supprimerModele, type ModeleReponse } from "@/services/supportService";

vi.mock("@/services/supportService", () => ({ obtenirModeles: vi.fn(), creerModele: vi.fn(), modifierModele: vi.fn(), supprimerModele: vi.fn() }));
beforeEach(() => { vi.resetAllMocks(); vi.restoreAllMocks(); localStorage.clear(); });
function afficher(appliquer = vi.fn()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(<QueryClientProvider client={client}><ModelesReponse appliquer={appliquer} /></QueryClientProvider>);
  return appliquer;
}

describe("Modèles partagés", () => {
  it("crée, recharge, modifie, utilise et supprime un modèle partagé", async () => {
    let modeles: ModeleReponse[] = [];
    vi.mocked(obtenirModeles).mockImplementation(async () => modeles);
    vi.mocked(creerModele).mockImplementation(async (nom, texte) => {
      const modele = { id: 1, nom, texte, version: 0 }; modeles = [modele]; return modele;
    });
    vi.mocked(modifierModele).mockImplementation(async (modele) => {
      const resultat = { ...modele, version: 1 }; modeles = [resultat]; return resultat;
    });
    vi.mocked(supprimerModele).mockImplementation(async () => { modeles = []; });
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const user = userEvent.setup(); const appliquer = afficher();
    await screen.findByRole("option", { name: "Nouveau modèle" });
    await user.type(screen.getByLabelText("Nom du modèle"), "Accueil");
    await user.type(screen.getByLabelText("Texte du modèle"), "Bonjour");
    await user.click(screen.getByRole("button", { name: "Enregistrer le modèle" }));
    await waitFor(() => expect(creerModele).toHaveBeenCalledWith("Accueil", "Bonjour"));
    await screen.findByRole("option", { name: "Accueil" });
    await user.type(screen.getByLabelText("Texte du modèle"), " Sami");
    await user.click(screen.getByRole("button", { name: "Enregistrer le modèle" }));
    await waitFor(() => expect(modifierModele).toHaveBeenCalledWith({ id: 1, nom: "Accueil", texte: "Bonjour Sami", version: 0 }));
    await user.click(screen.getByRole("button", { name: "Utiliser dans la réponse" }));
    expect(appliquer).toHaveBeenCalledWith("Bonjour Sami");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("enregistré"));
    await user.click(screen.getByRole("button", { name: "Supprimer le modèle" }));
    await waitFor(() => expect(supprimerModele).toHaveBeenCalledWith({ id: 1, nom: "Accueil", texte: "Bonjour Sami", version: 1 }));
    await waitFor(() => expect(screen.queryByRole("option", { name: "Accueil" })).not.toBeInTheDocument());
  });

  it("copie un ancien modèle sans supprimer la donnée locale", async () => {
    const ancien = JSON.stringify([{ nom: "Ancien", texte: "Message local" }]);
    localStorage.setItem("orabank-modeles-reponse", ancien);
    vi.mocked(obtenirModeles).mockResolvedValue([]);
    vi.mocked(creerModele).mockResolvedValue({ id: 8, nom: "Ancien", texte: "Message local", version: 0 });
    const user = userEvent.setup(); afficher();
    await screen.findByRole("option", { name: "Ancien" });
    await user.selectOptions(screen.getByLabelText("Copier un ancien modèle local"), "0");
    await user.click(screen.getByRole("button", { name: "Enregistrer le modèle" }));
    await waitFor(() => expect(creerModele).toHaveBeenCalledWith("Ancien", "Message local"));
    expect(localStorage.getItem("orabank-modeles-reponse")).toBe(ancien);
  });

  it("conserve le brouillon en cas de conflit et permet de recharger", async () => {
    vi.mocked(obtenirModeles).mockResolvedValue([{ id: 2, nom: "Accueil", texte: "Ancien", version: 0 }]);
    vi.mocked(modifierModele).mockRejectedValue(new Error("Le modèle a changé"));
    const user = userEvent.setup(); afficher();
    await screen.findByRole("option", { name: "Accueil" });
    await user.selectOptions(screen.getByLabelText("Modèle partagé"), "2");
    await user.clear(screen.getByLabelText("Texte du modèle"));
    await user.type(screen.getByLabelText("Texte du modèle"), "Mon brouillon");
    await user.click(screen.getByRole("button", { name: "Enregistrer le modèle" }));
    expect(await screen.findByText("Le modèle a changé")).toBeInTheDocument();
    expect(screen.getByLabelText("Texte du modèle")).toHaveValue("Mon brouillon");
    await user.click(screen.getByRole("button", { name: "Recharger les modèles" }));
    await waitFor(() => expect(obtenirModeles).toHaveBeenCalledTimes(2));
  });

  it("affiche une erreur si le serveur refuse l'enregistrement", async () => {
    vi.mocked(obtenirModeles).mockResolvedValue([]);
    vi.mocked(creerModele).mockRejectedValue(new Error("Service indisponible"));
    const user = userEvent.setup(); afficher();
    await screen.findByRole("option", { name: "Nouveau modèle" });
    await user.type(screen.getByLabelText("Nom du modèle"), "A");
    await user.type(screen.getByLabelText("Texte du modèle"), "B");
    await user.click(screen.getByRole("button", { name: "Enregistrer le modèle" }));
    expect(await screen.findByText("Service indisponible")).toBeInTheDocument();
    expect(screen.queryByText("Modèle partagé enregistré.")).not.toBeInTheDocument();
  });
});
