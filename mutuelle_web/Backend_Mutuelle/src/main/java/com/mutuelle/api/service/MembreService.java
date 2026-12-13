package com.mutuelle.api.service;

import com.mutuelle.api.config.SecurityConfig;
import com.mutuelle.api.dto.CreateMembreRequest;
import com.mutuelle.api.entity.Membre;
import com.mutuelle.api.repository.MembreRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class MembreService {

    private static final Logger log = LoggerFactory.getLogger(MembreService.class);

    @Autowired
    private MembreRepository membreRepository;

    @Autowired
    private PasswordService passwordService;

    @Value("${app.pin.max-attempts:5}")
    private int pinMaxAttempts;

    @Value("${app.pin.lock-minutes:15}")
    private long pinLockMinutes;

    private SecurityConfig.AppPrincipal currentPrincipal() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof SecurityConfig.AppPrincipal principal) {
            return principal;
        }
        return null;
    }

    private void assertCanAccessMembre(String membreId) {
        SecurityConfig.AppPrincipal principal = currentPrincipal();
        if (principal == null) {
            return;
        }
        if ("SECRETAIRE_GENERAL".equals(principal.getRole())) {
            return;
        }
        if ("MEMBER".equals(principal.getRole()) && membreId != null && membreId.equals(principal.getMembreId())) {
            return;
        }
        throw new AccessDeniedException("Accès refusé aux données d'un autre membre");
    }

    public List<Membre> getAllMembres() {
        SecurityConfig.AppPrincipal principal = currentPrincipal();
        if (principal != null && "MEMBER".equals(principal.getRole())) {
            throw new AccessDeniedException("Accès refusé à la liste des membres");
        }
        return membreRepository.findAll();
    }

    public Optional<Membre> getMembreById(String id) {
        assertCanAccessMembre(id);
        return membreRepository.findById(id);
    }

    public Optional<Membre> loginMembre(String email, String password) {
        Optional<Membre> membreOpt = membreRepository.findByCouriel(email);
        if (membreOpt.isPresent()) {
            Membre membre = membreOpt.get();
            if (passwordService.matches(password, membre.getMotDePasse())) {
                return Optional.of(membre);
            }
        }
        return Optional.empty();
    }

    public Membre updateMembre(String id, Membre updated) {
        assertCanAccessMembre(id);
        Membre existing = membreRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Membre avec l'id " + id + " n'existe pas"));
        
        existing.setNom(updated.getNom());
        existing.setPrenom(updated.getPrenom());
        existing.setCouriel(updated.getCouriel());
        existing.setTelephone(updated.getTelephone());
        existing.setPhoto(updated.getPhoto());
        
        if (updated.getMotDePasse() != null && !updated.getMotDePasse().trim().isEmpty()) {
            existing.setMotDePasse(passwordService.encode(updated.getMotDePasse()));
        }
        
        return membreRepository.save(existing);
    }

    public Membre createMembre(Membre membre) {
        if (membre.getMotDePasse() == null || membre.getMotDePasse().trim().isEmpty()) {
            throw new IllegalArgumentException("Le mot de passe est obligatoire pour la création d'un membre");
        }
        membre.setMotDePasse(passwordService.encode(membre.getMotDePasse()));

        if (membre.getDetteInscription() == null) {
            membre.setDetteInscription(java.math.BigDecimal.ZERO);
        }
        if (membre.getDetteSolidarite() == null) {
            membre.setDetteSolidarite(java.math.BigDecimal.ZERO);
        }
        if (membre.getSolidaritePayee() == null) {
            membre.setSolidaritePayee(false);
        }
        if (membre.getInscriptionPayee() == null) {
            membre.setInscriptionPayee(false);
        }

        return membreRepository.save(membre);
    }

    public Membre enregistrerMembre(CreateMembreRequest request) {
        if (membreRepository.findByCouriel(request.getCouriel()).isPresent()) {
            throw new IllegalArgumentException("Un membre avec l'adresse courriel " + request.getCouriel() + " existe déjà");
        }

        boolean isInscriptionPayee = request.getInscriptionPayee() != null ? request.getInscriptionPayee() : false;

        Membre membre = Membre.builder()
                .nom(request.getNom())
                .prenom(request.getPrenom())
                .couriel(request.getCouriel())
                .telephone(request.getTelephone())
                .photo(request.getPhoto())
                .compteVerifie(false)
                .inscriptionPayee(isInscriptionPayee)
                .solidaritePayee(false)
                .detteInscription(java.math.BigDecimal.ZERO)
                .detteSolidarite(java.math.BigDecimal.ZERO)
                .build();

        String clearPassword = "MonMot2Passe!";
        membre.setMotDePasse(passwordService.encode(clearPassword));

        Membre saved = membreRepository.save(membre);

        log.info("[SG - Enregistrement Membre] Membre créé pour {}", request.getCouriel());

        return saved;
    }

    public Membre definirPin(String membreId, String pin) {
        if (pin == null || !pin.matches("\\d{4,6}")) {
            throw new IllegalArgumentException("Le code PIN doit contenir 4 à 6 chiffres");
        }
        Membre existing = membreRepository.findById(membreId)
                .orElseThrow(() -> new IllegalArgumentException("Membre avec l'id " + membreId + " n'existe pas"));
        existing.setPinHash(passwordService.encodePin(pin));
        existing.setPinTentatives(0);
        existing.setPinVerrouilleJusqua(null);
        log.info("Code PIN défini pour le membre {}", membreId);
        return membreRepository.save(existing);
    }

    public boolean verifierPin(String membreId, String pin) {
        Membre existing = membreRepository.findById(membreId)
                .orElseThrow(() -> new IllegalArgumentException("Membre avec l'id " + membreId + " n'existe pas"));
        if (existing.getPinVerrouilleJusqua() != null && existing.getPinVerrouilleJusqua().isAfter(LocalDateTime.now())) {
            log.warn("Tentative de vérification du PIN sur un compte bloqué pour le membre {}", membreId);
            throw new IllegalStateException("Code PIN temporairement bloqué");
        }
        if (existing.getPinHash() == null || !passwordService.matchesPin(pin, existing.getPinHash())) {
            int tentatives = (existing.getPinTentatives() == null ? 0 : existing.getPinTentatives()) + 1;
            existing.setPinTentatives(tentatives);
            if (tentatives >= pinMaxAttempts) {
                existing.setPinVerrouilleJusqua(LocalDateTime.now().plusMinutes(pinLockMinutes));
                log.warn("Code PIN bloqué après {} tentatives pour le membre {}", tentatives, membreId);
            } else {
                log.warn("Vérification du PIN échouée (tentative {}) pour le membre {}", tentatives, membreId);
            }
            membreRepository.save(existing);
            return false;
        }
        existing.setPinTentatives(0);
        existing.setPinVerrouilleJusqua(null);
        membreRepository.save(existing);
        return true;
    }

    public Membre modifierMotDePasse(String id, String nouveauMotDePasse) {
        return modifierMotDePasse(id, nouveauMotDePasse, null);
    }

    public Membre modifierMotDePasse(String id, String nouveauMotDePasse, String ancienMotDePasse) {
        assertCanAccessMembre(id);
        Membre existing = membreRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Membre avec l'id " + id + " n'existe pas"));

        if (nouveauMotDePasse == null || nouveauMotDePasse.trim().isEmpty()) {
            throw new IllegalArgumentException("Le nouveau mot de passe ne peut pas être vide");
        }

        // Compte déjà activé : l'ancien mot de passe est obligatoire
        if (Boolean.TRUE.equals(existing.getCompteVerifie())) {
            if (ancienMotDePasse == null || ancienMotDePasse.isBlank()
                    || !passwordService.matches(ancienMotDePasse, existing.getMotDePasse())) {
                throw new IllegalArgumentException("L'ancien mot de passe est incorrect");
            }
        }

        existing.setMotDePasse(passwordService.encode(nouveauMotDePasse));
        existing.setCompteVerifie(true);
        return membreRepository.save(existing);
    }
}
