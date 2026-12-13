package com.SecBank.pro.Repositories.Admin;

import com.SecBank.pro.Models.Admin.Administrateur;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AdminRepo extends JpaRepository<Administrateur, Long> {
    @Query("SELECT CASE WHEN COUNT(a) > 0 THEN true ELSE false END " +
            "FROM Administrateur a WHERE a.email = :email")
    boolean adminExistsByEmail(@Param("email") String email);
}