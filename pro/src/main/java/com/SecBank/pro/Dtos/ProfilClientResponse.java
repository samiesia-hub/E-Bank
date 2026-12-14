package com.SecBank.pro.Dtos;

import com.SecBank.pro.Models.Cliens.Client;

public record ProfilClientResponse(
        Long id,
        String numeroClient,
        String nom,
        String email,
        String telephone,
        String adresse,
        boolean photoDisponible,
        String clientKycStatus
) {
    public static ProfilClientResponse depuis(Client client) {
        return new ProfilClientResponse(
                client.getId_Utilisateur(),
                client.getNumeroClient(),
                client.getNom(),
                client.getEmail(),
                client.getTelephone() == 0
                        ? null
                        : String.valueOf(client.getTelephone()),
                client.getAddress(),
                client.getPhotoProfil() != null
                        && !client.getPhotoProfil().isBlank(),
                client.getDossierKYC() == null
                        || client.getDossierKYC().getStatutKYC() == null
                        ? "UNVERIFIED"
                        : client.getDossierKYC().getStatutKYC().statutClient()
        );
    }
}