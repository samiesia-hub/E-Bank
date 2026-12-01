package com.SecBank.pro.Conrollers.Support;

import com.SecBank.pro.Dtos.ReclamationResponse;
import com.SecBank.pro.Models.Enums.StatusReclamation;
import com.SecBank.pro.Services.Clients.ReclamationService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/support/reclamations")
public class SupportReclamationController {

    private final ReclamationService reclamationService;

    public SupportReclamationController(
            ReclamationService reclamationService
    ) {
        this.reclamationService = reclamationService;
    }

    public record ReponseReclamationRequest(String contenu) {
    }

    public record ChangementStatutReclamationRequest(
            StatusReclamation statut
    ) {
    }

    @GetMapping
    public ResponseEntity<List<ReclamationResponse>>
    listerReclamations() {
        List<ReclamationResponse> reclamations = reclamationService
                .listerToutesReclamations()
                .stream()
                .map(ReclamationResponse::depuis)
                .toList();

        return ResponseEntity.ok(reclamations);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ReclamationResponse> detailReclamation(
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(
                ReclamationResponse.depuis(
                        reclamationService
                                .consulterReclamationSupport(id)
                )
        );
    }

    @PostMapping("/{id}/reponses")
    public ResponseEntity<ReclamationResponse> repondre(
            @PathVariable Long id,
            @RequestBody ReponseReclamationRequest requete
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                ReclamationResponse.depuis(
                        reclamationService.ajouterReponseSupport(
                                id,
                                requete == null ? null : requete.contenu()
                        )
                )
        );
    }

    @PatchMapping("/{id}/statut")
    public ResponseEntity<ReclamationResponse> changerStatut(
            @PathVariable Long id,
            @RequestBody ChangementStatutReclamationRequest requete
    ) {
        return ResponseEntity.ok(
                ReclamationResponse.depuis(
                        reclamationService.changerStatut(
                                id,
                                requete == null ? null : requete.statut()
                        )
                )
        );
    }
}