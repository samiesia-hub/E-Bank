package com.SecBank.pro.Repositories.Client;

import com.SecBank.pro.Models.Cliens.Reclamation;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ReclamationRepo extends JpaRepository<Reclamation, Long> {

    @EntityGraph(attributePaths = {"client", "responseReclamations"})
    List<Reclamation> findByClientEmailOrderByDateCreationDesc(String email);

    @EntityGraph(attributePaths = {"client", "responseReclamations"})
    List<Reclamation> findAllByOrderByDateCreationDesc();

    @Override
    @EntityGraph(attributePaths = {"client", "responseReclamations"})
    Optional<Reclamation> findById(Long id);
}