package com.mutuelle.api.service;

import java.util.Optional;

/** Adapter contract owned by the Sessions module; this module does not create sessions. */
public interface ActiveSessionProvider {
    Optional<ActiveSessionReference> getActiveSession();
    record ActiveSessionReference(String id, String exerciceId) { }
}
