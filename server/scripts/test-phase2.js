const http = require('http');
const app = require('../src/app');
const prisma = require('../src/utils/prismaClient');
const { smsAdapter } = require('../src/adapters/smsAdapter');

async function testPhase2() {
  console.log('=== RUNNING PHASE 2 VERIFICATION TESTS ===');

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  const baseUrl = `http://localhost:${port}`;
  console.log(`[Test Server] Running on ephemeral port: ${port}`);

  try {
    // 1. Health check & Single-Service Serving
    console.log('[Test 1] Testing /api/health and SPA static serving...');
    const healthRes = await fetch(`${baseUrl}/api/health`);
    const healthData = await healthRes.json();
    if (healthData.status !== 'healthy') throw new Error('Health check failed');
    console.log('✔ Health check OK:', healthData.platform);

    const spaRes = await fetch(`${baseUrl}/`);
    const spaHtml = await spaRes.text();
    if (!spaHtml.includes('ReliefHub')) throw new Error('SPA index.html not served properly');
    console.log('✔ Single-service Express serves built React SPA cleanly');

    // 2. 1-Tap Emergency SOS creation
    console.log('[Test 2] Testing 1-Tap SOS creation...');
    const testUuid = `test-sos-${Date.now()}`;
    const sosRes = await fetch(`${baseUrl}/api/requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        uuid: testUuid,
        lat: 12.9759,
        lng: 80.2212,
        address: 'Near Velachery MRTS, Chennai',
        needs: ['RESCUE', 'FOOD'],
        peopleCount: 3,
        elderlyCount: 1,
        childrenCount: 1,
        phone: '+919840112233',
        contactName: 'Selvam',
        originalCreatedAt: new Date().toISOString()
      })
    });
    const sosData = await sosRes.json();
    if (sosRes.status !== 201 || !sosData.trackingId) {
      throw new Error('SOS creation failed: ' + JSON.stringify(sosData));
    }
    const trackingId = sosData.trackingId;
    console.log(`✔ Emergency SOS registered successfully! Tracking ID: ${trackingId}, Priority Score: ${sosData.request.priorityScore}`);

    // 3. Idempotency Check with identical UUID
    console.log('[Test 3] Testing idempotency with repeated UUID...');
    const dupRes = await fetch(`${baseUrl}/api/requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        uuid: testUuid,
        lat: 12.9759,
        lng: 80.2212,
        needs: ['RESCUE'],
        peopleCount: 3
      })
    });
    const dupData = await dupRes.json();
    if (dupRes.status !== 200 || dupData.request.trackingId !== trackingId) {
      throw new Error('Idempotency failed: ' + JSON.stringify(dupData));
    }
    console.log('✔ Server idempotency verified! Existing record returned without duplicate');

    // 4. Public Tracking by Tracking ID
    console.log('[Test 4] Testing public tracking status endpoint...');
    const trackRes = await fetch(`${baseUrl}/api/requests/track/${trackingId}`);
    const trackData = await trackRes.json();
    if (!trackData.request || trackData.request.status !== 'REPORTED') {
      throw new Error('Tracking fetch failed');
    }
    console.log(`✔ Tracking view verified! Status: ${trackData.request.status}, Timeline nodes: ${trackData.request.statusHistories.length}`);

    // 5. Citizen Cancel / Update: "I'm safe"
    console.log('[Test 5] Testing citizen resolution ("I am safe")...');
    const safeRes = await fetch(`${baseUrl}/api/requests/track/${trackingId}/safe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'Citizen evacuated to high ground' })
    });
    const safeData = await safeRes.json();
    if (safeData.request.status !== 'RESOLVED') {
      throw new Error('Mark safe failed');
    }
    console.log('✔ Citizen marked as safe verified! Status transitioned to RESOLVED');

    // 6. Audio upload & Speech-to-Text mock adapter
    console.log('[Test 6] Testing audio upload and Speech-to-Text mock adapter...');
    const dummyAudioBuffer = Buffer.from('RIFF....WAVEfmt ....data....mock-audio-pcm');
    const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
    const audioPayload = Buffer.concat([
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="language"\r\n\r\nen\r\n`),
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="audio"; filename="emergency_voice.webm"\r\nContent-Type: audio/webm\r\n\r\n`),
      dummyAudioBuffer,
      Buffer.from(`\r\n--${boundary}--\r\n`)
    ]);

    const audioRes = await fetch(`${baseUrl}/api/requests/upload-audio`, {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`
      },
      body: audioPayload
    });
    const audioData = await audioRes.json();
    if (!audioData.audioUrl || !audioData.transcript) {
      throw new Error('Voice upload/transcription failed: ' + JSON.stringify(audioData));
    }
    console.log(`✔ Audio storage and STT adapter verified! URL: ${audioData.audioUrl}, Transcript: "${audioData.transcript.substring(0, 50)}..."`);

    // 7. Alerts & Nearby Help points
    console.log('[Test 7] Testing nearby help points & live disaster weather...');
    const helpRes = await fetch(`${baseUrl}/api/alerts/nearby-help`);
    const helpData = await helpRes.json();
    if (!helpData.helpPoints || helpData.helpPoints.length < 5) {
      throw new Error('Help points missing');
    }
    console.log(`✔ Nearby help points verified: ${helpData.helpPoints.length} active relief centers retrieved`);

    const weatherRes = await fetch(`${baseUrl}/api/alerts/weather`);
    const weatherData = await weatherRes.json();
    if (!weatherData.weather || weatherData.weather.severity !== 'RED_ALERT') {
      throw new Error('Weather advisory missing');
    }
    console.log(`✔ Weather advisory verified: ${weatherData.weather.condition} (${weatherData.weather.rainfallRateMmPerHour} mm/hr)`);

    // 8. SMS Mock Adapter
    console.log('[Test 8] Testing SMS Adapter...');
    await smsAdapter.sendSms({
      to: '+919840112233',
      body: `ReliefHub Alert: Rescue team dispatched for tracking ID ${trackingId}`
    });
    const smsHistory = smsAdapter.getHistory();
    if (smsHistory.length === 0) throw new Error('SMS log empty');
    console.log(`✔ SMS mock adapter verified! Sent: "${smsHistory[0].body}"`);

    console.log('=== ALL PHASE 2 CHECKS PASSED SUCCESSFULLY ===');
  } finally {
    server.close();
    await prisma.$disconnect();
  }
}

testPhase2().catch((err) => {
  console.error('Phase 2 test failed:', err);
  process.exit(1);
});
