package com.mutuelle.api.service;

/** Adapter contract: true only while the Sessions module closes this session transactionally. */
public interface SessionClosureVerifier {
    boolean isClosingInCurrentTransaction(String sessionId, String exerciceId);
}
