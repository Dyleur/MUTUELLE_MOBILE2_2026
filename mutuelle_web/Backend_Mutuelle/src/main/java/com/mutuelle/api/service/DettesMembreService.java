package com.mutuelle.api.service;

import com.mutuelle.api.dto.DettesResponse;
import com.mutuelle.api.entity.Membre;
import com.mutuelle.api.entity.Pret;
import com.mutuelle.api.entity.TypeOperation;
import com.mutuelle.api.repository.MembreRepository;
import com.mutuelle.api.repository.OperationRepository;
import com.mutuelle.api.repository.PretRepository;
import com.mutuelle.api.repository.RemboursementRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

/**
 * Vue consolidée des dettes d'un membre — besoin BF-21, lot L16.
 *
 * <p>« Les trois dettes exposées par une même ressource, sans confusion entre
 * elles » (Cadrage DG-02 §7). Chaque valeur est lue à sa source et jamais
 * recomposée à partir d'un agrégat non pertinent :</p>
 * <ul>
 *   <li><strong>solidarité</strong> : {@code membres.dette_solidarite} ;</li>
 *   <li><strong>inscription</strong> : {@code membres.dette_inscription} ;</li>
 *   <li><strong>emprunt</strong> : somme, prêt par prêt, du montant à
 *       rembourser diminué des remboursements <em>validés</em> de ce prêt —
 *       jamais la dette agrégée du membre (Contrat API API-02 §6.5) ;</li>
 *   <li><strong>renflouement</strong> : somme des écritures RENFLOUEMENT
 *       restant dues au journal.</li>
 * </ul>
 *
 * <p><strong>Écart constaté et signalé, non corrigé ici.</strong> Le schéma
 * réel ne porte aucune table de dette de renflouement : à l'ouverture d'un
 * exercice, {@code ExerciceService} ajoute la part de renflouement directement
 * à {@code dette_inscription} et à {@code dette_solidarite}. La dette de
 * renflouement propre vaut donc zéro tant que le lot L11 (table V24) n'est pas
 * livré ; ce n'est pas une valeur neutre de commodité mais le total exact des
 * renflouements enregistrés comme tels. Les deux postes qui la portent
 * aujourd'hui sont exposés séparément dans la même réponse.</p>
 */
@Service
public class DettesMembreService {

    /** Statut d'un remboursement validé dans la base réelle. */
    private static final String REMBOURSEMENT_VALIDE = "valide_tr";

    /** Statut d'un prêt non soldé dans la base réelle. */
    private static final String PRET_NON_SOLDE = "non rembourse";

    @Autowired
    private MembreRepository membreRepository;

    @Autowired
    private PretRepository pretRepository;

    @Autowired
    private RemboursementRepository remboursementRepository;

    @Autowired
    private OperationRepository operationRepository;

    /**
     * @throws IllegalArgumentException si le membre est inconnu (404 côté API)
     */
    @Transactional(readOnly = true)
    public DettesResponse dettesDuMembre(String membreId) {
        Membre membre = membreRepository.findById(membreId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Aucun membre ne porte l'identifiant " + membreId + "."));

        BigDecimal detteSolidarite = valeur(membre.getDetteSolidarite());
        BigDecimal detteInscription = valeur(membre.getDetteInscription());
        BigDecimal detteEmprunt = resteDuEmprunts(membreId);
        BigDecimal detteRenflouement = resteDuRenflouement(membreId);

        BigDecimal total = detteSolidarite
                .add(detteInscription)
                .add(detteEmprunt)
                .add(detteRenflouement);

        return DettesResponse.builder()
                .membreId(membreId)
                .detteSolidarite(detteSolidarite)
                .detteInscription(detteInscription)
                .detteEmprunt(detteEmprunt)
                .detteRenflouement(detteRenflouement)
                .total(total)
                .build();
    }

    /**
     * Reste dû d'emprunt, calculé prêt par prêt à partir des remboursements
     * validés de chaque prêt. Aucun solde négatif n'est produit.
     */
    @Transactional(readOnly = true)
    public BigDecimal resteDuEmprunts(String membreId) {
        List<Pret> prets = pretRepository.findByMembreIdAndStatut(membreId, PRET_NON_SOLDE);
        BigDecimal total = BigDecimal.ZERO;
        for (Pret pret : prets) {
            BigDecimal rembourse = valeur(
                    remboursementRepository.sumMontantByPretIdAndStatut(pret.getId(), REMBOURSEMENT_VALIDE));
            BigDecimal reste = valeur(pret.getMontantARembourser()).subtract(rembourse);
            if (reste.compareTo(BigDecimal.ZERO) > 0) {
                total = total.add(reste);
            }
        }
        return total;
    }

    /**
     * Dette de renflouement : écritures RENFLOUEMENT inscrites au journal pour
     * ce membre. Vaut zéro tant que le lot L11 n'en produit aucune.
     */
    private BigDecimal resteDuRenflouement(String membreId) {
        BigDecimal paye = BigDecimal.ZERO;
        for (var operation : operationRepository.findByMembreIdOrderByDateOperationDesc(membreId)) {
            if (operation.getTypeOperation() == TypeOperation.RENFLOUEMENT) {
                paye = paye.add(valeur(operation.getMontant()));
            }
        }
        // Le montant dû provient de la table de renflouement du lot L11 ; tant
        // qu'elle n'existe pas, aucun dû n'est enregistré et le reste est nul.
        BigDecimal du = BigDecimal.ZERO;
        BigDecimal reste = du.subtract(paye);
        return reste.compareTo(BigDecimal.ZERO) > 0 ? reste : BigDecimal.ZERO;
    }

    private static BigDecimal valeur(BigDecimal montant) {
        return montant != null ? montant : BigDecimal.ZERO;
    }
}
