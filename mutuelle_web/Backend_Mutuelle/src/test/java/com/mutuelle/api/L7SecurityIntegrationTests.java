package com.mutuelle.api;

import com.mutuelle.api.security.AccessTokenService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class L7SecurityIntegrationTests {
    @Autowired private MockMvc mockMvc;
    @Autowired private AccessTokenService tokenService;

    @Test
    void memberAndTreasurerCannotWriteRepayments() throws Exception {
        String member = tokenService.issue("member-id", "MEMBRE", "member");
        String treasurer = tokenService.issue("treasurer-id", "TRESORIER", "administration");
        String body = "{\"pretId\":\"loan-id\",\"montant\":100}";

        mockMvc.perform(post("/api/remboursements").header("Authorization", "Bearer " + member)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/remboursements").header("Authorization", "Bearer " + treasurer)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());
    }

    @Test
    void secretaryTokenPassesRoleGate() throws Exception {
        String secretary = tokenService.issue("secretary-id", "SECRETAIRE_GENERAL", "administration");
        mockMvc.perform(post("/api/remboursements").header("Authorization", "Bearer " + secretary)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"pretId\":\"missing\",\"montant\":100}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void loanRepaymentDetailsRequireAuthentication() throws Exception {
        mockMvc.perform(get("/api/prets/missing/solde"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/prets/missing/penalite"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/prets/missing/remboursements"))
                .andExpect(status().isForbidden());
    }

    @Test
    void memberCanOnlyListTheirOwnLoansAndInvalidTokensAreRejected() throws Exception {
        String member = tokenService.issue("member-id", "MEMBRE", "member");
        mockMvc.perform(get("/api/membres/member-id/prets")
                        .header("Authorization", "Bearer " + member))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/membres/another-member/prets")
                        .header("Authorization", "Bearer " + member))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/prets/missing/solde")
                        .header("Authorization", "Bearer invalid-token"))
                .andExpect(status().isUnauthorized());
    }
}
