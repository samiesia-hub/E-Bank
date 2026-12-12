package com.SecBank.pro.Conrollers.Admin;

import com.SecBank.pro.Dtos.Admin.AdminUserDTO;
import com.SecBank.pro.Dtos.ChangePasswordRequestDTO;
import com.SecBank.pro.Services.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Parametres du compte administrateur connecte.
 * L'admin est identifie par l'email du token JWT, jamais par un parametre.
 * L'acces est restreint au role ADMIN par SecurityConfig (/api/admin/**).
 */
@RestController
@RequestMapping("/api/admin/profil")
@Tag(name = "Profil administrateur",
        description = "Informations et mot de passe du compte ADMIN connecté.")
public class AdminProfilController {

    private final UserService userService;

    public AdminProfilController(UserService userService) {
        this.userService = userService;
    }

    @Operation(summary = "Profil de l'administrateur connecté",
            description = "Renvoie id, email, nom, rôle, statut et date de création du compte.")
    @GetMapping
    public AdminUserDTO monProfil(Authentication authentication) {
        return userService.monProfil(authentication.getName());
    }

    @Operation(summary = "Changer son mot de passe",
            description = "L'ancien mot de passe est vérifié. Règle : 12 caractères minimum, "
                    + "une majuscule, une minuscule et un chiffre.")
    @PostMapping("/mot-de-passe")
    public ResponseEntity<Map<String, String>> changerMonMotDePasse(
            @RequestBody ChangePasswordRequestDTO requete,
            Authentication authentication) {

        userService.changerMonMotDePasse(authentication.getName(), requete);

        return ResponseEntity.ok(Map.of("message", "Mot de passe modifié"));
    }
}
