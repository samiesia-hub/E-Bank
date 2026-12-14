import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import MiseEnPageSupport from "./layout";

describe("Navigation support", () => {
  it("propose les six destinations sur bureau et mobile", () => {
    render(<MiseEnPageSupport><p>Contenu</p></MiseEnPageSupport>);
    for (const nom of ["Navigation support bureau", "Navigation support mobile"]) {
      const nav = within(screen.getByRole("navigation", { name: nom }));
      for (const [texte, href] of [
        ["Tous les tickets", "/tickets?vue=tous"], ["Mes tickets", "/tickets?vue=mes"],
        ["Non assignés", "/tickets?vue=sans"], ["Suivis en retard", "/tickets?vue=retard"],
        ["Dossiers KYC", "/kyc"], ["Modèles de réponse", "/modeles-reponse"],
      ]) expect(nav.getByRole("link", { name: texte })).toHaveAttribute("href", href);
    }
  });
});
