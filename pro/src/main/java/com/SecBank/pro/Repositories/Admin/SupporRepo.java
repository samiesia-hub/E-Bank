package com.SecBank.pro.Repositories.Admin;

import com.SecBank.pro.Models.Admin.AgentSupport;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface SupporRepo extends JpaRepository<AgentSupport,Long> {
    Optional<AgentSupport> findByEmail(String email);
}
