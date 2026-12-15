import { mapWebParametres } from "../adapters/webBackendData";

jest.mock("../api/axiosInstance", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    put: jest.fn(),
  },
}));

import { toWebParametres } from "../services/config.service";

describe("paramètres de la mutuelle", () => {
  it("mappe les valeurs réelles du backend vers l’application mobile", () => {
    const mapped = mapWebParametres({
      id: "config-1",
      montantInscription: 50000,
      montantSolidarite: 150000,
      tauxInteretEmprunts: 0.03,
      montantPenaliteRetard: 15000,
      facteurEmprunt: 5,
      dureeMaximaleEmprunt: 3,
      mensualiteRenflouement: 45000,
      nbMoisRenflouement: 12,
      complementRenflouement: 60000,
      forfaitRenflouement: 150000,
      caisseInscriptions: 10000,
      caisseSolidarites: 20000,
      caisseEpargnes: 30000,
    });

    expect(mapped.registrationFeeAmount).toBe(50000);
    expect(mapped.loanInterestRatePercent).toBe(3);
    expect(mapped.facteurEmprunt).toBe(5);
    expect(mapped.nbMoisRenflouement).toBe(12);
    expect(mapped.caisses).toEqual({
      inscriptions: 10000,
      solidarites: 20000,
      epargnes: 30000,
    });
  });

  it("convertit les paramètres mobiles vers les noms de colonnes réelles", () => {
    const payload = toWebParametres({
      registrationFeeAmount: 55000,
      solidarityFeeAmount: 160000,
      loanInterestRatePercent: 4,
      loanPenaltyFixedAmount: 17000,
      facteurEmprunt: 6,
      dureeMaximaleEmprunt: 4,
      mensualiteRenflouement: 47000,
      nbMoisRenflouement: 10,
      complementRenflouement: 65000,
      forfaitRenflouement: 155000,
    });

    expect(payload).toEqual({
      montantInscription: 55000,
      montantSolidarite: 160000,
      tauxInteretEmprunts: 0.04,
      montantPenaliteRetard: 17000,
      facteurEmprunt: 6,
      dureeMaximaleEmprunt: 4,
      mensualiteRenflouement: 47000,
      nbMoisRenflouement: 10,
      complementRenflouement: 65000,
      forfaitRenflouement: 155000,
    });
  });
});
