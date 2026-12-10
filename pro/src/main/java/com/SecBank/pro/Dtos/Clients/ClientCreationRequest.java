package com.SecBank.pro.Dtos.Clients;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record ClientCreationRequest(

        @NotBlank
        String nom,

        @NotBlank
        @Email
        String email,

        @NotBlank
        @Size(min = 12, max = 72)
        String motDePasse,

        @NotBlank
        String cin,

        @NotNull
        Integer telephone,

        String adresse,

        LocalDate dateNaissance
) {
}