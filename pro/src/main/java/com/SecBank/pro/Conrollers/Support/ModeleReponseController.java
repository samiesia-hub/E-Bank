package com.SecBank.pro.Conrollers.Support;

import com.SecBank.pro.Exceptions.DonneeInvalideException;
import com.SecBank.pro.Exceptions.ResourceNotFoundException;
import com.SecBank.pro.Models.Admin.ModeleReponseSupport;
import com.SecBank.pro.Repositories.Admin.ModeleReponseSupportRepo;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import java.util.Objects;

@RestController
@RequestMapping("/api/support/modeles-reponse")
public class ModeleReponseController {
    private final ModeleReponseSupportRepo repository;

    public ModeleReponseController(ModeleReponseSupportRepo repository) {
        this.repository = repository;
    }

    public record ModeleRequest(String nom, String texte, Long version) {}
    public record ModeleResponse(Long id, String nom, String texte, Long version) {
        static ModeleResponse depuis(ModeleReponseSupport modele) {
            return new ModeleResponse(modele.getId(), modele.getNom(), modele.getTexte(), modele.getVersion());
        }
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<ModeleResponse> liste() {
        return repository.findAllByOrderByNomAscIdAsc().stream().map(ModeleResponse::depuis).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public ModeleResponse creer(@RequestBody ModeleRequest requete) {
        ModeleReponseSupport modele = new ModeleReponseSupport();
        remplir(modele, requete);
        return ModeleResponse.depuis(repository.saveAndFlush(modele));
    }

    @PutMapping("/{id}")
    @Transactional
    public ModeleResponse modifier(@PathVariable Long id, @RequestBody ModeleRequest requete) {
        ModeleReponseSupport modele = trouverEtVerifier(id, requete.version());
        remplir(modele, requete);
        return ModeleResponse.depuis(repository.saveAndFlush(modele));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void supprimer(@PathVariable Long id, @RequestParam Long version) {
        repository.delete(trouverEtVerifier(id, version));
    }

    private ModeleReponseSupport trouverEtVerifier(Long id, Long version) {
        ModeleReponseSupport modele = repository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Modele introuvable"));
        if (!Objects.equals(modele.getVersion(), version)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Le modele a change, rechargez la liste");
        }
        return modele;
    }

    private void remplir(ModeleReponseSupport modele, ModeleRequest requete) {
        String nom = requete.nom() == null ? "" : requete.nom().trim();
        String texte = requete.texte() == null ? "" : requete.texte().trim();
        if (nom.isEmpty() || nom.length() > 80 || texte.isEmpty() || texte.length() > 4000) {
            throw new DonneeInvalideException("Le nom et le texte sont obligatoires (80 et 4000 caracteres maximum)");
        }
        modele.setNom(nom);
        modele.setTexte(texte);
    }
}
