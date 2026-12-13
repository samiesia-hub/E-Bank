package com.SecBank.pro.Services.Clients;

import com.SecBank.pro.Dtos.Clients.ClientCreationRequest;
import com.SecBank.pro.Dtos.Clients.ClientModificationRequest;
import com.SecBank.pro.Dtos.Clients.ClientResponse;
import com.SecBank.pro.Models.Cliens.Client;
import com.SecBank.pro.Models.Enums.Role;
import com.SecBank.pro.Models.Utilisateur;
import com.SecBank.pro.Repositories.Client.ClientRepo;
import com.SecBank.pro.Repositories.UserRepo;
import com.SecBank.pro.Services.Admin.AuditService;
import com.SecBank.pro.Services.RefreshTokenService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.time.ZoneId;
import java.util.Date;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class GestionClientsServiceImpl implements GestionClientsService {

    private final ClientRepo clientRepo;
    private final UserRepo userRepo;
    private final PasswordEncoder passwordEncoder;
    private final RefreshTokenService refreshTokenService;
    private final AuditService auditService;

    @Override
    @Transactional(readOnly = true)
    public Page<ClientResponse> lister(int page, int size) {
        int pageValide = Math.max(page, 0);
        int tailleValide = Math.min(Math.max(size, 1), 100);

        return clientRepo.findAll(PageRequest.of(pageValide, tailleValide))
                .map(ClientResponse::depuis);
    }

    @Override
    @Transactional(readOnly = true)
    public ClientResponse details(Long id) {
        return ClientResponse.depuis(trouverClient(id));
    }

    @Override
    @Transactional
    public ClientResponse ajouter(ClientCreationRequest request, String auteur) {

        if (userRepo.findByEmail(request.email()).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Cet email est déjà utilisé");
        }

        if (userRepo.findUtilisateurByCin(request.cin()).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Ce CIN est déjà utilisé"
            );
        }

        verifierMotDePasse(request.motDePasse());

        Client client = new Client();

        client.setNom(request.nom().trim());
        client.setEmail(request.email().trim().toLowerCase());
        client.setUsername(request.email().trim().toLowerCase());
        client.setPassword(passwordEncoder.encode(request.motDePasse()));
        client.setCIN(request.cin().trim());
        client.setTelephone(request.telephone());
        client.setAddress(request.adresse());
        client.setRole(Role.CLIENT);
        client.setActif(true);

        client.setNumeroClient(
                "CLI-" + UUID.randomUUID()
                        .toString()
                        .substring(0, 8)
                        .toUpperCase()
        );

        if (request.dateNaissance() != null) {
            client.setDateNaissance(Date.from(
                    request.dateNaissance()
                            .atStartOfDay(ZoneId.systemDefault())
                            .toInstant()
            ));
        }

        Client sauvegarde = clientRepo.save(client);

        journaliser(auteur, "CLIENT_AJOUTE",
                "Client #" + sauvegarde.getId_Utilisateur());

        return ClientResponse.depuis(sauvegarde);
    }

    @Override
    @Transactional
    public ClientResponse modifier(
            Long id,
            ClientModificationRequest request,
            String auteur) {

        Client client = trouverClient(id);

        if (request == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Données obligatoires");
        }

        if (request.nom() != null) {
            if (request.nom().isBlank()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Le nom est obligatoire");
            }
            client.setNom(request.nom().trim());
        }

        if (request.email() != null) {
            String email = request.email().trim().toLowerCase();

            userRepo.findByEmail(email).ifPresent(existant -> {
                if (!existant.getId_Utilisateur()
                        .equals(client.getId_Utilisateur())) {
                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT, "Cet email est déjà utilisé");
                }
            });

            client.setEmail(email);
            client.setUsername(email);
        }

        if (request.cin() != null) {
            if (request.cin().isBlank()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Le CIN est obligatoire");
            }

            if (!request.cin().equals(client.getCIN())
                    && userRepo.findUtilisateurByCin(request.cin()).isPresent()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT, "Ce CIN est déjà utilisé");
            }

            client.setCIN(request.cin().trim());
        }

        if (request.telephone() != null) {
            client.setTelephone(request.telephone());
        }

        if (request.adresse() != null) {
            client.setAddress(request.adresse().trim());
        }

        if (request.dateNaissance() != null) {
            client.setDateNaissance(Date.from(
                    request.dateNaissance()
                            .atStartOfDay(ZoneId.systemDefault())
                            .toInstant()
            ));
        }

        Client sauvegarde = clientRepo.save(client);

        journaliser(auteur, "CLIENT_MODIFIE",
                "Client #" + id);

        return ClientResponse.depuis(sauvegarde);
    }

    @Override
    @Transactional
    public void supprimer(Long id, String auteur) {
        Client client = trouverClient(id);

        if (!client.isActif()) {
            return;
        }

        client.setActif(false);
        clientRepo.save(client);

        refreshTokenService.revokeAllByUser(client);

        journaliser(auteur, "CLIENT_DESACTIVE",
                "Client #" + id);
    }

    @Override
    @Transactional
    public ClientResponse reactiver(Long id, String auteur) {
        Client client = trouverClient(id);

        client.setActif(true);
        clientRepo.save(client);

        journaliser(auteur, "CLIENT_REACTIVE",
                "Client #" + id);

        return ClientResponse.depuis(client);
    }

    private Client trouverClient(Long id) {
        return clientRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Client introuvable"));
    }

    private void verifierMotDePasse(String motDePasse) {
        boolean valide = motDePasse.length() >= 12
                && motDePasse.getBytes(StandardCharsets.UTF_8).length <= 72
                && motDePasse.chars().anyMatch(Character::isUpperCase)
                && motDePasse.chars().anyMatch(Character::isLowerCase)
                && motDePasse.chars().anyMatch(Character::isDigit);

        if (!valide) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Le mot de passe doit contenir au moins 12 caractères, "
                            + "une majuscule, une minuscule et un chiffre");
        }
    }

    private void journaliser(String emailAuteur, String action, String details) {
        Utilisateur auteur = userRepo.findByEmail(emailAuteur).orElse(null);
        auditService.journaliser(action, auteur, details);
    }
}