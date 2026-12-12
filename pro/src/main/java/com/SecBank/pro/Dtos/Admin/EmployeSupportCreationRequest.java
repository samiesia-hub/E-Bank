package com.SecBank.pro.Dtos.Admin;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Données de création d'un employé du support par un administrateur. */
public record EmployeSupportCreationRequest(

        @NotBlank
        String nom,

        @NotBlank
        @Email
        String email,

        @NotBlank
        @Size(min = 12, max = 72)
        String motDePasse
) {
}
