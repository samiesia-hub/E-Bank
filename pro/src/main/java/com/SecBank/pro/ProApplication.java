package com.SecBank.pro;

import com.SecBank.pro.Models.Admin.Administrateur;
import com.SecBank.pro.Models.Enums.Role;
import com.SecBank.pro.Models.Utilisateur;
import com.SecBank.pro.Repositories.Admin.AdminRepo;
import com.SecBank.pro.Repositories.UserRepo;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.security.crypto.password.PasswordEncoder;

@SpringBootApplication
public class ProApplication {

	public static void main(String[] args) {
		SpringApplication.run(ProApplication.class, args);
	}@Bean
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