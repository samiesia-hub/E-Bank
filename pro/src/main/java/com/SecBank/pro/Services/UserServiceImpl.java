package com.SecBank.pro.Services;

import com.SecBank.pro.Dtos.Admin.AdminUserDTO;
import com.SecBank.pro.Dtos.Admin.EmployeSupportCreationRequest;
import com.SecBank.pro.Dtos.ChangePasswordRequestDTO;
import com.SecBank.pro.Models.Admin.AgentSupport;
import com.SecBank.pro.Models.Enums.Role;
import com.SecBank.pro.Models.Utilisateur;
import com.SecBank.pro.Repositories.UserRepo;
import com.SecBank.pro.Services.Admin.AuditService;
import jakarta.persistence.criteria.Predicate;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Service
@AllArgsConstructor
public class UserServiceImpl implements UserService {

    /** Liste blanche : on ne trie jamais sur un champ sensible (ex. motDePasse). */
    private static final Set<String> CHAMPS_TRI =
            Set.of("id", "email", "nom", "role", "actif", "dateCreation");
    private static final int TAILLE_MAX = 100;

    private final UserRepo userRepository;
    private final RefreshTokenService refreshTokenService;
    private final AuditService auditService;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public Page<AdminUserDTO> lister(Role role, Boolean actif, int page, int taille,
                                     String tri, String direction, String adminEmail) {
        if (!CHAMPS_TRI.contains(tri)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Tri non autorisé. Champs possibles : " + CHAMPS_TRI);
        }
        boolean descendant = "desc".equalsIgnoreCase(direction);
        // Spring Data decoupe les noms de propriete sur "_" : le tri est donc pose
        // directement dans la specification, sur le champ reel de l'entite.
        String propriete = "id".equals(tri) ? "id_Utilisateur" : tri;
        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(taille, 1), TAILLE_MAX));

        Specification<Utilisateur> filtre = (root, query, cb) -> {
            List<Predicate> predicats = new ArrayList<>();
            if (role != null) {
                predicats.add(cb.equal(root.get("role"), role));
            }
            if (actif != null) {
                predicats.add(cb.equal(root.get("actif"), actif));
            }
            // La requete de comptage ne porte pas de tri.
            if (query != null && !Long.class.equals(query.getResultType())) {
                query.orderBy(descendant ? cb.desc(root.get(propriete)) : cb.asc(root.get(propriete)));
            }
            return cb.and(predicats.toArray(new Predicate[0]));
        };

        Page<AdminUserDTO> resultat = userRepository.findAll(filtre, pageable)
                .map(AdminUserDTO::depuis);

        journaliser(adminEmail, "UTILISATEURS_CONSULTES",
                "role=" + role + ", actif=" + actif + ", page=" + pageable.getPageNumber()
                        + ", taille=" + pageable.getPageSize());
        return resultat;
    }

    @Override
    @Transactional
    public AdminUserDTO creerEmployeSupport(EmployeSupportCreationRequest requete, String adminEmail) {
        String email = requete.email().trim().toLowerCase();

        if (userRepository.findByEmail(email).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Cet email est déjà utilisé");
        }
        verifierMotDePasse(requete.motDePasse());

        AgentSupport agent = new AgentSupport();
        agent.setNom(requete.nom().trim());
        agent.setEmail(email);
        agent.setUsername(email);
        agent.setPassword(passwordEncoder.encode(requete.motDePasse()));
        agent.setRole(Role.SUPPORT);
        agent.setActif(true);
        // L'entite Utilisateur stocke le telephone en int : pas de valeur connue ici.
        agent.setTelephone(0);

        Utilisateur sauvegarde = userRepository.save(agent);

        journaliser(adminEmail, "EMPLOYE_SUPPORT_CREE",
                "utilisateur#" + sauvegarde.getId_Utilisateur() + ", email=" + email);

        return AdminUserDTO.depuis(sauvegarde);
    }

    @Override
    @Transactional
    public AdminUserDTO details(Long id, String adminEmail) {
        Utilisateur utilisateur = trouver(id);
        journaliser(adminEmail, "UTILISATEUR_CONSULTE", "utilisateur#" + id);
        return AdminUserDTO.depuis(utilisateur);
    }

    @Override
    @Transactional
    public AdminUserDTO changerStatut(Long id, boolean actif, String motif, String adminEmail) {
        Utilisateur utilisateur = trouver(id);

        // Un admin ne peut pas se suspendre lui-meme : il reste toujours au moins
        // un administrateur actif.
        if (!actif && estMemeCompte(utilisateur, adminEmail)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Vous ne pouvez pas suspendre votre propre compte");
        }
        if (utilisateur.isActif() == actif) {
            return AdminUserDTO.depuis(utilisateur); // rien a changer
        }

        utilisateur.setActif(actif);
        userRepository.save(utilisateur);

        if (!actif) {
            // Empeche de rouvrir une session via un refresh token existant.
            refreshTokenService.revokeAllByUser(utilisateur);
        }

        journaliser(adminEmail,
                actif ? "UTILISATEUR_ACTIVE" : "UTILISATEUR_SUSPENDU",
                "utilisateur#" + id + ", email=" + utilisateur.getEmail()
                        + ", motif=" + (motif == null ? "" : motif));
        return AdminUserDTO.depuis(utilisateur);
    }

    @Override
    @Transactional
    public AdminUserDTO changerRole(Long id, Role nouveauRole, String adminEmail) {
        Utilisateur utilisateur = trouver(id);

        if (estMemeCompte(utilisateur, adminEmail)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Vous ne pouvez pas modifier votre propre rôle");
        }
        Role ancienRole = utilisateur.getRole();
        if (ancienRole == nouveauRole) {
            return AdminUserDTO.depuis(utilisateur); // rien a changer
        }

        utilisateur.setRole(nouveauRole);
        userRepository.save(utilisateur);

        journaliser(adminEmail, "ROLE_MODIFIE",
                "utilisateur#" + id + ", email=" + utilisateur.getEmail()
                        + ", " + ancienRole + " -> " + nouveauRole);
        return AdminUserDTO.depuis(utilisateur);
    }

    @Override
    @Transactional(readOnly = true)
    public AdminUserDTO monProfil(String adminEmail) {
        return AdminUserDTO.depuis(chargerParEmail(adminEmail));
    }

    @Override
    @Transactional
    public void changerMonMotDePasse(String adminEmail, ChangePasswordRequestDTO requete) {
        Utilisateur utilisateur = chargerParEmail(adminEmail);

        if (requete == null || estVide(requete.motDePasseActuel())
                || estVide(requete.nouveauMotDePasse())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Le mot de passe actuel et le nouveau mot de passe sont obligatoires");
        }
        // Comparaison d'empreintes BCrypt : les deux textes ne sont jamais egaux.
        if (!passwordEncoder.matches(requete.motDePasseActuel(), utilisateur.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mot de passe actuel incorrect");
        }
        verifierMotDePasse(requete.nouveauMotDePasse());

        utilisateur.setPassword(passwordEncoder.encode(requete.nouveauMotDePasse()));
        userRepository.save(utilisateur);

        journaliser(adminEmail, "MOT_DE_PASSE_MODIFIE", "compte administrateur");
    }

    // ------------------------------------------------------------------

    private Utilisateur chargerParEmail(String email) {
        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Aucun compte connecte");
        }
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Utilisateur introuvable"));
    }

    private static boolean estVide(String valeur) {
        return valeur == null || valeur.isBlank();
    }

    private Utilisateur trouver(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Utilisateur introuvable"));
    }

    /** Même règle que la création de client : 12 caractères, majuscule, minuscule, chiffre. */
    private static void verifierMotDePasse(String motDePasse) {
        boolean valide = motDePasse.length() >= 12
                && motDePasse.getBytes(StandardCharsets.UTF_8).length <= 72
                && motDePasse.chars().anyMatch(Character::isUpperCase)
                && motDePasse.chars().anyMatch(Character::isLowerCase)
                && motDePasse.chars().anyMatch(Character::isDigit);

        if (!valide) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Le mot de passe doit contenir au moins 12 caractères, "
                            + "une majuscule, une minuscule et un chiffre");
        }
    }

    private static boolean estMemeCompte(Utilisateur utilisateur, String adminEmail) {
        return adminEmail != null && adminEmail.equalsIgnoreCase(utilisateur.getEmail());
    }

    /**
     * Trace l'action dans le journal d'audit. L'auteur est retrouve par son email ;
     * s'il est inconnu l'entree est tout de meme ecrite, sans auteur.
     */
    private void journaliser(String adminEmail, String action, String details) {
        Utilisateur auteur = adminEmail == null
                ? null
                : userRepository.findByEmail(adminEmail).orElse(null);
        auditService.journaliser(action, auteur, details);
    }
}
