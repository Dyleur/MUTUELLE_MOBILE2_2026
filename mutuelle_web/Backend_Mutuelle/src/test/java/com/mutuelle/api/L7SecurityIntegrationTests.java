package com.mutuelle.api;

import com.mutuelle.api.config.SecurityConfig;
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
    @Autowired private SecurityConfig.JwtService jwtService;

    @Test
    void memberCannotRepayAnotherMembersLoanAndTreasurerCannotRequestRepayment() throws Exception {
        String member = jwtService.generateAccessToken("member-id", "MEMBER", "member-id");
        String treasurer = jwtService.generateAccessToken("treasurer-id", "TRESORIER", null);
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
        String secretary = jwtService.generateAccessToken("secretary-id", "SECRETAIRE_GENERAL", null);
        mockMvc.perform(post("/api/remboursements").header("Authorization", "Bearer " + secretary)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"pretId\":\"missing\",\"montant\":100}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void loanRepaymentDetailsRequireAuthentication() throws Exception {
        mockMvc.perform(get("/api/prets/missing/solde"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/prets/missing/penalite"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/prets/missing/remboursements"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void memberCanOnlyListTheirOwnLoansAndInvalidTokensAreRejected() throws Exception {
        String member = jwtService.generateAccessToken("member-id", "MEMBER", "member-id");
        mockMvc.perform(get("/api/membres/member-id/prets")
                        .header("Authorization", "Bearer " + member))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/membres/another-member/prets")
                        .header("Authorization", "Bearer " + member))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/membres/another-member/solde-total")
                        .header("Authorization", "Bearer " + member))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/operations")
                        .header("Authorization", "Bearer " + member))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/operations/membre/member-id")
                        .header("Authorization", "Bearer " + member))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/prets/missing/solde")
                        .header("Authorization", "Bearer invalid-token"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void memberCannotSubmitFinancialRequestsForAnotherMember() throws Exception {
        String member = jwtService.generateAccessToken("member-id", "MEMBER", "member-id");
        mockMvc.perform(post("/api/sorties/demande-pret")
                        .header("Authorization", "Bearer " + member)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"membreId\":\"another-member\",\"montant\":100}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/versements/epargne")
                        .header("Authorization", "Bearer " + member)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"membreId\":\"another-member\",\"montant\":100}"))
                .andExpect(status().isForbidden());
    }
}
