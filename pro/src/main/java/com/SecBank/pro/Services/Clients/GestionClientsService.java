package com.SecBank.pro.Services.Clients;

import com.SecBank.pro.Dtos.Clients.ClientCreationRequest;
import com.SecBank.pro.Dtos.Clients.ClientModificationRequest;
import com.SecBank.pro.Dtos.Clients.ClientResponse;
import org.springframework.data.domain.Page;

public interface GestionClientsService {

    Page<ClientResponse> lister(int page, int size);

    ClientResponse details(Long id);

    ClientResponse ajouter(ClientCreationRequest request, String auteur);

    ClientResponse modifier(Long id, ClientModificationRequest request, String auteur);

    void supprimer(Long id, String auteur);

    ClientResponse reactiver(Long id, String auteur);
}