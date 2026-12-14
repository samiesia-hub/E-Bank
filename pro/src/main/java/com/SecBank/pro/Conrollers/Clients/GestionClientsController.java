package com.SecBank.pro.Conrollers.Clients;
import com.SecBank.pro.Dtos.Clients.ClientCreationRequest;
import com.SecBank.pro.Dtos.Clients.ClientModificationRequest;
import com.SecBank.pro.Dtos.Clients.ClientResponse;
import com.SecBank.pro.Services.Clients.GestionClientsService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/gestion-clients")
@RequiredArgsConstructor
public class GestionClientsController {

    private final GestionClientsService gestionClientsService;

    @GetMapping
    public Page<ClientResponse> lister(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        return gestionClientsService.lister(page, size);
    }

    @GetMapping("/{id}")
    public ClientResponse details(@PathVariable Long id) {
        return gestionClientsService.details(id);
    }

    @PostMapping
    public ResponseEntity<ClientResponse> ajouter(
            @Valid @RequestBody ClientCreationRequest request,
            Authentication authentication) {

        ClientResponse client = gestionClientsService.ajouter(
                request, authentication.getName());

        return ResponseEntity.status(HttpStatus.CREATED).body(client);
    }

    @PutMapping("/{id}")
    public ClientResponse modifier(
            @PathVariable Long id,
            @RequestBody ClientModificationRequest request,
            Authentication authentication) {

        return gestionClientsService.modifier(
                id, request, authentication.getName());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> supprimer(
            @PathVariable Long id,
            Authentication authentication) {

        gestionClientsService.supprimer(id, authentication.getName());

        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/reactiver")
    public ClientResponse reactiver(
            @PathVariable Long id,
            Authentication authentication) {

        return gestionClientsService.reactiver(
                id, authentication.getName());
    }
}