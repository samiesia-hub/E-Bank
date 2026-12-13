package com.SecBank.pro.Configurations;

import com.SecBank.pro.Models.Admin.Administrateur;
import com.SecBank.pro.Models.Enums.Role;
import com.SecBank.pro.Repositories.Admin.AdminRepo;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

/**
 * Crée un compte administrateur de démonstration au démarrage.
 *
 * Cette configuration est séparée de {@link com.SecBank.pro.ProApplication} :
 * les tests de tranche web ({@code @WebMvcTest}) ne chargent pas les
 * repositories, et un bean défini dans la classe principale faisait échouer
 * le chargement du contexte de tous ces tests.
 */
@Configuration
public class AdminInitializer {

	@Bean
	CommandLineRunner createAdmin(
			AdminRepo adminRepo,
			PasswordEncoder passwordEncoder) {

		return args -> {

			String email = "admin.test@ebank.com";

			if (adminRepo.adminExistsByEmail(email)) {
				System.out.println("ADMIN existe déjà !");
				return;
			}

			Administrateur admin = new Administrateur();

			admin.setNom("Admin Test");
			admin.setUsername(email);
			admin.setEmail(email);
			admin.setPassword(passwordEncoder.encode("AdminTest123!"));
			admin.setTelephone(612000110);
			admin.setCIN("TEST1010");
			admin.setRole(Role.ADMIN);
			admin.setActif(true);
			admin.setDoubleauthActive(false);
			admin.setMatricule("ADM-TEST-03");
			admin.setNiveuxAcce(1);

			adminRepo.save(admin);

			System.out.println("ADMIN créé avec succès !");
		};
	}
}
