package com.SecBank.pro.Dtos;

import com.SecBank.pro.Models.Cliens.Reclamation;
import com.SecBank.pro.Models.Cliens.ResponseReclamation;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Date;
import java.util.List;

public record ReclamationResponse(
        Long id,
        String objet,
        String message,
        String statut,
        LocalDateTime dateCreation,
        LocalDateTime dateMiseAJour,
        String clientEmail,
        List<Reponse> reponses
) {
    public record Reponse(
            Long id,
            String contenu,
            LocalDateTime date
    ) {
    }

    public static ReclamationResponse depuis(Reclamation reclamation) {
        Date miseAJour = reclamation.getDateMiseAJour() != null
                ? reclamation.getDateMiseAJour()
                : reclamation.getDateCreation();

        List<Reponse> reponses = reclamation.getResponseReclamations() == null
                ? List.of()
                : reclamation.getResponseReclamations()
                .stream()
                .map(ReclamationResponse::reponseDepuis)
                .toList();

        return new ReclamationResponse(
                reclamation.getId(),
                reclamation.getObjet(),
                reclamation.getDesciprtion(),
                reclamation.getStatus() == null
                        ? null
                        : reclamation.getStatus().name(),
                enLocalDateTime(reclamation.getDateCreation()),
                enLocalDateTime(miseAJour),
                reclamation.getClient() == null
                        ? null
                        : reclamation.getClient().getEmail(),
                reponses
        );
    }

    private static Reponse reponseDepuis(ResponseReclamation reponse) {
        return new Reponse(
                reponse.getId(),
                reponse.getContenu(),
                enLocalDateTime(reponse.getDatResponse())
        );
    }

    private static LocalDateTime enLocalDateTime(Date date) {
        return date == null
                ? null
                : date.toInstant()
                .atZone(ZoneId.systemDefault())
                .toLocalDateTime();
    }
}