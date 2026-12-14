package com.SecBank.pro.Dtos.Clients;

import com.SecBank.pro.Models.Cliens.Client;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;

public record ClientResponse(
        Long id,
        String numeroClient,
        String nom,
        String email,
        String cin,
        Integer telephone,
        String adresse,
        LocalDate dateNaissance,
        boolean actif,
        LocalDateTime dateCreation
) {
    public static ClientResponse depuis(Client client) {
        LocalDate naissance = client.getDateNaissance() == null
                ? null
                : client.getDateNaissance().toInstant()
                  .atZone(ZoneId.systemDefault())
                  .toLocalDate();

        return new ClientResponse(
                client.getId_Utilisateur(),
                client.getNumeroClient(),
                client.getNom(),
                client.getEmail(),
                client.getCIN(),
                client.getTelephone(),
                client.getAddress(),
                naissance,
                client.isActif(),
                client.getDateCreation()
        );
    }
}