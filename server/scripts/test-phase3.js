const prisma = require('../src/utils/prismaClient');

async function testPhase3() {
  console.log('=== RUNNING PHASE 3 VERIFICATION TESTS (COORDINATOR DASHBOARD & STATE MACHINE) ===');
  const baseUrl = 'http://localhost:5000';

  // 1. Get Coordinator Token
  console.log('[Test 1] Authenticating as Coordinator...');
  const loginRes = await fetch(`${baseUrl}/api/auth/demo-login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'COORDINATOR' })
  });
  const loginData = await loginRes.json();
  if (!loginData.token) throw new Error('Coordinator login failed');
  const token = loginData.token;
  console.log('✔ Logged in as:', loginData.user.name, `(${loginData.user.role})`);

  // 2. Fetch Requests List & Verify Privacy Unmasking
  console.log('[Test 2] Fetching requests list with Coordinator token...');
  const reqListRes = await fetch(`${baseUrl}/api/requests`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const reqListData = await reqListRes.json();
  if (!reqListData.requests || reqListData.requests.length === 0) {
    throw new Error('No requests returned');
  }
  const firstReq = reqListData.requests[0];
  // Coordinator should see unmasked phone
  if (firstReq.phone && firstReq.phone.includes('****')) {
    throw new Error('Phone should be unmasked for coordinator');
  }
  console.log(`✔ Retrieved ${reqListData.requests.length} requests. Unmasked contact verified: ${firstReq.phone || 'N/A'}`);

  // 3. Fetch Flood Zones
  console.log('[Test 3] Fetching Chennai flood zones...');
  const zoneRes = await fetch(`${baseUrl}/api/zones`);
  const zoneData = await zoneRes.json();
  if (!zoneData.zones || zoneData.zones.length < 3) {
    throw new Error('Expected at least 3 flood zones');
  }
  const zoneNames = zoneData.zones.map(z => z.name);
  console.log('✔ Flood zones retrieved for map rendering:', zoneNames.join(', '));

  // 4. Create a fresh test request for State Machine workflow testing
  console.log('[Test 4] Creating a new test request for State Machine transition testing...');
  const testUuid = `sm-test-${Date.now()}`;
  const createRes = await fetch(`${baseUrl}/api/requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      uuid: testUuid,
      lat: 12.9759,
      lng: 80.2212,
      address: 'Velachery Main Road Inundation',
      needs: ['RESCUE', 'MEDICAL'],
      peopleCount: 4,
      phone: '+919840998877',
      contactName: 'Sundaram',
      audioUrl: '/uploads/mock_test_audio.webm',
      transcript: 'Water at 4 feet, need boat rescue immediately.'
    })
  });
  const createData = await createRes.json();
  const testRequest = createData.request;
  const requestId = testRequest.id;
  console.log(`✔ Test request created: ${testRequest.trackingId} (Initial Status: ${testRequest.status})`);

  // 5. Test State Machine: Invalid Transition Rejection
  console.log('[Test 5] Testing State Machine: Attempting illegal transition REPORTED -> RESOLVED...');
  const illegalRes = await fetch(`${baseUrl}/api/requests/${requestId}/transition`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ toStatus: 'RESOLVED', reason: 'Attempt illegal jump' })
  });
  const illegalData = await illegalRes.json();
  if (illegalRes.status !== 400 || !illegalData.error) {
    throw new Error('State machine failed to reject invalid transition: ' + JSON.stringify(illegalData));
  }
  console.log('✔ State machine successfully rejected illegal transition with 400 Bad Request:', illegalData.error);

  // 6. Test Valid Transition 1: REPORTED -> VERIFIED
  console.log('[Test 6] Testing Valid Transition 1: REPORTED -> VERIFIED...');
  const verifyRes = await fetch(`${baseUrl}/api/requests/${requestId}/transition`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ toStatus: 'VERIFIED', reason: 'Coordinator verified urgent trapped status' })
  });
  const verifyData = await verifyRes.json();
  if (verifyRes.status !== 200 || verifyData.request.status !== 'VERIFIED') {
    throw new Error('Transition to VERIFIED failed: ' + JSON.stringify(verifyData));
  }
  console.log('✔ Request successfully transitioned to VERIFIED! StatusHistory nodes:', verifyData.request.statusHistories.length);

  // 7. Test Valid Transition 2: VERIFIED -> ASSIGNED
  console.log('[Test 7] Testing Valid Transition 2: VERIFIED -> ASSIGNED...');
  const assignRes = await fetch(`${baseUrl}/api/requests/${requestId}/transition`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ toStatus: 'ASSIGNED', reason: 'Velachery Boat Unit 1 dispatched' })
  });
  const assignData = await assignRes.json();
  if (assignRes.status !== 200 || assignData.request.status !== 'ASSIGNED') {
    throw new Error('Transition to ASSIGNED failed');
  }
  console.log('✔ Request successfully transitioned to ASSIGNED!');

  // 8. Test Valid Transition 3: ASSIGNED -> IN_PROGRESS
  console.log('[Test 8] Testing Valid Transition 3: ASSIGNED -> IN_PROGRESS...');
  const progressRes = await fetch(`${baseUrl}/api/requests/${requestId}/transition`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ toStatus: 'IN_PROGRESS', reason: 'Rescue boat reached coordinates' })
  });
  const progressData = await progressRes.json();
  if (progressRes.status !== 200 || progressData.request.status !== 'IN_PROGRESS') {
    throw new Error('Transition to IN_PROGRESS failed');
  }
  console.log('✔ Request successfully transitioned to IN_PROGRESS!');

  // 9. Test Valid Transition 4: IN_PROGRESS -> RESOLVED
  console.log('[Test 9] Testing Valid Transition 4: IN_PROGRESS -> RESOLVED...');
  const resolveRes = await fetch(`${baseUrl}/api/requests/${requestId}/transition`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ toStatus: 'RESOLVED', reason: 'All 4 people safely transferred to shelter' })
  });
  const resolveData = await resolveRes.json();
  if (resolveRes.status !== 200 || resolveData.request.status !== 'RESOLVED') {
    throw new Error('Transition to RESOLVED failed');
  }
  console.log('✔ Request successfully transitioned to RESOLVED! Full lifecycle complete');

  // 10. Test Audio Audit Logging
  console.log('[Test 10] Testing Privacy Audit: Audio playback event...');
  const audioAuditRes = await fetch(`${baseUrl}/api/requests/${requestId}/audit-audio`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!audioAuditRes.ok) throw new Error('Audio audit failed');
  console.log('✔ Audio access successfully logged');

  // 11. Inspect Immutable Audit Log
  console.log('[Test 11] Inspecting Append-Only Audit Trail...');
  const auditRes = await fetch(`${baseUrl}/api/audit-logs?limit=10`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const auditData = await auditRes.json();
  if (!auditData.logs || auditData.logs.length === 0) {
    throw new Error('Audit logs empty');
  }
  const loggedActions = auditData.logs.map(l => l.action);
  console.log('✔ Audit log entries recorded:', loggedActions.slice(0, 5).join(', '));

  console.log('=== ALL PHASE 3 CHECKS PASSED SUCCESSFULLY ===');
}

testPhase3()
  .catch((err) => {
    console.error('Phase 3 test failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
