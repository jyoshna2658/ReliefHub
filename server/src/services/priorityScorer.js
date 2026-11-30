const weights = require('../config/priorityWeights');

/**
 * Calculate Priority Score based on SDG 11 & SDG 13 emergency criteria:
 * - 40 for medical/trapped
 * - 25 for no food/water
 * - 10 for shelter only
 * - +5 per vulnerable person (cap 20)
 * - +10 if waiting over 3 hours
 * - +10 if in a high-risk zone
 * - +1 per person affected (cap 10)
 * 
 * @param {Object} params
 * @param {string[]|string} params.needs - Array of needs e.g. ['MEDICAL', 'FOOD']
 * @param {number} [params.peopleCount=1]
 * @param {number} [params.elderlyCount=0]
 * @param {number} [params.childrenCount=0]
 * @param {number} [params.pregnantCount=0]
 * @param {number} [params.disabledCount=0]
 * @param {Date|string} [params.createdAt]
 * @param {boolean} [params.inHighRiskZone=false]
 * @returns {number} calculated priority score
 */
function calculatePriorityScore({
  needs = [],
  peopleCount = 1,
  elderlyCount = 0,
  childrenCount = 0,
  pregnantCount = 0,
  disabledCount = 0,
  createdAt = new Date(),
  inHighRiskZone = false
}) {
  let score = 0;
  const parsedNeeds = Array.isArray(needs) ? needs : (typeof needs === 'string' ? JSON.parse(needs || '[]') : []);
  const upperNeeds = parsedNeeds.map(n => String(n).toUpperCase());

  // 1. Base need urgency
  if (upperNeeds.includes('MEDICAL') || upperNeeds.includes('RESCUE')) {
    score += weights.needs.MEDICAL_OR_RESCUE;
  } else if (upperNeeds.includes('FOOD') || upperNeeds.includes('WATER')) {
    score += weights.needs.FOOD_OR_WATER;
  } else if (upperNeeds.includes('SHELTER')) {
    score += weights.needs.SHELTER_ONLY;
  }

  // 2. Vulnerable count bonus (+5 each, cap 20)
  const totalVulnerable = (Number(elderlyCount) || 0) +
                          (Number(childrenCount) || 0) +
                          (Number(pregnantCount) || 0) +
                          (Number(disabledCount) || 0);
  const vulnerableBonus = Math.min(totalVulnerable * weights.vulnerable.pointsPerPerson, weights.vulnerable.cap);
  score += vulnerableBonus;

  // 3. Waiting time bonus (+10 if waiting > 3 hours)
  const createdTime = new Date(createdAt).getTime();
  const now = Date.now();
  const waitingHours = (now - createdTime) / (1000 * 60 * 60);
  if (waitingHours >= weights.waitingTime.hoursThreshold) {
    score += weights.waitingTime.bonusPoints;
  }

  // 4. High-risk flood zone bonus (+10)
  if (inHighRiskZone) {
    score += weights.highRiskZone.bonusPoints;
  }

  // 5. Total people affected bonus (+1 each, cap 10)
  const peopleBonus = Math.min((Number(peopleCount) || 1) * weights.peopleAffected.pointsPerPerson, weights.peopleAffected.cap);
  score += peopleBonus;

  return Math.round(score * 10) / 10;
}

module.exports = {
  calculatePriorityScore
};
