package com.mutuelle.api.service;

import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.HashSet;
import java.util.Set;

@Component
public class SessionClosureRegistry implements SessionClosureVerifier {

    private final ThreadLocal<Set<String>> sessionsEnCloture = new ThreadLocal<>();

    public void begin(String sessionId, String exerciceId) {
        Set<String> clefs = sessionsEnCloture.get();
        if (clefs == null) {
            clefs = new HashSet<>();
            sessionsEnCloture.set(clefs);
        }
        clefs.add(cle(sessionId, exerciceId));
    }

    public void end(String sessionId, String exerciceId) {
        Set<String> clefs = sessionsEnCloture.get();
        if (clefs == null) return;
        clefs.remove(cle(sessionId, exerciceId));
        if (clefs.isEmpty()) sessionsEnCloture.remove();
    }

    @Override
    public boolean isClosingInCurrentTransaction(String sessionId, String exerciceId) {
        Set<String> clefs = sessionsEnCloture.get();
        return TransactionSynchronizationManager.isActualTransactionActive()
                && clefs != null
                && clefs.contains(cle(sessionId, exerciceId));
    }

    private static String cle(String sessionId, String exerciceId) {
        return String.valueOf(sessionId) + "|" + String.valueOf(exerciceId);
    }
}
