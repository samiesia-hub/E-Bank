package com.SecBank.pro.Repositories;

import com.SecBank.pro.Models.Utilisateur;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UserRepo extends JpaRepository<Utilisateur, Long>,
        JpaSpecificationExecutor<Utilisateur> {

    Optional<Utilisateur> findByEmail(String email);

    long countByActifTrue();

    @Query("SELECT u FROM Utilisateur u WHERE u.CIN = :cin")
    Optional<Utilisateur> findUtilisateurByCin(@Param("cin") String cin);
}