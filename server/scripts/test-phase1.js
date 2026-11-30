const prisma = require('../src/utils/prismaClient');
const bcrypt = require('bcryptjs');
const { generateToken } = require('../src/middleware/auth');
const { calculatePriorityScore } = require('../src/services/priorityScorer');
const { haversineDistance } = require('../src/services/haversine');
const { validateStatusTransition } = require('../src/services/stateMachine');

async function testPhase1() {
  console.log('=== RUNNING PHASE 1 VERIFICATION TESTS ===');

  // 1. Verify User models and passwords
  const citizen = await prisma.user.findUnique({ where: { email: 'citizen@reliefhub.org' } });
  if (!citizen) throw new Error('Citizen user not found');
  const validPass = await bcrypt.compare('relief123', citizen.password);
  if (!validPass) throw new Error('Password hash check failed');
  console.log('✔ User models and bcrypt hashing verified');

  // 2. Verify JWT token generation
  const token = generateToken(citizen);
  if (!token || typeof token !== 'string') throw new Error('Token generation failed');
  console.log('✔ JWT generation verified');

  // 3. Verify Haversine distance
  // Distance between Velachery (12.9759, 80.2212) and Tambaram (12.9249, 80.1000) is approx 14 km
  const dist = haversineDistance(12.9759, 80.2212, 12.9249, 80.1000);
  if (dist < 10 || dist > 20) throw new Error(`Haversine distance unexpected: ${dist}`);
  console.log(`✔ Haversine distance verified: ${dist} km`);

  // 4. Verify Priority Scoring
  // Medical/trapped (40) + 2 vulnerable (10) + in high-risk zone (10) + 4 people (4) = 64
  const score = calculatePriorityScore({
    needs: ['MEDICAL', 'FOOD'],
    peopleCount: 4,
    elderlyCount: 1,
    childrenCount: 1,
    inHighRiskZone: true
  });
  if (score !== 64) throw new Error(`Priority score mismatch: expected 64, got ${score}`);
  console.log(`✔ Priority scoring engine verified: calculated score ${score}`);

  // 5. Verify State Machine
  const validTransition = validateStatusTransition('REPORTED', 'VERIFIED');
  if (!validTransition.valid) throw new Error('Valid transition rejected');
  const invalidTransition = validateStatusTransition('REPORTED', 'RESOLVED');
  if (invalidTransition.valid) throw new Error('Invalid transition was incorrectly accepted');
  console.log('✔ State machine transitions verified');

  // 6. Verify Database records count
  const reqCount = await prisma.request.count();
  const resCount = await prisma.resource.count();
  const zoneCount = await prisma.floodZone.count();
  console.log(`✔ Database counts: ${reqCount} requests, ${resCount} resources, ${zoneCount} flood zones`);

  console.log('=== ALL PHASE 1 CHECKS PASSED SUCCESSFULLY ===');
}

testPhase1()
  .catch(err => {
    console.error('Phase 1 test failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
