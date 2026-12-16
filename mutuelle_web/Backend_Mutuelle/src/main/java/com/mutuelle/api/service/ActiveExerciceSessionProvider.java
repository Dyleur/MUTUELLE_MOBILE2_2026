package com.mutuelle.api.service;

import com.mutuelle.api.entity.Exercice;
import com.mutuelle.api.repository.ExerciceRepository;
import org.springframework.stereotype.Component;

import java.util.Optional;

/** Bridges the current exercise to the session contract until a session module is available. */
@Component
public class ActiveExerciceSessionProvider implements ActiveSessionProvider {

    private final ExerciceRepository exerciceRepository;

    public ActiveExerciceSessionProvider(ExerciceRepository exerciceRepository) {
        this.exerciceRepository = exerciceRepository;
    }

    @Override
    public Optional<ActiveSessionReference> getActiveSession() {
        return exerciceRepository.findByStatut("en cours")
                .map(Exercice::getId)
                .map(id -> new ActiveSessionReference(id, id));
    }
}
