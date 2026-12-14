import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import PageTickets from "./page";
import { changerStatutTicket, obtenirMesTickets, obtenirTickets, prendreTicket } from "@/services/supportService";
import type { TicketSupportApi } from "@/services/supportService";

const navigation = vi.hoisted(() => ({ vue: "" }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(navigation.vue) }));

vi.mock("@/services/supportService", () => ({
  obtenirTickets: vi.fn(),
  obtenirMesTickets: vi.fn(),
  prendreTicket: vi.fn(),
  changerStatutTicket: vi.fn(),
}));

const ticket = (id: number, statut: TicketSupportApi["statut"], priorite: TicketSupportApi["priorite"]): TicketSupportApi => ({
  id, statut, priorite, objet: `Demande ${id}`, description: "Détail",
  dateOuverture: null, dateFermeture: null, clientEmail: "client@example.test", agentEmail: null, reponses: [],
});

function afficherPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}><PageTickets /></QueryClientProvider>);
}

beforeEach(() => { vi.resetAllMocks(); navigation.vue = ""; });

describe("Tickets support", () => {
  it("applique chaque vue de navigation et suit les changements d’URL", async () => {
    const ouvert = ticket(1, "OUVERT", "HAUTE");
    const mien = { ...ticket(2, "EN_TRAITEMENT", "BASSE"), agentEmail: "agent@example.test" };
    const clos = ticket(3, "FERME", "BASSE");
    const retard = { ...ticket(4, "EN_ATTENTE_CLIENT", "MOYENNE"), agentEmail: "autre@example.test", dateSuivi: "2000-01-01T00:00:00Z" };
    vi.mocked(obtenirTickets).mockResolvedValue([ouvert, mien, clos, retard]);
    vi.mocked(obtenirMesTickets).mockResolvedValue([mien]);
    navigation.vue = "vue=tous";
    const result = afficherPage();
    expect(await screen.findByText(/Demande 3/)).toBeInTheDocument();
    navigation.vue = "vue=mes";
    result.rerender(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><PageTickets /></QueryClientProvider>);
    expect(await screen.findByText(/Demande 2/)).toBeInTheDocument();
    expect(screen.queryByText(/Demande 1/)).not.toBeInTheDocument();
    navigation.vue = "vue=sans";
    result.rerender(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><PageTickets /></QueryClientProvider>);
    expect(await screen.findByText(/Demande 1/)).toBeInTheDocument();
    expect(screen.queryByText(/Demande 2/)).not.toBeInTheDocument();
    navigation.vue = "vue=retard";
    result.rerender(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><PageTickets /></QueryClientProvider>);
    expect(await screen.findByText(/Demande 4/)).toBeInTheDocument();
    expect(screen.queryByText(/Demande 1/)).not.toBeInTheDocument();
  });

  it("filtre les tickets par statut et priorité", async () => {
    vi.mocked(obtenirTickets).mockResolvedValue([
      ticket(1, "OUVERT", "HAUTE"), ticket(2, "EN_TRAITEMENT", "BASSE"), ticket(3, "FERME", "HAUTE"),
    ]);
    const user = userEvent.setup();
    afficherPage();
    expect(await screen.findByText(/Demande 1/)).toBeInTheDocument();
    expect(screen.queryByText(/Demande 3/)).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Statut"), "FERME");
    await user.selectOptions(screen.getByLabelText("Priorité"), "HAUTE");
    expect(screen.getByText(/Demande 3/)).toBeInTheDocument();
    expect(screen.queryByText(/Demande 1/)).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Priorité"), "BASSE");
    expect(screen.getByText(/Aucun ticket ne correspond/)).toBeInTheDocument();
  });

  it("prend, résout et clôture un ticket puis actualise la file", async () => {
    let courant = ticket(1, "OUVERT", "HAUTE");
    vi.mocked(obtenirTickets).mockImplementation(async () => [courant]);
    vi.mocked(prendreTicket).mockImplementation(async () => { courant = { ...courant, statut: "EN_TRAITEMENT" }; return courant; });
    vi.mocked(changerStatutTicket).mockImplementation(async (_id, statut) => { courant = { ...courant, statut }; return courant; });
    const user = userEvent.setup();
    afficherPage();
    await user.click(await screen.findByRole("button", { name: "Prendre en charge" }));
    expect(prendreTicket).toHaveBeenCalledWith(1);
    await user.click(await screen.findByRole("button", { name: "Résoudre" }));
    expect(changerStatutTicket).toHaveBeenCalledWith(1, "RESOLU");
    await user.click(await screen.findByRole("button", { name: "Clôturer" }));
    expect(changerStatutTicket).toHaveBeenCalledWith(1, "FERME");
    await waitFor(() => expect(screen.queryByText(/Demande 1/)).not.toBeInTheDocument());
  });

  it("permet de demander un retour au client avant la résolution", async () => {
    let courant = ticket(4, "EN_TRAITEMENT", "MOYENNE");
    vi.mocked(obtenirTickets).mockImplementation(async () => [courant]);
    vi.mocked(changerStatutTicket).mockImplementation(async (_id, statut) => { courant = { ...courant, statut }; return courant; });
    const user = userEvent.setup();
    afficherPage();
    await user.click(await screen.findByRole("button", { name: "En attente du client" }));
    expect(changerStatutTicket).toHaveBeenCalledWith(4, "EN_ATTENTE_CLIENT");
    expect(await screen.findByRole("button", { name: "Résoudre" })).toBeInTheDocument();
  });

  it("résume la file et recherche par numéro, description ou coordonnées client", async () => {
    const urgent = { ...ticket(12, "OUVERT", "CRITIQUE"), clientEmail: "urgent@example.test" };
    const waiting = { ...ticket(24, "EN_ATTENTE_CLIENT", "BASSE"), clientEmail: "waiting@example.test" };
    vi.mocked(obtenirTickets).mockResolvedValue([waiting, urgent]);
    const user = userEvent.setup();
    afficherPage();

    expect(await screen.findByRole("region", { name: "Résumé des tickets" })).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: /#12/ })).toBeInTheDocument();
    expect(screen.getByText("Priorité élevée")).toBeInTheDocument();
    expect(screen.getAllByRole("link").filter((link) => link.getAttribute("href")?.startsWith("/tickets/"))[0]).toHaveAttribute("href", "/tickets/12");

    await user.type(screen.getByLabelText("Rechercher"), "waiting@example.test");
    expect(screen.getByRole("link", { name: /#24/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /#12/ })).not.toBeInTheDocument();
    expect(screen.getByText("1 ticket affiché sur 2")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Effacer les filtres" }));
    expect(screen.getByRole("link", { name: /#12/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /#24/ })).toBeInTheDocument();
  });

  it("filtre les tickets selon leur affectation", async () => {
    const nonAssigne = ticket(1, "OUVERT", "HAUTE");
    const mien = { ...ticket(2, "EN_TRAITEMENT", "BASSE"), agentEmail: "agent@example.test" };
    const autre = { ...ticket(3, "EN_TRAITEMENT", "BASSE"), agentEmail: "autre@example.test" };
    vi.mocked(obtenirTickets).mockResolvedValue([nonAssigne, mien, autre]);
    vi.mocked(obtenirMesTickets).mockResolvedValue([mien]);
    const user = userEvent.setup();
    afficherPage();
    await screen.findByText(/Demande 1/);
    await user.selectOptions(screen.getByLabelText("Affectation"), "SANS");
    expect(screen.getByText(/Demande 1/)).toBeInTheDocument();
    expect(screen.queryByText(/Demande 2/)).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Affectation"), "MES");
    expect(await screen.findByText(/Demande 2/)).toBeInTheDocument();
    expect(screen.queryByText(/Demande 3/)).not.toBeInTheDocument();
  });

  it("filtre les suivis en retard", async () => {
    vi.mocked(obtenirTickets).mockResolvedValue([
      { ...ticket(1, "OUVERT", "HAUTE"), dateSuivi: "2000-01-01T00:00:00Z" },
      { ...ticket(2, "OUVERT", "BASSE"), dateSuivi: "2999-01-01T00:00:00Z" }, ticket(3, "OUVERT", "BASSE")
    ]);
    const user = userEvent.setup(); afficherPage(); await screen.findByText(/Demande 1/);
    await user.click(screen.getByLabelText("Suivis en retard"));
    expect(screen.getByText(/Demande 1/)).toBeInTheDocument();
    expect(screen.getByText("En retard")).toBeInTheDocument();
    expect(screen.queryByText(/Demande 2/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Demande 3/)).not.toBeInTheDocument();
  });

  it("affiche une erreur sans prétendre que l'action a réussi", async () => {
    vi.mocked(obtenirTickets).mockResolvedValue([ticket(1, "OUVERT", "HAUTE")]);
    vi.mocked(prendreTicket).mockRejectedValue(new Error("Action impossible"));
    const user = userEvent.setup();
    afficherPage();
    await user.click(await screen.findByRole("button", { name: "Prendre en charge" }));
    expect(within(await screen.findByRole("alert")).getByText("Action impossible")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Prendre en charge" })).toBeInTheDocument();
  });
});
