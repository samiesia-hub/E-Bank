package com.SecBank.pro.Dtos.Clients;

import jakarta.validation.constraints.Email;

import java.time.LocalDate;

public record ClientModificationRequest(
        String nom,
        @Email String email,
        String cin,
        Integer telephone,
        String adresse,
        LocalDate dateNaissance
) {
}