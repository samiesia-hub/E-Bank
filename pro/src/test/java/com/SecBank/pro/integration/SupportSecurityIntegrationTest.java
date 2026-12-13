package com.SecBank.pro.integration;

import com.SecBank.pro.Configurations.JwtService;
import com.SecBank.pro.Exceptions.DonneeInvalideException;
import com.SecBank.pro.Models.Admin.AgentSupport;
import com.SecBank.pro.Models.Admin.TicketSupport;
import com.SecBank.pro.Models.Enums.Role;
import com.SecBank.pro.Models.Enums.StatusTicket;
import com.SecBank.pro.Repositories.Admin.SupporRepo;
import com.SecBank.pro.Repositories.Admin.TicketSupportRepo;
import com.SecBank.pro.Services.Admin.TicketService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class SupportSecurityIntegrationTest {
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private SupporRepo supporRepo;
    @Autowired private TicketSupportRepo ticketRepo;
    @Autowired private TicketService ticketService;

    @Test
    void lesActionsSupportRefusentUnClientEtUnAnonyme() throws Exception {
        String client = jwtService.creerToken("client-securite@example.com", "CLIENT");
        mockMvc.perform(get("/api/support/tickets/mine")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/support/tickets/mine").header(HttpHeaders.AUTHORIZATION, "Bearer " + client))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/support/tickets/1/take"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(patch("/api/support/tickets/1/take")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + client))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/support/tickets/1/replies")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + client)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"contenu\":\"Message client\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/support/tickets/1/replies")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"contenu\":\"Message anonyme\"}"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(patch("/api/support/tickets/1/status")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + client)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"statut\":\"RESOLU\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/support/tickets/1/assign")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + client)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"agentId\":1}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/support/kyc/1/validate")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + client))
                .andExpect(status().isForbidden());
    }

    @Test
    void deuxAgentsNePeuventPasPrendreSimultanementLeMemeTicket() throws Exception {
        AgentSupport premier = agent("test-concurrent-1@example.com");
        AgentSupport second = agent("test-concurrent-2@example.com");
        TicketSupport ticket = new TicketSupport();
        ticket.setStatus(StatusTicket.OUVERT);
        ticket = ticketRepo.saveAndFlush(ticket);
        long ticketId = ticket.getId();
        var executor = Executors.newFixedThreadPool(2);
        try {
            CountDownLatch depart = new CountDownLatch(1);
            Future<Boolean> resultat1 = executor.submit(() -> prendre(ticketId, premier.getEmail(), depart));
            Future<Boolean> resultat2 = executor.submit(() -> prendre(ticketId, second.getEmail(), depart));
            depart.countDown();
            List<Boolean> resultats = List.of(resultat1.get(30, TimeUnit.SECONDS), resultat2.get(30, TimeUnit.SECONDS));
            assertEquals(1, resultats.stream().filter(Boolean::booleanValue).count());
            TicketSupport sauvegarde = ticketRepo.findById(ticketId).orElseThrow();
            assertEquals(StatusTicket.EN_TRAITEMENT, sauvegarde.getStatus());
            assertEquals(true, List.of(premier.getId_Utilisateur(), second.getId_Utilisateur())
                    .contains(sauvegarde.getAgentsupp().getId_Utilisateur()));
        } finally {
            executor.shutdownNow();
            ticketRepo.deleteById(ticketId);
            supporRepo.deleteById(premier.getId_Utilisateur());
            supporRepo.deleteById(second.getId_Utilisateur());
        }
    }

    private boolean prendre(long ticketId, String email, CountDownLatch depart) throws InterruptedException {
        depart.await();
        try {
            ticketService.prendreEnCharge(ticketId, email);
            return true;
        } catch (DonneeInvalideException e) {
            return false;
        }
    }

    private AgentSupport agent(String email) {
        AgentSupport agent = new AgentSupport();
        agent.setEmail(email);
        agent.setUsername(email);
        agent.setNom(email);
        agent.setPassword("test");
        agent.setRole(Role.SUPPORT);
        agent.setActif(true);
        return supporRepo.saveAndFlush(agent);
    }
}
