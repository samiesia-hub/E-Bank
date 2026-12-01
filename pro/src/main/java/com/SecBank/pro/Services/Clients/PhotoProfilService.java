
package com.SecBank.pro.Services.Clients;

import com.SecBank.pro.Exceptions.DonneeInvalideException;
import com.SecBank.pro.Exceptions.ResourceNotFoundException;
import com.SecBank.pro.Models.Cliens.Client;
import com.SecBank.pro.Repositories.Client.ClientRepo;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.UUID;

@Service
public class PhotoProfilService {

    private static final long TAILLE_MAX_OCTETS = 2L * 1024 * 1024;

    private final ClientRepo clientRepo;
    private final Path dossierPhotos;

    public PhotoProfilService(
            ClientRepo clientRepo,
            @Value("${app.upload.profiles-dir:uploads/profiles}") String dossierPhotos
    ) {
        this.clientRepo = clientRepo;
        this.dossierPhotos = Path.of(dossierPhotos).toAbsolutePath().normalize();
    }

    @Transactional
    public Client enregistrer(String emailClient, MultipartFile fichier) {
        Client client = trouverClient(emailClient);
        byte[] contenu = lireEtValider(fichier);

        TypePhoto type = detecterType(contenu);
        String nomFichier = UUID.randomUUID() + "." + type.extension();
        Path nouvellePhoto = cheminSecurise(nomFichier);

        try {
            Files.createDirectories(dossierPhotos);

            Files.write(
                    nouvellePhoto,
                    contenu,
                    StandardOpenOption.CREATE_NEW,
                    StandardOpenOption.WRITE
            );

            String anciennePhoto = client.getPhotoProfil();
            client.setPhotoProfil(nomFichier);
            Client resultat = clientRepo.save(client);

            supprimerSilencieusement(anciennePhoto);
            return resultat;
        } catch (IOException exception) {
            throw new IllegalStateException(
                    "Impossible d'enregistrer la photo de profil",
                    exception
            );
        }
    }

    @Transactional(readOnly = true)
    public PhotoRecuperee charger(String emailClient) {
        Client client = trouverClient(emailClient);

        if (client.getPhotoProfil() == null || client.getPhotoProfil().isBlank()) {
            throw new ResourceNotFoundException("Aucune photo de profil");
        }

        Path photo = cheminSecurise(client.getPhotoProfil());

        try {
            if (!Files.exists(photo) || !Files.isRegularFile(photo)) {
                throw new ResourceNotFoundException("Photo de profil introuvable");
            }

            return new PhotoRecuperee(
                    new UrlResource(photo.toUri()),
                    mediaTypeDepuisNom(client.getPhotoProfil())
            );
        } catch (IOException exception) {
            throw new ResourceNotFoundException("Photo de profil introuvable");
        }
    }

    private Client trouverClient(String emailClient) {
        return clientRepo.findByEmail(emailClient)
                .orElseThrow(() -> new ResourceNotFoundException("Client introuvable"));
    }

    private byte[] lireEtValider(MultipartFile fichier) {
        if (fichier == null || fichier.isEmpty()) {
            throw new DonneeInvalideException("Veuillez sélectionner une photo");
        }

        if (fichier.getSize() > TAILLE_MAX_OCTETS) {
            throw new DonneeInvalideException("La photo ne doit pas dépasser 2 Mo");
        }

        try {
            byte[] contenu = fichier.getBytes();

            if (contenu.length == 0 || contenu.length > TAILLE_MAX_OCTETS) {
                throw new DonneeInvalideException("La photo ne doit pas dépasser 2 Mo");
            }

            return contenu;
        } catch (IOException exception) {
            throw new DonneeInvalideException("Impossible de lire la photo envoyée");
        }
    }

    private TypePhoto detecterType(byte[] contenu) {
        if (contenu.length >= 3
                && (contenu[0] & 0xFF) == 0xFF
                && (contenu[1] & 0xFF) == 0xD8
                && (contenu[2] & 0xFF) == 0xFF) {
            return TypePhoto.JPG;
        }

        if (contenu.length >= 8
                && (contenu[0] & 0xFF) == 0x89
                && contenu[1] == 0x50
                && contenu[2] == 0x4E
                && contenu[3] == 0x47
                && contenu[4] == 0x0D
                && contenu[5] == 0x0A
                && contenu[6] == 0x1A
                && contenu[7] == 0x0A) {
            return TypePhoto.PNG;
        }

        if (contenu.length >= 12
                && contenu[0] == 'R'
                && contenu[1] == 'I'
                && contenu[2] == 'F'
                && contenu[3] == 'F'
                && contenu[8] == 'W'
                && contenu[9] == 'E'
                && contenu[10] == 'B'
                && contenu[11] == 'P') {
            return TypePhoto.WEBP;
        }

        throw new DonneeInvalideException(
                "Format invalide : utilisez uniquement JPG, PNG ou WebP"
        );
    }

    private Path cheminSecurise(String nomFichier) {
        Path chemin = dossierPhotos.resolve(nomFichier).normalize();

        if (!chemin.startsWith(dossierPhotos)) {
            throw new DonneeInvalideException("Nom de fichier invalide");
        }

        return chemin;
    }

    private void supprimerSilencieusement(String anciennePhoto) {
        if (anciennePhoto == null || anciennePhoto.isBlank()) {
            return;
        }

        try {
            Files.deleteIfExists(cheminSecurise(anciennePhoto));
        } catch (IOException ignored) {
            // L'ancienne photo ne doit jamais empêcher l'enregistrement de la nouvelle.
        }
    }

    private MediaType mediaTypeDepuisNom(String nomFichier) {
        if (nomFichier.endsWith(".png")) {
            return MediaType.IMAGE_PNG;
        }

        if (nomFichier.endsWith(".webp")) {
            return MediaType.parseMediaType("image/webp");
        }

        return MediaType.IMAGE_JPEG;
    }

    public record PhotoRecuperee(Resource contenu, MediaType mediaType) {
    }

    private enum TypePhoto {
        JPG("jpg"),
        PNG("png"),
        WEBP("webp");

        private final String extension;

        TypePhoto(String extension) {
            this.extension = extension;
        }

        public String extension() {
            return extension;
        }
    }


}
