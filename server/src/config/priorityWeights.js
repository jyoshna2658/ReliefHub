/**
 * Priority Scoring Weights Configuration
 * ReliefHub Emergency Resource Coordination Platform
 * 
 * Weights are aligned with SDG 11 & SDG 13 disaster response urgency guidelines:
 * - 40 for medical/trapped
 * - 25 for no food/water
 * - 10 for shelter only
 * - +5 per vulnerable person (cap 20)
 * - +10 if waiting over 3 hours
 * - +10 if in a high-risk zone
 * - +1 per person affected (cap 10)
 */

module.exports = {
  needs: {
    MEDICAL_OR_RESCUE: 40,
    FOOD_OR_WATER: 25,
    SHELTER_ONLY: 10,
  },
  vulnerable: {
    pointsPerPerson: 5,
    cap: 20
  },
  waitingTime: {
    hoursThreshold: 3,
    bonusPoints: 10
  },
  highRiskZone: {
    bonusPoints: 10
  },
  peopleAffected: {
    pointsPerPerson: 1,
    cap: 10
  }
};
