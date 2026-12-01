package com.SecBank.pro.Conrollers.Clients;

import com.SecBank.pro.Dtos.CreerDemandeCreditRequest;
import com.SecBank.pro.Dtos.DemandeCreditResponse;
import com.SecBank.pro.Exceptions.DonneeInvalideException;
import com.SecBank.pro.Services.Clients.DemandeCreditService;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@AllArgsConstructor
@RequestMapping("/api/client/demandes-credit")
public class DemandeCreditController {

    private final DemandeCreditService demandeCreditService;

    @PostMapping
    public ResponseEntity<DemandeCreditResponse> creer(
            @RequestBody CreerDemandeCreditRequest requete,
            Authentication authentication
    ) {
        if (requete == null) {
            throw new DonneeInvalideException(
                    "Les informations de la demande sont obligatoires"
            );
        }

        return ResponseEntity.status(HttpStatus.CREATED).body(
                DemandeCreditResponse.depuis(
                        demandeCreditService.creerDemande(
                                authentication.getName(),
                                requete.montant(),
                                requete.dureeMois(),
                                requete.motif()
                        )
                )
        );
    }

    @GetMapping
    public ResponseEntity<List<DemandeCreditResponse>> mesDemandes(
            Authentication authentication
    ) {
        List<DemandeCreditResponse> demandes = demandeCreditService
                .listerMesDemandes(authentication.getName())
                .stream()
                .map(DemandeCreditResponse::depuis)
                .toList();

        return ResponseEntity.ok(demandes);
    }
}