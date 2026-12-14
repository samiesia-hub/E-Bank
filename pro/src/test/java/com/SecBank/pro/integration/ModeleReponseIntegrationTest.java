package com.SecBank.pro.integration;

import com.SecBank.pro.Configurations.JwtService;
import com.SecBank.pro.Repositories.Admin.ModeleReponseSupportRepo;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import java.nio.charset.StandardCharsets;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class ModeleReponseIntegrationTest {
    @Autowired private MockMvc mvc;
    @Autowired private JwtService jwt;
    @Autowired private ModeleReponseSupportRepo repository;
    private final String route = "/api/support/modeles-reponse";

    @AfterEach void nettoyer() { repository.deleteAllInBatch(); }
    private String token(String email, String role) { return "Bearer " + jwt.creerToken(email, role); }

    @Test
    void partageModificationEtSuppressionAvecProtectionContreVersionPerimee() throws Exception {
        String agent = token("agent1@example.test", "AGENT_SUPPORT");
        String autre = token("agent2@example.test", "AGENT_SUPPORT");
        var resultat = mvc.perform(post(route).header(HttpHeaders.AUTHORIZATION, agent).contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"nom":"Accueil","texte":"Bonjour"}
                        """))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.version").value(0)).andReturn();
        long id = ((Number) JsonPath.read(resultat.getResponse().getContentAsString(StandardCharsets.UTF_8), "$.id")).longValue();
        mvc.perform(get(route).header(HttpHeaders.AUTHORIZATION, autre)).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].texte").value("Bonjour"));
        mvc.perform(put(route + "/" + id).header(HttpHeaders.AUTHORIZATION, autre).contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"nom":"Accueil","texte":"Bonjour client","version":0}
                        """))
                .andExpect(status().isOk()).andExpect(jsonPath("$.version").value(1));
        mvc.perform(put(route + "/" + id).header(HttpHeaders.AUTHORIZATION, agent).contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"nom":"Ancien","texte":"Ecrasement","version":0}
                        """))
                .andExpect(status().isConflict());
        mvc.perform(delete(route + "/" + id + "?version=0").header(HttpHeaders.AUTHORIZATION, agent)).andExpect(status().isConflict());
        mvc.perform(get(route).header(HttpHeaders.AUTHORIZATION, agent)).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].texte").value("Bonjour client"));
        mvc.perform(delete(route + "/" + id + "?version=1").header(HttpHeaders.AUTHORIZATION, autre)).andExpect(status().isNoContent());
        mvc.perform(get(route).header(HttpHeaders.AUTHORIZATION, agent)).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(put(route + "/" + id).header(HttpHeaders.AUTHORIZATION, agent).contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"nom":"x","texte":"x","version":1}
                        """)).andExpect(status().isNotFound());
    }

    @Test
    void seulsLeSupportEtLAdminAccedentEtLesDonneesInvalidesSontRefusees() throws Exception {
        String client = token("client@example.test", "CLIENT");
        String agent = token("agent@example.test", "AGENT_SUPPORT");
        String admin = token("admin@example.test", "ADMIN");
        mvc.perform(get(route)).andExpect(status().isUnauthorized());
        mvc.perform(get(route).header(HttpHeaders.AUTHORIZATION, client)).andExpect(status().isForbidden());
        mvc.perform(post(route).header(HttpHeaders.AUTHORIZATION, client).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
        mvc.perform(put(route + "/1").header(HttpHeaders.AUTHORIZATION, client).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
        mvc.perform(delete(route + "/1?version=0").header(HttpHeaders.AUTHORIZATION, client)).andExpect(status().isForbidden());
        mvc.perform(get(route).header(HttpHeaders.AUTHORIZATION, admin)).andExpect(status().isOk());
        mvc.perform(post(route).header(HttpHeaders.AUTHORIZATION, agent).contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"nom":"  ","texte":"bonjour"}
                        """)).andExpect(status().isBadRequest());
        mvc.perform(post(route).header(HttpHeaders.AUTHORIZATION, agent).contentType(MediaType.APPLICATION_JSON)
                .content(("""
                        {"nom":"%s","texte":"bonjour"}
                        """).formatted("x".repeat(81)))).andExpect(status().isBadRequest());
    }
}
