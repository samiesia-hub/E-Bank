import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import PageKyc from "./page";
import * as service from "@/services/kycSupportService";

vi.mock("@/services/kycSupportService", () => ({
  listerDossiersKyc: vi.fn(),
  listerDocumentsKyc: vi.fn(),
  validerDossierKyc: vi.fn(),
  rejeterDossierKyc: vi.fn(),
}));

const dossier: service.DossierKyc = {
  id: 7, statut: "EN_ATTENTE", dateSoumission: null,
  clientId: 9, clientNom: "Sami", clientEmail: "sami@example.test",
};

function afficherPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}><PageKyc /></QueryClientProvider>);
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(service.listerDossiersKyc).mockResolvedValue([dossier]);
  vi.mocked(service.listerDocumentsKyc).mockResolvedValue([]);
});

describe("Dossiers KYC support", () => {
  it("affiche les pièces et ne crée pas de lien pour une adresse non sûre", async () => {
    const user = userEvent.setup();
    vi.mocked(service.listerDocumentsKyc).mockResolvedValue([
      { id: 1, typeDocument: "Identité", url: "https://example.test/identite.pdf" },
      { id: 2, typeDocument: "Autre", url: "javascript:alert(1)" },
    ]);
    afficherPage();
    await user.click(await screen.findByRole("button", { name: /Sami — dossier #7/ }));
    expect(await screen.findByRole("link", { name: /Identité/ })).toHaveAttribute("href", "https://example.test/identite.pdf");
    expect(screen.getByText("Autre — lien indisponible")).toBeInTheDocument();
  });

  it("retire un dossier de la file après validation réussie", async () => {
    const user = userEvent.setup();
    vi.mocked(service.validerDossierKyc).mockImplementation(async () => {
      vi.mocked(service.listerDossiersKyc).mockResolvedValue([]);
      return { ...dossier, statut: "VALIDE" };
    });
    afficherPage();
    await user.click(await screen.findByRole("button", { name: /Sami — dossier #7/ }));
    expect(await screen.findByText(/Aucune pièce disponible/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Valider" }));
    await waitFor(() => expect(service.validerDossierKyc).toHaveBeenCalledWith(7));
    expect(await screen.findByText("Aucun dossier KYC en attente.")).toBeInTheDocument();
  });

  it("exige un motif non blanc et affiche l'erreur si le refus échoue", async () => {
    const user = userEvent.setup();
    vi.mocked(service.rejeterDossierKyc).mockRejectedValue(new Error("Décision impossible"));
    afficherPage();
    await user.click(await screen.findByRole("button", { name: /Sami — dossier #7/ }));
    await user.click(screen.getByRole("button", { name: "Rejeter" }));
    const confirmer = screen.getByRole("button", { name: "Confirmer le refus" });
    await user.type(screen.getByLabelText(/Motif du refus/), "   ");
    expect(confirmer).toBeDisabled();
    expect(service.rejeterDossierKyc).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText(/Motif du refus/), "Pièce illisible");
    await user.click(confirmer);
    await waitFor(() => expect(service.rejeterDossierKyc).toHaveBeenCalledWith(7, "Pièce illisible"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Décision impossible");
    expect(screen.getByRole("button", { name: /Sami — dossier #7/ })).toBeInTheDocument();
  });
});
