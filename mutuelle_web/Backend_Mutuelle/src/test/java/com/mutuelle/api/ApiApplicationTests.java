package com.mutuelle.api;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mutuelle.api.config.SecurityConfig;
import com.mutuelle.api.dto.CreateMembreRequest;
import com.mutuelle.api.entity.*;
import com.mutuelle.api.repository.MembreRepository;
import com.mutuelle.api.repository.ParametresGenerauxRepository;
import com.mutuelle.api.repository.PosteRepository;
import com.mutuelle.api.repository.VersementRepository;
import com.mutuelle.api.repository.PretRepository;
import com.mutuelle.api.service.MembreService;
import com.mutuelle.api.service.PasswordService;
import com.mutuelle.api.service.VersementService;
import com.mutuelle.api.service.SortieService;
import com.mutuelle.api.repository.SortieRepository;
import com.mutuelle.api.dto.EligibilityResponse;
import com.mutuelle.api.dto.SoldeTotalResponse;
import com.mutuelle.api.service.RemboursementService;
import com.mutuelle.api.repository.RemboursementRepository;
import com.mutuelle.api.repository.ExerciceRepository;
import com.mutuelle.api.service.ExerciceService;
import com.mutuelle.api.service.ParametresGenerauxService;
import com.mutuelle.api.dto.ExerciceCreationResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import com.mutuelle.api.service.ActiveSessionProvider;
import com.mutuelle.api.service.InteretSessionService;
import com.mutuelle.api.repository.PenalitePretRepository;
import com.mutuelle.api.repository.DistributionInteretsSessionRepository;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class ApiApplicationTests {

    @Autowired
    private ParametresGenerauxRepository parametresGenerauxRepository;

    @Autowired
    private com.mutuelle.api.repository.OperationRepository operationRepository;

    @Autowired
    private MembreRepository membreRepository;

    @Autowired
    private VersementRepository versementRepository;

    @Autowired
    private PretRepository pretRepository;

    @Autowired
    private MembreService membreService;

    @Autowired
    private VersementService versementService;

    @Autowired
    private SortieService sortieService;

    @Autowired
    private SortieRepository sortieRepository;

    @Autowired
    private RemboursementService remboursementService;

    @Autowired
    private RemboursementRepository remboursementRepository;

    @Autowired
    private PenalitePretRepository penalitePretRepository;

    @Autowired
    private DistributionInteretsSessionRepository distributionRepository;

    @Autowired
    private InteretSessionService interetSessionService;

    @Autowired
    private ActiveSessionProvider activeSessionProvider;

    @Autowired
    private com.mutuelle.api.repository.ParametresAideRepository parametresAideRepository;

    @Autowired
    private PasswordService passwordService;

    @Autowired
    private ExerciceRepository exerciceRepository;

    @Autowired
    private ExerciceService exerciceService;

    @Autowired
    private ParametresGenerauxService parametresGenerauxService;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private SecurityConfig.JwtService jwtService;

    @Autowired
    private PosteRepository posteRepository;

    private Exercice exerciceEnCours;

    @BeforeEach
    void setUp() {
        // Le journal des opérations (lot L16) référence membres et exercices :
        // il doit être purgé en premier pour que les suppressions ci-dessous
        // ne heurtent pas la contrainte d'intégrité fk_operations_membre.
        operationRepository.deleteAll();
        distributionRepository.deleteAll();
        penalitePretRepository.deleteAll();
        remboursementRepository.deleteAll();
        pretRepository.deleteAll();
        sortieRepository.deleteAll();
        versementRepository.deleteAll();
        posteRepository.deleteAll();
        membreRepository.deleteAll();
        parametresGenerauxRepository.deleteAll();
        parametresAideRepository.deleteAll();
        exerciceRepository.deleteAll();

        // Initialisation des paramètres généraux requis
        ParametresGeneraux params = ParametresGeneraux.builder()
                .montantInscription(new BigDecimal("50000.00"))
                .mensualiteRenflouement(new BigDecimal("45000.00"))
                .nbMoisRenflouement(12)
                .complementRenflouement(new BigDecimal("60000.00"))
                .forfaitRenflouement(new BigDecimal("150000.00"))
                .montantSolidarite(new BigDecimal("150000.00"))
                .tauxInteretEmprunts(new BigDecimal("0.0300"))
                .montantPenaliteRetard(new BigDecimal("15000.00"))
                .facteurEmprunt(5)
                .caisseInscriptions(BigDecimal.ZERO)
                .caisseSolidarites(BigDecimal.ZERO)
                .caisseEpargnes(BigDecimal.ZERO)
                .singletonGuard((byte) 1)
                .build();
        parametresGenerauxRepository.save(params);

        // Seeding assistance types
        parametresAideRepository
                .save(ParametresAide.builder().typeAide("deces").montant(new BigDecimal("500000.00")).build());
        parametresAideRepository
                .save(ParametresAide.builder().typeAide("maladie").montant(new BigDecimal("100000.00")).build());
        parametresAideRepository
                .save(ParametresAide.builder().typeAide("mariage").montant(new BigDecimal("50000.00")).build());
    }

    @Test
    void activeSessionIsBackedByCurrentExercise() {
        membreService.enregistrerMembre(CreateMembreRequest.builder()
                .nom("SESSION").prenom("Test").couriel("session.provider@mutuelle.cm")
                .telephone("677000001").inscriptionPayee(true).build());
        Exercice exercise = exerciceService.ouvrirExercice(false).getExercice();
        ActiveSessionProvider.ActiveSessionReference session = activeSessionProvider.getActiveSession().orElseThrow();
        assertEquals(exercise.getId(), session.id());
        assertEquals(exercise.getId(), session.exerciceId());
    }

    /** Ouvre un exercice et attribue les dettes aux membres déjà enregistrés. */
    private Exercice ouvrirExercicePourTests() {
        ExerciceCreationResponse response = exerciceService.ouvrirExercice(false);
        exerciceEnCours = response.getExercice();
        return exerciceEnCours;
    }

    @Test
    void testModifierMotDePasseEtVerifierCompte() {
        CreateMembreRequest request = CreateMembreRequest.builder()
                .nom("KOUAMOU")
                .prenom("Edouard")
                .couriel("edouard.kouamou@univ-yaounde1.cm")
                .telephone("677106463")
                .inscriptionPayee(false)
                .build();

        Membre membre = membreService.enregistrerMembre(request);

        // Au départ, le compte n'est pas vérifié
        assertFalse(membre.getCompteVerifie());

        // Modification du mot de passe
        Membre updated = membreService.modifierMotDePasse(membre.getId(), "NouveauMotDePasse123!");

        // Le compte doit être marqué vérifié et le mot de passe mis à jour
        assertTrue(updated.getCompteVerifie());
        assertTrue(passwordService.matches("NouveauMotDePasse123!", updated.getMotDePasse()));
    }

    @Test
    void testInscriptionSoldéeDèsCréationMembre() {
        CreateMembreRequest request = CreateMembreRequest.builder()
                .nom("KETCHA")
                .prenom("Joel")
                .couriel("ketcha.joel@univ-yaounde1.cm")
                .telephone("677000001")
                .build();

        Membre membre = membreService.enregistrerMembre(request);

        assertTrue(membre.getInscriptionPayee());
        assertEquals(0, membre.getDetteInscription().compareTo(BigDecimal.ZERO));

        ParametresGeneraux params = parametresGenerauxRepository.findBySingletonGuard((byte) 1).orElseThrow();
        assertEquals(0, params.getCaisseInscriptions().compareTo(new BigDecimal("50000.00")));
    }

    @Test
    void testDésactivationPuisRéactivationMembre() {
        CreateMembreRequest request = CreateMembreRequest.builder()
                .nom("KETCHA")
                .prenom("Joel")
                .couriel("ketcha.lifecycle@univ-yaounde1.cm")
                .telephone("677000003")
                .build();

        Membre membre = membreService.enregistrerMembre(request);
        Membre desactive = membreService.desactiverMembre(membre.getId());

        assertFalse(desactive.getActif());
        assertEquals("Inactif", desactive.getEtat());
        assertTrue(membreService.loginMembre(desactive.getCouriel(), "MonMot2Passe!").isEmpty());

        Membre reactive = membreService.reactiverMembre(membre.getId());
        assertTrue(reactive.getActif());
        assertNotEquals("Inactif", reactive.getEtat());
    }

    @Test
    void testChangementCourielAvecConfirmation() {
        CreateMembreRequest request = CreateMembreRequest.builder()
                .nom("NAMI")
                .prenom("Joel")
                .couriel("ketcha.old@univ-yaounde1.cm")
                .telephone("677000004")
                .build();

        Membre membre = membreService.enregistrerMembre(request);
        Membre demande = membreService.demanderChangementCouriel(
                membre.getId(), "ketcha.new@univ-yaounde1.cm");

        assertEquals("ketcha.new@univ-yaounde1.cm", demande.getCourielEnAttente());
        assertEquals("ketcha.old@univ-yaounde1.cm", demande.getCouriel());

        demande.setCodeConfirmationCouriel(passwordService.encode("123456"));
        demande.setExpirationConfirmationCouriel(java.time.LocalDateTime.now().plusMinutes(10));
        membreRepository.save(demande);

        Membre confirme = membreService.confirmerChangementCouriel(membre.getId(), "123456");
        assertEquals("ketcha.new@univ-yaounde1.cm", confirme.getCouriel());
        assertNull(confirme.getCourielEnAttente());
        assertNull(confirme.getCodeConfirmationCouriel());
    }

    @Test
    void testCréationMembreRejetteDoublonTéléphone() {
        CreateMembreRequest premier = CreateMembreRequest.builder()
                .nom("NAMI")
                .prenom("Joel")
                .couriel("nami.joel@univ-yaounde1.cm")
                .telephone("677000002")
                .build();
        membreService.enregistrerMembre(premier);

        CreateMembreRequest doublon = CreateMembreRequest.builder()
                .nom("AUTRE")
                .prenom("Membre")
                .couriel("autre.membre@univ-yaounde1.cm")
                .telephone("677000002")
                .build();

        assertThrows(IllegalArgumentException.class, () -> membreService.enregistrerMembre(doublon));
    }

    @Test
    void testDemanderInscriptionAvecMontantIncorrect() {
        CreateMembreRequest request = CreateMembreRequest.builder()
                .nom("CHANA")
                .prenom("Anne Marie")
                .couriel("anne.chana@univ-yaounde1.cm")
                .telephone("675097283")
                .inscriptionPayee(false)
                .build();

        Membre membre = membreService.enregistrerMembre(request);
        ouvrirExercicePourTests();

        // Tenter de payer 40000 au lieu de 50000 doit lancer une exception
        assertThrows(IllegalArgumentException.class, () -> {
            versementService.demanderInscription(membre.getId(), new BigDecimal("40000.00"));
        });
    }

    @Test
    void testDemanderInscriptionAvecMontantCorrect() {
        CreateMembreRequest request = CreateMembreRequest.builder()
                .nom("BATCHAKUI")
                .prenom("Bernabé")
                .couriel("bernabe.batchakui@univ-yaounde1.cm")
                .telephone("677106463")
                .inscriptionPayee(false)
                .build();

        Membre membre = membreService.enregistrerMembre(request);
        ouvrirExercicePourTests();

        Versement versement = versementService.demanderInscription(membre.getId(), new BigDecimal("750000.00"));

        assertNotNull(versement.getId());
        assertEquals(StatutVersement.en_attente, versement.getStatut());
        assertEquals(RaisonVersement.inscription, versement.getRaison());
        assertEquals(new BigDecimal("750000.00"), versement.getMontant());
        assertEquals(membre.getId(), versement.getMembre().getId());
    }

    @Test
    void testAccepterVersementEtMettreAJourCaisse() {
        CreateMembreRequest request = CreateMembreRequest.builder()
                .nom("DJOTIO")
                .prenom("Thomas")
                .couriel("thomas.djotio@univ-yaounde1.cm")
                .telephone("694554537")
                .inscriptionPayee(false)
                .build();

        Membre membre = membreService.enregistrerMembre(request);
        ouvrirExercicePourTests();

        Versement versement = versementService.demanderInscription(membre.getId(), new BigDecimal("750000.00"));

        // Vérifier les versements en attente
        List<Versement> enAttente = versementService.obtenirVersementsEnAttente();
        assertEquals(1, enAttente.size());

        // Accepter le versement
        Versement versementAccepte = versementService.accepterVersement(versement.getId());

        assertEquals(StatutVersement.accepte, versementAccepte.getStatut());

        // Le membre doit avoir l'inscription marquée comme payée
        Membre membreMisAJour = membreRepository.findById(membre.getId()).orElseThrow();
        assertTrue(membreMisAJour.getInscriptionPayee());

        // La caisse contient 50 000 à la création, puis le versement accepté de 750 000.
        ParametresGeneraux params = parametresGenerauxRepository.findBySingletonGuard((byte) 1).orElseThrow();
        assertEquals(0, params.getCaisseInscriptions().compareTo(new BigDecimal("800000.00")));
    }

    @Test
    void testRefuserVersement() {
        CreateMembreRequest request = CreateMembreRequest.builder()
                .nom("DJOTIO")
                .prenom("Thomas")
                .couriel("thomas.djotio@univ-yaounde1.cm")
                .telephone("694554537")
                .inscriptionPayee(false)
                .build();

        Membre membre = membreService.enregistrerMembre(request);
        ouvrirExercicePourTests();

        Versement versement = versementService.demanderInscription(membre.getId(), new BigDecimal("750000.00"));

        // Refuser le versement
        Versement versementRefuse = versementService.refuserVersement(versement.getId());

        assertEquals(StatutVersement.refuse, versementRefuse.getStatut());

        // Le membre ne doit pas avoir l'inscription payée
        Membre membreMisAJour = membreRepository.findById(membre.getId()).orElseThrow();
        assertFalse(membreMisAJour.getInscriptionPayee());

        // L'inscription de 50 000 reste encaissée à la création; le versement refusé n'ajoute rien.
        ParametresGeneraux params = parametresGenerauxRepository.findBySingletonGuard((byte) 1).orElseThrow();
        assertEquals(0, params.getCaisseInscriptions().compareTo(new BigDecimal("50000.00")));
    }

    @Test
    void testDemanderSolidariteValideEtInvalide() {
        CreateMembreRequest request = CreateMembreRequest.builder()
                .nom("DJOTIO")
                .prenom("Thomas")
                .couriel("thomas.djotio@univ-yaounde1.cm")
                .telephone("694554537")
                .inscriptionPayee(false)
                .build();

        Membre membre = membreService.enregistrerMembre(request);
        ouvrirExercicePourTests();

        // Après ouverture d'exercice, sa dette de solidarité est de 150000.00
        membre = membreRepository.findById(membre.getId()).orElseThrow();
        final String membreId = membre.getId();
        assertEquals(0, membre.getDetteSolidarite().compareTo(new BigDecimal("150000.00")));
        assertFalse(membre.getSolidaritePayee());

        // Tenter de demander un versement supérieur à sa dette
        assertThrows(IllegalArgumentException.class, () -> {
            versementService.demanderSolidarite(membreId, new BigDecimal("160000.00"));
        });

        // Tenter de demander un versement négatif
        assertThrows(IllegalArgumentException.class, () -> {
            versementService.demanderSolidarite(membreId, new BigDecimal("-50.00"));
        });

        // Demander un montant valide inférieur au requis (ex: 50000.00)
        Versement versement = versementService.demanderSolidarite(membreId, new BigDecimal("50000.00"));
        assertNotNull(versement.getId());
        assertEquals(StatutVersement.en_attente, versement.getStatut());
        assertEquals(RaisonVersement.solidarite, versement.getRaison());
        assertEquals(new BigDecimal("50000.00"), versement.getMontant());
    }

    @Test
    void testAccepterVersementSolidarite() {
        CreateMembreRequest request = CreateMembreRequest.builder()
                .nom("DJOTIO")
                .prenom("Thomas")
                .couriel("thomas.djotio@univ-yaounde1.cm")
                .telephone("694554537")
                .inscriptionPayee(false)
                .build();

        Membre membre = membreService.enregistrerMembre(request);
        ouvrirExercicePourTests();

        // Demander un premier paiement partiel de solidarité
        Versement v1 = versementService.demanderSolidarite(membre.getId(), new BigDecimal("50000.00"));
        versementService.accepterVersement(v1.getId());

        // Vérifier dette et caisse
        Membre m1 = membreRepository.findById(membre.getId()).orElseThrow();
        assertEquals(0, m1.getDetteSolidarite().compareTo(new BigDecimal("100000.00")));
        assertFalse(m1.getSolidaritePayee());

        ParametresGeneraux params1 = parametresGenerauxRepository.findBySingletonGuard((byte) 1).orElseThrow();
        assertEquals(0, params1.getCaisseSolidarites().compareTo(new BigDecimal("50000.00")));

        // Payer le reste (100000.00)
        Versement v2 = versementService.demanderSolidarite(membre.getId(), new BigDecimal("100000.00"));
        versementService.accepterVersement(v2.getId());

        // Vérifier dette à 0 et statut payé à true
        Membre m2 = membreRepository.findById(membre.getId()).orElseThrow();
        assertEquals(0, m2.getDetteSolidarite().compareTo(BigDecimal.ZERO));
        assertTrue(m2.getSolidaritePayee());

        ParametresGeneraux params2 = parametresGenerauxRepository.findBySingletonGuard((byte) 1).orElseThrow();
        assertEquals(0, params2.getCaisseSolidarites().compareTo(new BigDecimal("150000.00")));
    }

    @Test
    void testDemanderEtAccepterEpargne() {
        CreateMembreRequest request = CreateMembreRequest.builder()
                .nom("DJOTIO")
                .prenom("Thomas")
                .couriel("thomas.djotio@univ-yaounde1.cm")
                .telephone("694554537")
                .inscriptionPayee(false)
                .build();

        Membre membre = membreService.enregistrerMembre(request);
        ouvrirExercicePourTests();

        // Au départ, l'épargne est de 0
        assertEquals(0, membre.getEpargne().compareTo(BigDecimal.ZERO));

        // Tenter de demander une épargne négative ou nulle
        assertThrows(IllegalArgumentException.class, () -> {
            versementService.demanderEpargne(membre.getId(), BigDecimal.ZERO);
        });
        assertThrows(IllegalArgumentException.class, () -> {
            versementService.demanderEpargne(membre.getId(), new BigDecimal("-100.00"));
        });

        // Demander une épargne valide de 25000.00
        Versement versement = versementService.demanderEpargne(membre.getId(), new BigDecimal("25000.00"));
        assertNotNull(versement.getId());
        assertEquals(StatutVersement.en_attente, versement.getStatut());
        assertEquals(RaisonVersement.epargne, versement.getRaison());
        assertEquals(new BigDecimal("25000.00"), versement.getMontant());

        // Accepter le versement
        Versement versementAccepte = versementService.accepterVersement(versement.getId());
        assertEquals(StatutVersement.accepte, versementAccepte.getStatut());

        // Vérifier que l'épargne du membre a augmenté
        Membre membreMisAJour = membreRepository.findById(membre.getId()).orElseThrow();
        assertEquals(0, membreMisAJour.getEpargne().compareTo(new BigDecimal("25000.00")));

        // Vérifier que la caisse des épargnes a augmenté
        ParametresGeneraux params = parametresGenerauxRepository.findBySingletonGuard((byte) 1).orElseThrow();
        assertEquals(0, params.getCaisseEpargnes().compareTo(new BigDecimal("25000.00")));
    }

    @Test
    void testChangementEtatMembre() {
        CreateMembreRequest request = CreateMembreRequest.builder()
                .nom("KOUAMOU")
                .prenom("Edouard")
                .couriel("edouard.kouamou@univ-yaounde1.cm")
                .telephone("699887766")
                .inscriptionPayee(false)
                .build();

        Membre membre = membreService.enregistrerMembre(request);

        // Sans dette, le membre est « a jour »
        assertEquals("a jour", membre.getEtat());

        // Mettre dette_solidarite >= 250000.00
        membre.setDetteSolidarite(new BigDecimal("250000.00"));
        Membre membreInactif = membreRepository.save(membre);
        assertEquals("Inactif", membreInactif.getEtat());

        // Mettre dette_solidarite à 100.00 (strictement positif, < 250000.00)
        membreInactif.setDetteSolidarite(new BigDecimal("100.00"));
        Membre membreNonAJour = membreRepository.save(membreInactif);
        assertEquals("non a jour", membreNonAJour.getEtat());

        // Mettre dette_solidarite à 0.00
        membreNonAJour.setDetteSolidarite(BigDecimal.ZERO);
        Membre membreAJour = membreRepository.save(membreNonAJour);
        assertEquals("a jour", membreAJour.getEtat());
    }

    @Test
    void testDemandeEtValidationAide() {
        CreateMembreRequest request = CreateMembreRequest.builder()
                .nom("TCHOUAMOU")
                .prenom("David")
                .couriel("david.tchouamou@univ-yaounde1.cm")
                .telephone("677889900")
                .inscriptionPayee(false)
                .build();

        Membre membre = membreService.enregistrerMembre(request);
        ouvrirExercicePourTests();

        // 1. Devrait être non éligible au début
        EligibilityResponse eligibilityStart = sortieService.verifierEligibiliteAide(membre.getId());
        assertFalse(eligibilityStart.isEligible());

        // Tenter de demander une aide -> doit être rejeté
        assertThrows(IllegalStateException.class, () -> {
            sortieService.demanderAide(membre.getId(), "maladie");
        });

        // 2. Rendre le membre éligible (payer inscription et solidarité)
        membre.setInscriptionPayee(true);
        membre.setSolidaritePayee(true);
        membre.setDetteInscription(BigDecimal.ZERO);
        membre.setDetteSolidarite(BigDecimal.ZERO);
        membreRepository.save(membre);

        EligibilityResponse eligibilityEligible = sortieService.verifierEligibiliteAide(membre.getId());
        assertTrue(eligibilityEligible.isEligible());

        // 3. Tenter de demander avec caisse vide -> doit être rejeté car pas assez de
        // liquidités
        assertThrows(IllegalStateException.class, () -> {
            sortieService.demanderAide(membre.getId(), "maladie");
        });

        // 4. Augmenter les fonds de la caisse solidarité
        ParametresGeneraux params = parametresGenerauxRepository.findBySingletonGuard((byte) 1).orElseThrow();
        params.setCaisseSolidarites(new BigDecimal("1000000.00"));
        parametresGenerauxRepository.save(params);

        // 5. Demander l'aide maladie (100 000 FCFA)
        Sortie sortie = sortieService.demanderAide(membre.getId(), "maladie");
        assertNotNull(sortie.getId());
        assertEquals(new BigDecimal("100000.00"), sortie.getMontant());
        assertEquals(StatutSortie.en_attente_secretaire_general, sortie.getStatut());

        // 6. Validation SG
        Sortie sortieSg = sortieService.accepterSg(sortie.getId());
        assertEquals(StatutSortie.en_attente_tresorier, sortieSg.getStatut());

        // 7. Validation Tresorier
        Sortie sortieTr = sortieService.accepterTr(sortieSg.getId());
        assertEquals(StatutSortie.accepte_par_sg_accepte_par_tr, sortieTr.getStatut());

        // 8. Confirmation par le membre et retrait de la caisse
        Sortie sortieFin = sortieService.confirmerMembre(sortieTr.getId());
        assertEquals(StatutSortie.recue_par_membre, sortieFin.getStatut());

        // Vérifier que la caisse de solidarité a diminué
        ParametresGeneraux paramsFin = parametresGenerauxRepository.findBySingletonGuard((byte) 1).orElseThrow();
        assertEquals(0, paramsFin.getCaisseSolidarites().compareTo(new BigDecimal("900000.00")));
    }

    @Test
    void testDemandeEtValidationPret() {
        // Créer les membres de test
        CreateMembreRequest req1 = CreateMembreRequest.builder()
                .nom("KENFACK")
                .prenom("Aline")
                .couriel("aline.kenfack@univ-yaounde1.cm")
                .telephone("655443322")
                .inscriptionPayee(false)
                .build();
        Membre membreAline = membreService.enregistrerMembre(req1);

        CreateMembreRequest req2 = CreateMembreRequest.builder()
                .nom("CHANA")
                .prenom("Anne")
                .couriel("anne.chana@univ-yaounde1.cm")
                .telephone("677889900")
                .inscriptionPayee(true)
                .build();
        Membre membreAnne = membreService.enregistrerMembre(req2);
        membreAnne.setEpargne(new BigDecimal("20000.00"));
        membreRepository.save(membreAnne);

        CreateMembreRequest req3 = CreateMembreRequest.builder()
                .nom("TCHOFFO")
                .prenom("Paul")
                .couriel("paul.tchoffo@univ-yaounde1.cm")
                .telephone("688990011")
                .inscriptionPayee(true)
                .build();
        Membre membrePaul = membreService.enregistrerMembre(req3);
        membrePaul.setEpargne(new BigDecimal("10000.00"));
        membreRepository.save(membrePaul);

        ouvrirExercicePourTests();

        // 1. Devrait être non éligible au prêt au début (dettes non nulles, inscription
        // non payée)
        EligibilityResponse eligibilityStart = sortieService.verifierEligibilitePret(membreAline.getId());
        assertFalse(eligibilityStart.isEligible());

        // Tenter de demander un prêt -> doit être rejeté
        assertThrows(IllegalStateException.class, () -> {
            sortieService.demanderPret(membreAline.getId(), new BigDecimal("10000.00"));
        });

        // 2. Rendre le membre éligible (payer inscription, solidarité et dettes à zéro)
        membreAline.setInscriptionPayee(true);
        membreAline.setSolidaritePayee(true);
        membreAline.setDetteInscription(BigDecimal.ZERO);
        membreAline.setDetteSolidarite(BigDecimal.ZERO);
        membreAline.setEpargne(new BigDecimal("10000.00")); // Epargne actuelle = 10 000 FCFA
        membreRepository.save(membreAline);

        EligibilityResponse eligibilityEligible = sortieService.verifierEligibilitePret(membreAline.getId());
        assertTrue(eligibilityEligible.isEligible());

        // 3. Tenter de demander 60 000 FCFA -> doit être rejeté car max = 5 * epargne =
        // 50 000 FCFA
        assertThrows(IllegalStateException.class, () -> {
            sortieService.demanderPret(membreAline.getId(), new BigDecimal("60000.00"));
        });

        // 4. Tenter de demander 40 000 FCFA avec caisse d'épargne vide -> doit être
        // rejeté
        assertThrows(IllegalStateException.class, () -> {
            sortieService.demanderPret(membreAline.getId(), new BigDecimal("40000.00"));
        });

        // 5. Approvisionner la caisse d'épargnes
        ParametresGeneraux params = parametresGenerauxRepository.findBySingletonGuard((byte) 1).orElseThrow();
        params.setCaisseEpargnes(new BigDecimal("100000.00"));
        params.setTauxInteretEmprunts(new BigDecimal("0.03")); // 3% d'intérêt
        params.setDureeMaximaleEmprunt(3); // 3 mois
        parametresGenerauxRepository.save(params);

        // 6. Demander 40 000 FCFA (valide: < 50 000 et caisse = 100 000)
        Sortie demandePret = sortieService.demanderPret(membreAline.getId(), new BigDecimal("40000.00"));
        assertEquals(StatutSortie.en_attente_secretaire_general, demandePret.getStatut());
        Sortie sortie = sortieService.accepterSg(demandePret.getId());
        assertNotNull(sortie.getId());
        assertEquals(new BigDecimal("40000.00"), sortie.getMontant());
        assertEquals(StatutSortie.accepte_par_secretaire_general, sortie.getStatut());
        assertEquals("pret", sortie.getRaison());

        // Confirmation membre refusée pour un emprunt
        assertThrows(IllegalStateException.class, () -> {
            sortieService.confirmerMembre(sortie.getId());
        });

        // Intérêts calculés : 40 000 * 0.03 = 1 200 FCFA
        // Montant déduit de la caisse : 40 000 - 1 200 = 38 800 FCFA
        // Solde attendu dans la caisse des épargnes : 100 000 - 38 800 = 61 200 FCFA
        ParametresGeneraux paramsFin = parametresGenerauxRepository.findBySingletonGuard((byte) 1).orElseThrow();
        assertEquals(0, paramsFin.getCaisseEpargnes().compareTo(new BigDecimal("61200.00")));

        // Vérifier l'insertion de l'emprunt dans la table prets
        List<Pret> prets = pretRepository.findByMembreIdAndStatut(membreAline.getId(), "non rembourse");
        assertEquals(1, prets.size());
        Pret pretEnregistre = prets.get(0);
        assertEquals(0, pretEnregistre.getMontant().compareTo(new BigDecimal("40000.00")));
        assertEquals(0, pretEnregistre.getMontantARembourser().compareTo(new BigDecimal("40000.00")));
        assertEquals("non rembourse", pretEnregistre.getStatut());
        assertNotNull(pretEnregistre.getDateEcheance());

        // Vérifier la répartition des intérêts :
        // Epargne Anne = 20000, Epargne Paul = 10000. Total = 30000.
        // Part Anne = 20000/30000 = 2/3. Part Paul = 10000/30000 = 1/3.
        // Intérêts accumulés Anne = 1200 * (2/3) = 800 FCFA
        // Intérêts accumulés Paul = 1200 * (1/3) = 400 FCFA
        Membre anneApres = membreRepository.findById(membreAnne.getId()).orElseThrow();
        Membre paulApres = membreRepository.findById(membrePaul.getId()).orElseThrow();
        Membre alineApres = membreRepository.findById(membreAline.getId()).orElseThrow();

        assertEquals(0, anneApres.getInteret().compareTo(BigDecimal.ZERO));
        assertEquals(0, paulApres.getInteret().compareTo(BigDecimal.ZERO));
        assertEquals(0, alineApres.getInteret().compareTo(BigDecimal.ZERO)); // L'emprunteur n'obtient rien
        assertThrows(IllegalStateException.class, () -> interetSessionService.redistribuerACloture(
                pretEnregistre.getSessionInteretId(), exerciceEnCours.getId(),
                Map.of(membreAnne.getId(), new BigDecimal("20000.00"), membrePaul.getId(), new BigDecimal("10000.00"))));
        Remboursement remboursementInteret = remboursementService.demanderRemboursement(
                pretEnregistre.getId(), pretEnregistre.getMontantARembourser());
        remboursementService.validerRemboursement(remboursementInteret.getId());
        exerciceService.cloturerExercice();
        assertEquals(0, membreRepository.findById(membreAnne.getId()).orElseThrow().getInteret()
                .compareTo(new BigDecimal("800.00")));
        assertEquals(0, membreRepository.findById(membrePaul.getId()).orElseThrow().getInteret()
                .compareTo(new BigDecimal("400.00")));
        assertTrue(distributionRepository.existsBySessionId(pretEnregistre.getSessionInteretId()));

        // 10. Le prêt soldé permet à Aline de redevenir éligible.
        EligibilityResponse eligibilityApres = sortieService.verifierEligibilitePret(membreAline.getId());
        assertTrue(eligibilityApres.isEligible());
    }

    @Test
    void testDemandeEtConfirmationRetrait() {
        CreateMembreRequest request = CreateMembreRequest.builder()
                .nom("TCHOFFO")
                .prenom("Paul")
                .couriel("paul.tchoffo@univ-yaounde1.cm")
                .telephone("688990011")
                .inscriptionPayee(true)
                .build();
        Membre membre = membreService.enregistrerMembre(request);
        membre.setEpargne(new BigDecimal("20000.00"));
        membre.setInteret(new BigDecimal("5000.00"));
        membreRepository.save(membre);
        ouvrirExercicePourTests();

        // 1. Vérifier solde total
        SoldeTotalResponse soldeStart = sortieService.obtenirSoldeTotal(membre.getId());
        assertEquals(0, soldeStart.getEpargne().compareTo(new BigDecimal("20000.00")));
        assertEquals(0, soldeStart.getInteret().compareTo(new BigDecimal("5000.00")));
        assertEquals(0, soldeStart.getSoldeTotal().compareTo(new BigDecimal("25000.00")));

        // 2. Essayer de retirer 30 000 FCFA -> doit échouer (dépasse épargne de 20 000)
        assertThrows(IllegalStateException.class, () -> {
            sortieService.demanderRetrait(membre.getId(), new BigDecimal("30000.00"));
        });

        // 3. Demander un retrait valide de 10 000 FCFA
        Sortie sortie = sortieService.demanderRetrait(membre.getId(), new BigDecimal("10000.00"));
        assertNotNull(sortie.getId());
        assertEquals(new BigDecimal("10000.00"), sortie.getMontant());
        assertEquals("retrait", sortie.getRaison());
        assertEquals(StatutSortie.en_attente_secretaire_general, sortie.getStatut());

        // 4. Approbation SG
        Sortie sortieSg = sortieService.accepterSg(sortie.getId());
        assertEquals(StatutSortie.en_attente_tresorier, sortieSg.getStatut());

        // 5. Approbation Trésorier
        Sortie sortieTr = sortieService.accepterTr(sortieSg.getId());
        assertEquals(StatutSortie.accepte_par_sg_accepte_par_tr, sortieTr.getStatut());

        // Initialiser la caisse d'épargne globale
        ParametresGeneraux params = parametresGenerauxRepository.findBySingletonGuard((byte) 1).orElseThrow();
        params.setCaisseEpargnes(new BigDecimal("100000.00"));
        parametresGenerauxRepository.save(params);

        // 6. Confirmation par le membre
        Sortie sortieFin = sortieService.confirmerMembre(sortieTr.getId());
        assertEquals(StatutSortie.recue_par_membre, sortieFin.getStatut());

        // 7. Vérifications
        // - Caisse globale doit diminuer de 10 000 (100 000 -> 90 000)
        ParametresGeneraux paramsFin = parametresGenerauxRepository.findBySingletonGuard((byte) 1).orElseThrow();
        assertEquals(0, paramsFin.getCaisseEpargnes().compareTo(new BigDecimal("90000.00")));

        // - Le membre :
        // * nouveau epargne = 20 000 - 10 000 = 10 000
        // * part retirée = 10 000 / 20 000 = 0.5 (50%)
        // * nouveau intérêt = 5 000 - (50% de 5 000) = 2 500
        Membre membreFin = membreRepository.findById(membre.getId()).orElseThrow();
        assertEquals(0, membreFin.getEpargne().compareTo(new BigDecimal("10000.00")));
        assertEquals(0, membreFin.getInteret().compareTo(new BigDecimal("2500.00")));

        // Vérifier solde total final
        SoldeTotalResponse soldeFin = sortieService.obtenirSoldeTotal(membre.getId());
        assertEquals(0, soldeFin.getSoldeTotal().compareTo(new BigDecimal("12500.00")));
    }

    @Test
    void testRemboursementPret() {
        CreateMembreRequest request = CreateMembreRequest.builder()
                .nom("KENGNE")
                .prenom("Gaston")
                .couriel("gaston.kengne@univ-yaounde1.cm")
                .telephone("699001122")
                .inscriptionPayee(true)
                .build();
        Membre membre = membreService.enregistrerMembre(request);
        ouvrirExercicePourTests();

        // Rendre le membre éligible à l'emprunt
        membre = membreRepository.findById(membre.getId()).orElseThrow();
        membre.setInscriptionPayee(true);
        membre.setSolidaritePayee(true);
        membre.setDetteSolidarite(BigDecimal.ZERO);
        membre.setDetteInscription(BigDecimal.ZERO);
        membre.setEpargne(new BigDecimal("20000.00"));
        membreRepository.save(membre);

        // Initialiser la caisse d'épargne globale
        ParametresGeneraux params = parametresGenerauxRepository.findBySingletonGuard((byte) 1).orElseThrow();
        params.setCaisseEpargnes(new BigDecimal("100000.00"));
        parametresGenerauxRepository.save(params);

        // Demander un prêt
        Sortie sortie = sortieService.demanderPret(membre.getId(), new BigDecimal("10000.00"));
        Sortie sortieAcceptee = sortieService.accepterSg(sortie.getId());
        assertEquals(StatutSortie.accepte_par_secretaire_general, sortieAcceptee.getStatut());

        // La dette du membre doit être égale au capital prêté (10 000)
        Membre membreApresPret = membreRepository.findById(membre.getId()).orElseThrow();
        assertEquals(0, membreApresPret.getDette().compareTo(new BigDecimal("10000.00")));

        // Le membre n'est plus éligible à un prêt car dette > 0
        EligibilityResponse eligibilityPret = sortieService.verifierEligibilitePret(membre.getId());
        assertFalse(eligibilityPret.isEligible());

        // Récupérer le prêt
        List<Pret> prets = pretRepository.findByMembreIdAndStatut(membre.getId(), "non rembourse");
        assertEquals(1, prets.size());
        Pret pret = prets.get(0);

        // Demander un remboursement partiel
        Remboursement remb1 = remboursementService.demanderRemboursement(pret.getId(), new BigDecimal("4000.00"));
        assertEquals("en_attente_tr", remb1.getStatut());
        assertThrows(IllegalArgumentException.class, () -> remboursementService.demanderRemboursement(
                pret.getId(), new BigDecimal("6001.00")));

        // Valider le remboursement partiel
        Remboursement remb1Valide = remboursementService.validerRemboursement(remb1.getId());
        assertEquals("valide_tr", remb1Valide.getStatut());

        // Vérifier dette membre (10 000 - 4 000 = 6 000)
        Membre membreApresRemb1 = membreRepository.findById(membre.getId()).orElseThrow();
        assertEquals(0, membreApresRemb1.getDette().compareTo(new BigDecimal("6000.00")));

        // Prêt toujours non remboursé
        Pret pretApresRemb1 = pretRepository.findById(pret.getId()).orElseThrow();
        assertEquals("non rembourse", pretApresRemb1.getStatut());
        assertNotNull(pretApresRemb1.getDateRemboursement());
        assertThrows(IllegalArgumentException.class, () -> remboursementService.demanderRemboursement(
                pret.getId(), new BigDecimal("6001.00")));

        // Demander remboursement restant (6 000)
        Remboursement remb2 = remboursementService.demanderRemboursement(pret.getId(), new BigDecimal("6000.00"));
        remboursementService.validerRemboursement(remb2.getId());

        // Vérifier dette membre (6 000 - 6 000 = 0)
        Membre membreApresRemb2 = membreRepository.findById(membre.getId()).orElseThrow();
        assertEquals(0, membreApresRemb2.getDette().compareTo(BigDecimal.ZERO));

        // Prêt marqué comme remboursé
        Pret pretApresRemb2 = pretRepository.findById(pret.getId()).orElseThrow();
        assertEquals("rembourse", pretApresRemb2.getStatut());
        assertNotNull(pretApresRemb2.getDateRemboursement());

        // Éligible à un nouveau prêt
        EligibilityResponse eligibilityPret2 = sortieService.verifierEligibilitePret(membre.getId());
        assertTrue(eligibilityPret2.isEligible());
    }

    @Test
    void refusRemboursementConserveMotifSansMouvementFinancier() {
        Membre membre = membreService.enregistrerMembre(CreateMembreRequest.builder()
                .nom("REFUS").prenom("Test").couriel("refus.remboursement@mutuelle.cm")
                .telephone("677000002").inscriptionPayee(true).build());
        ouvrirExercicePourTests();
        Pret pret = pretRepository.save(Pret.builder()
                .id(UUID.randomUUID().toString())
                .montant(new BigDecimal("10000.00"))
                .montantARembourser(new BigDecimal("10000.00"))
                .datePret(LocalDateTime.now())
                .dateEcheance(LocalDateTime.now().plusMonths(3))
                .membre(membre)
                .exercice(exerciceEnCours)
                .raison("pret")
                .statut("non rembourse")
                .build());

        Remboursement demande = remboursementService.demanderRemboursement(
                pret.getId(), new BigDecimal("1000.00"));
        Remboursement refuse = remboursementService.refuserRemboursement(
                demande.getId(), "Montant non conforme");

        assertEquals("refuse_tr", refuse.getStatut());
        assertEquals("Montant non conforme", refuse.getMotifRefus());
        assertEquals(0, BigDecimal.ZERO.compareTo(remboursementRepository.sumValidatedByPretId(pret.getId())));
        assertTrue(operationRepository.findAll().isEmpty());
    }

    @Test
    void remboursementsConcurrentsNeReserventPasPlusQueLeSoldeDuPret() throws Exception {
        Membre membre = membreService.enregistrerMembre(CreateMembreRequest.builder()
                .nom("LOCK").prenom("Test").couriel("lock.test@mutuelle.cm")
                .telephone("677111222").inscriptionPayee(true).build());
        ouvrirExercicePourTests();
        membre = membreRepository.findById(membre.getId()).orElseThrow();
        membre.setInscriptionPayee(true);
        membre.setSolidaritePayee(true);
        membre.setDetteInscription(BigDecimal.ZERO);
        membre.setDetteSolidarite(BigDecimal.ZERO);
        membre.setEpargne(new BigDecimal("20000.00"));
        membreRepository.save(membre);
        ParametresGeneraux params = parametresGenerauxRepository.findBySingletonGuard((byte) 1).orElseThrow();
        params.setCaisseEpargnes(new BigDecimal("100000.00"));
        parametresGenerauxRepository.save(params);
        Sortie demande = sortieService.demanderPret(membre.getId(), new BigDecimal("10000.00"));
        sortieService.accepterSg(demande.getId());
        Pret pret = pretRepository.findByMembreIdAndStatut(membre.getId(), "non rembourse").get(0);

        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<Boolean> first = executor.submit(() -> {
                start.await();
                try {
                    remboursementService.demanderRemboursement(pret.getId(), new BigDecimal("6000.00"));
                    return true;
                } catch (IllegalArgumentException | IllegalStateException ex) { return false; }
            });
            Future<Boolean> second = executor.submit(() -> {
                start.await();
                try {
                    remboursementService.demanderRemboursement(pret.getId(), new BigDecimal("6000.00"));
                    return true;
                } catch (IllegalArgumentException | IllegalStateException ex) { return false; }
            });
            start.countDown();
            assertNotEquals(first.get(), second.get());
            assertEquals(0, remboursementRepository.sumPendingByPretId(pret.getId())
                    .compareTo(new BigDecimal("6000.00")));
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void testExerciceWorkflow() {
        // 1. Tenter de faire un versement sans exercice ouvert (doit échouer)
        Membre membre = Membre.builder()
                .nom("Kengne")
                .prenom("Gaston")
                .couriel("gaston.test@univ-yaounde1.cm")
                .telephone("677111222")
                .motDePasse("MonMot2Passe!")
                .compteVerifie(true)
                .detteSolidarite(BigDecimal.ZERO)
                .detteInscription(BigDecimal.ZERO)
                .epargne(BigDecimal.ZERO)
                .etat("a jour")
                .build();
        membreRepository.save(membre);

        assertThrows(IllegalStateException.class, () -> {
            versementService.demanderEpargne(membre.getId(), new BigDecimal("5000.00"));
        });

        // 2. Ouvrir un nouvel exercice
        ExerciceCreationResponse openResp = exerciceService.ouvrirExercice(false);
        exerciceEnCours = openResp.getExercice();
        assertNotNull(openResp.getExercice());
        assertEquals("en cours", openResp.getExercice().getStatut());

        // Inscription : (45000 × 12) + 60000 + 150000 = 750000
        // Solidarité : 150000 × 1 − caisse 0 = 150000
        assertEquals(0, openResp.getPartSolidarite().compareTo(new BigDecimal("150000")));
        assertEquals(0, openResp.getPartInscription().compareTo(new BigDecimal("750000")));
        assertEquals(0, openResp.getMontantRenflouementInscription().compareTo(new BigDecimal("750000")));
        assertEquals(0, openResp.getMontantRenflouementSolidarite().compareTo(new BigDecimal("150000")));
        assertEquals(1L, openResp.getNbMembresActifs());

        // Vérifier dette membre mise à jour et état passe à "non a jour"
        Membre membreApresOuverture = membreRepository.findById(membre.getId()).orElseThrow();
        assertEquals(0, membreApresOuverture.getDetteSolidarite().compareTo(new BigDecimal("150000")));
        assertEquals(0, membreApresOuverture.getDetteInscription().compareTo(new BigDecimal("750000")));
        assertEquals("non a jour", membreApresOuverture.getEtat());

        // 4. Tenter d'ouvrir un autre exercice (doit échouer)
        assertThrows(IllegalStateException.class, () -> {
            exerciceService.ouvrirExercice(false);
        });

        // 5. Simuler un prêt en cours pour tester la clôture et l'ouverture forcée
        membreApresOuverture.setEpargne(new BigDecimal("10000.00"));
        membreApresOuverture.setDetteInscription(BigDecimal.ZERO);
        membreApresOuverture.setDetteSolidarite(BigDecimal.ZERO);
        membreApresOuverture.setInscriptionPayee(true);
        membreApresOuverture.setSolidaritePayee(true);
        membreApresOuverture.setEtat("a jour");
        membreRepository.save(membreApresOuverture);

        // Alimenter la caisse
        ParametresGeneraux params = parametresGenerauxRepository.findBySingletonGuard((byte) 1).orElseThrow();
        params.setCaisseEpargnes(new BigDecimal("100000.00"));
        parametresGenerauxRepository.save(params);

        // Emprunt finalisé atomiquement par la Secrétaire Générale.
        Sortie sortie = sortieService.demanderPret(membre.getId(), new BigDecimal("1000.00"));
        sortieService.accepterSg(sortie.getId());

        // Clôturer l'exercice doit échouer car un prêt est en cours
        assertThrows(IllegalStateException.class, () -> {
            exerciceService.cloturerExercice();
        });

        // 6. Rembourser le prêt pour pouvoir clôturer l'exercice
        List<Pret> prets = pretRepository.findByMembreIdAndStatut(membre.getId(), "non rembourse");
        assertEquals(1, prets.size());
        Pret pret = prets.get(0);

        Remboursement remb = remboursementService.demanderRemboursement(pret.getId(), pret.getMontantARembourser());
        remboursementService.validerRemboursement(remb.getId());

        // Clôturer l'exercice doit maintenant réussir
        Exercice closed = exerciceService.cloturerExercice();
        assertEquals("ferme", closed.getStatut());
        assertNotNull(closed.getDateFermeture());

        // 7. Simuler une dette et tester l'ouverture normale vs forcée
        // On recrée un prêt non remboursé directement dans le repository
        Pret pret2 = Pret.builder()
                .id(UUID.randomUUID().toString())
                .montant(new BigDecimal("1000.00"))
                .montantARembourser(new BigDecimal("1030.00"))
                .datePret(LocalDateTime.now())
                .dateEcheance(LocalDateTime.now().plusMonths(3))
                .membre(membre)
                .exercice(exerciceEnCours)
                .raison("pret")
                .statut("non rembourse")
                .build();
        pretRepository.save(pret2);

        // Ouvrir normalement doit échouer car prêt en cours
        assertThrows(IllegalStateException.class, () -> {
            exerciceService.ouvrirExercice(false);
        });

        // Ouvrir avec force doit réussir
        ExerciceCreationResponse forceOpenResp = exerciceService.ouvrirExercice(true);
        assertNotNull(forceOpenResp.getExercice());
        assertEquals("en cours", forceOpenResp.getExercice().getStatut());
    }

    @Test
    void testRenflouementSolidariteDeduitSoldeCaisse() {
        Membre membre = Membre.builder()
                .nom("Nganhou")
                .prenom("Jean")
                .couriel("jean.nganhou.test@univ-yaounde1.cm")
                .telephone("677222333")
                .motDePasse("MonMot2Passe!")
                .compteVerifie(true)
                .detteSolidarite(BigDecimal.ZERO)
                .detteInscription(BigDecimal.ZERO)
                .etat("a jour")
                .build();
        membreRepository.save(membre);

        ParametresGeneraux params = parametresGenerauxRepository.findBySingletonGuard((byte) 1).orElseThrow();
        params.setCaisseSolidarites(new BigDecimal("40000.00"));
        parametresGenerauxRepository.save(params);

        ExerciceCreationResponse openResp = exerciceService.ouvrirExercice(false);

        // cible = 150000 × 1 ; à renflouer = 150000 − 40000 = 110000
        assertEquals(0, openResp.getMontantRenflouementSolidarite().compareTo(new BigDecimal("110000")));
        assertEquals(0, openResp.getPartSolidarite().compareTo(new BigDecimal("110000")));

        Membre apres = membreRepository.findById(membre.getId()).orElseThrow();
        assertEquals(0, apres.getDetteSolidarite().compareTo(new BigDecimal("110000")));
    }

    @Test
    void testParametresMiseAJourPartielleEtBornes() {
        ParametresGeneraux existing = parametresGenerauxRepository
                .findBySingletonGuard((byte) 1)
                .orElseThrow();

        ParametresGeneraux partielle = ParametresGeneraux.builder()
                .montantInscription(new BigDecimal("55000.00"))
                .build();

        ParametresGeneraux updated = parametresGenerauxService.updateParametres(partielle);
        assertEquals(0, new BigDecimal("55000.00").compareTo(updated.getMontantInscription()));
        assertEquals(12, updated.getNbMoisRenflouement());
        assertEquals(0, new BigDecimal("150000.00").compareTo(updated.getMontantSolidarite()));

        ParametresGeneraux invalide = ParametresGeneraux.builder()
                .nbMoisRenflouement(25)
                .build();
        assertThrows(IllegalArgumentException.class,
                () -> parametresGenerauxService.updateParametres(invalide));

        ParametresGeneraux negatif = ParametresGeneraux.builder()
                .montantSolidarite(new BigDecimal("-1.00"))
                .build();
        assertThrows(IllegalArgumentException.class,
                () -> parametresGenerauxService.updateParametres(negatif));
    }

    @Test
    void testSuppressionExerciceInterditeQuandEnCoursOuFerme() {
        Exercice actif = Exercice.builder()
                .id(UUID.randomUUID().toString())
                .dateOuverture(LocalDateTime.now())
                .statut("en cours")
                .build();
        actif = exerciceRepository.save(actif);
        final String actifId = actif.getId();

        assertThrows(IllegalStateException.class,
                () -> exerciceService.supprimerExercice(actifId));

        actif.setStatut("ferme");
        actif.setDateFermeture(LocalDateTime.now());
        actif = exerciceRepository.save(actif);

        assertThrows(IllegalStateException.class,
                () -> exerciceService.supprimerExercice(actifId));
    }

    @Test
    public void testPenaliteEtNotification() {
        // 1. Initialiser un membre avec de l'épargne et de la dette
        Membre membre = Membre.builder()
                .nom("TestPenalite")
                .prenom("Jean")
                .couriel("jean.penalite@test.com")
                .motDePasse(passwordService.encode("password123"))
                .telephone("+237677111223")
                .compteVerifie(true)
                .inscriptionPayee(true)
                .solidaritePayee(true)
                .detteSolidarite(BigDecimal.ZERO)
                .detteInscription(BigDecimal.ZERO)
                .epargne(new BigDecimal("50000.00")) // 50 000 d'épargne
                .dette(new BigDecimal("10000.00")) // 10 000 de dette restante
                .etat("a jour")
                .build();
        membre = membreRepository.save(membre);
        ouvrirExercicePourTests();

        // Mettre à jour la caisse d'épargnes générale pour refléter l'épargne du membre
        ParametresGeneraux params = parametresGenerauxRepository.findAll().get(0);
        params.setCaisseEpargnes(new BigDecimal("100000.00"));
        parametresGenerauxRepository.save(params);

        // 2. Créer un prêt en retard (date d'échéance hier)
        Pret pretEnRetard = Pret.builder()
                .id(UUID.randomUUID().toString())
                .montant(new BigDecimal("10000.00"))
                .montantARembourser(new BigDecimal("10300.00"))
                .datePret(LocalDateTime.now().minusMonths(4))
                .dateEcheance(LocalDateTime.now().minusDays(1)) // hier
                .membre(membre)
                .exercice(exerciceEnCours)
                .raison("pret")
                .statut("non rembourse")
                .build();
        pretEnRetard = pretRepository.save(pretEnRetard);

        // 3. Créer un prêt futur (non éligible à la pénalité)
        Pret pretFutur = Pret.builder()
                .id(UUID.randomUUID().toString())
                .montant(new BigDecimal("10000.00"))
                .montantARembourser(new BigDecimal("10300.00"))
                .datePret(LocalDateTime.now())
                .dateEcheance(LocalDateTime.now().plusMonths(3)) // dans 3 mois
                .membre(membre)
                .exercice(exerciceEnCours)
                .raison("pret")
                .statut("non rembourse")
                .build();
        pretFutur = pretRepository.save(pretFutur);

        // 4. Tester la notification / vérification d'échéances
        remboursementService.verifierEcheancesEtNotifier();

        // 5. Tester l'application de pénalité sur le prêt futur (doit échouer)
        final String pretFuturId = pretFutur.getId();
        assertThrows(IllegalStateException.class, () -> {
            remboursementService.appliquerPenalite(pretFuturId);
        });

        // 6. Tester l'application de la pénalité sur le prêt en retard (doit réussir)
        remboursementService.appliquerPenalite(pretEnRetard.getId());

        // Vérifications
        // Pénalité fixe = 15 000
        // Intérêts = 10 000 * 0.03 = 300
        // Total pénalité = 15 300
        // Épargne attendue = 50 000 - 15 300 = 34 700
        Membre updatedMembre = membreRepository.findById(membre.getId()).orElseThrow();
        assertEquals(0, new BigDecimal("34700.00").compareTo(updatedMembre.getEpargne()));

        // Caisse épargnes attendue = 100 000 - 15 300 = 84 700
        ParametresGeneraux updatedParams = parametresGenerauxRepository.findById(params.getId()).orElseThrow();
        assertEquals(0, new BigDecimal("84700.00").compareTo(updatedParams.getCaisseEpargnes()));

        // 7. Tester l'application de la pénalité avec solde insuffisant (doit échouer)
        updatedMembre.setEpargne(new BigDecimal("5000.00"));
        membreRepository.save(updatedMembre);

        final String pretEnRetardId = pretEnRetard.getId();
        assertThrows(IllegalStateException.class, () -> {
            remboursementService.appliquerPenalite(pretEnRetardId);
        });
    }

    private Membre creerMembreSecurite(String couriel) {
        return membreRepository.save(Membre.builder()
                .nom("TEST")
                .prenom("Securite")
                .couriel(couriel)
                .telephone("677000001")
                .motDePasse(passwordService.encode("Password123!"))
                .compteVerifie(true)
                .inscriptionPayee(true)
                .solidaritePayee(true)
                .detteSolidarite(BigDecimal.ZERO)
                .detteInscription(BigDecimal.ZERO)
                .epargne(BigDecimal.ZERO)
                .interet(BigDecimal.ZERO)
                .dette(BigDecimal.ZERO)
                .etat("a jour")
                .build());
    }

    private void creerPosteSecurite(Membre membre, IntitulePoste intitule, String login) {
        posteRepository.save(Poste.builder()
                .intitule(intitule)
                .login(login)
                .motDePasse(passwordService.encode("Password123!"))
                .membre(membre)
                .build());
    }

    private String loginToken(String url, String login, String password) throws Exception {
        MvcResult result = mockMvc.perform(post(url)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"login\":\"" + login + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return new ObjectMapper().readTree(result.getResponse().getContentAsString()).get("accessToken").asText();
    }

    @Test
    void testSecuriteSansJeton401() throws Exception {
        Membre membre = creerMembreSecurite("securite.a@test.com");

        mockMvc.perform(get("/api/membres"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/membres/" + membre.getId()))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/auth/assistant")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"bonjour\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void testSecuriteAccesAutoriseRoleInterditEtAutreMembre() throws Exception {
        Membre membreA = creerMembreSecurite("securite.alice@test.com");
        Membre membreB = creerMembreSecurite("securite.bob@test.com");
        creerPosteSecurite(membreA, IntitulePoste.SECRETAIRE_GENERAL, "sg.securite@test.com");
        creerPosteSecurite(membreB, IntitulePoste.PRESIDENT, "president.securite@test.com");

        String tokenMembre = loginToken("/api/auth/login-membre", "securite.alice@test.com", "Password123!");
        String tokenSg = loginToken("/api/auth/login-administration", "sg.securite@test.com", "Password123!");
        String tokenPresident = loginToken("/api/auth/login-administration", "president.securite@test.com", "Password123!");

        mockMvc.perform(get("/api/membres").header("Authorization", "Bearer " + tokenSg))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/membres/" + membreA.getId()).header("Authorization", "Bearer " + tokenMembre))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/membres/" + membreB.getId()).header("Authorization", "Bearer " + tokenMembre))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/membres")
                        .header("Authorization", "Bearer " + tokenMembre)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nom\":\"NOUVEAU\",\"prenom\":\"Membre\",\"couriel\":\"securite.nouveau@test.com\",\"telephone\":\"677000002\",\"inscriptionPayee\":false}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/membres")
                        .header("Authorization", "Bearer " + tokenSg)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nom\":\"NOUVEAU\",\"prenom\":\"Membre\",\"couriel\":\"securite.nouveau@test.com\",\"telephone\":\"677000002\",\"inscriptionPayee\":false}"))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/exercices/ouvrir")
                        .header("Authorization", "Bearer " + tokenPresident)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void testSecuriteJetonFalsifie401() throws Exception {
        creerMembreSecurite("securite.falsifie@test.com");
        String token = loginToken("/api/auth/login-membre", "securite.falsifie@test.com", "Password123!");
        String falsified = token.substring(0, token.length() - 3) + "xxx";

        mockMvc.perform(get("/api/membres").header("Authorization", "Bearer " + falsified))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void membreDesactiveNePeutPasSeConnecterNiRenouvelerSaSession() throws Exception {
        Membre membre = creerMembreSecurite("securite.inactif@test.com");
        membre.setActif(false);
        membreRepository.save(membre);

        assertTrue(membreService.loginMembre("securite.inactif@test.com", "Password123!").isEmpty());
        String refreshToken = jwtService.generateRefreshToken(membre.getId(), "MEMBER", membre.getId());
        mockMvc.perform(post("/api/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"" + refreshToken + "\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void testPinHacheEtBlocageApresEssaisRepetes() {
        Membre membre = creerMembreSecurite("securite.pin@test.com");

        membreService.definirPin(membre.getId(), "1234");

        Membre relu = membreRepository.findById(membre.getId()).orElseThrow();
        assertNotEquals("1234", relu.getPinHash());
        assertTrue(relu.getPinHash().startsWith("$2"));

        for (int i = 0; i < 5; i++) {
            assertFalse(membreService.verifierPin(membre.getId(), "9999"));
        }
        assertThrows(IllegalStateException.class, () -> membreService.verifierPin(membre.getId(), "1234"));
    }
}
