package com.SecBank.pro.Conrollers.Clients;

import com.SecBank.pro.Dtos.ChangePasswordRequestDTO;
import com.SecBank.pro.Dtos.ModifierProfilRequest;
import com.SecBank.pro.Dtos.ProfilClientResponse;
import com.SecBank.pro.Services.Clients.ClientService;
import com.SecBank.pro.Services.Clients.PhotoProfilService;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
public class ClientProfileController {

    private final ClientService clientService;
    private final PhotoProfilService photoProfilService;

    public ClientProfileController(
            ClientService clientService,
            PhotoProfilService photoProfilService
    ) {
        this.clientService = clientService;
        this.photoProfilService = photoProfilService;
    }

    @GetMapping("/api/client/profile")
    public ResponseEntity<ProfilClientResponse> monProfil(Authentication authentication) {
        return ResponseEntity.ok(
                ProfilClientResponse.depuis(
                        clientService.consulterProfil(authentication.getName())
                )
        );
    }

    @PutMapping("/api/client/profile")
    public ResponseEntity<ProfilClientResponse> modifierMonProfil(
            @RequestBody ModifierProfilRequest requete,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                ProfilClientResponse.depuis(
                        clientService.modifierProfil(authentication.getName(), requete)
                )
        );
    }

    @PostMapping(
            value = "/api/client/profile/photo",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<ProfilClientResponse> envoyerPhoto(
            @RequestParam("photo") MultipartFile photo,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                ProfilClientResponse.depuis(
                        photoProfilService.enregistrer(authentication.getName(), photo)
                )
        );
    }

    @GetMapping("/api/client/profile/photo")
    public ResponseEntity<Resource> obtenirPhoto(Authentication authentication) {
        PhotoProfilService.PhotoRecuperee photo =
                photoProfilService.charger(authentication.getName());

        return ResponseEntity.ok()
                .contentType(photo.mediaType())
                .cacheControl(CacheControl.noStore())
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline")
                .body(photo.contenu());
    }

    @PostMapping("/api/client/change-password")
    public ResponseEntity<Map<String, String>> changerMotDePasse(
            @RequestBody ChangePasswordRequestDTO requete,
            Authentication authentication
    ) {
        clientService.changerMotDePasse(authentication.getName(), requete);
        return ResponseEntity.ok(Map.of("message", "Mot de passe modifié"));
    }
}