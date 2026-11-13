process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_phase1_eatlays_2026';

const { registerUser } = require('./server/src/controllers/authController');
const { 
  recordConsent, 
  getPrivacyPreferences, 
  updateMarketingPreferences, 
  getConsentHistory, 
  exportUserData, 
  submitPrivacyRequest 
} = require('./server/src/controllers/privacyController');

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
    send(data) {
      this.body = data;
      return this;
    },
    setHeader(key, val) {
      this.headers[key] = val;
      return this;
    }
  };
}

async function runTests() {
  console.log('--- Starting EatLays Phase 1 In-Memory Unit & Integration Tests ---');
  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  [PASS] ${message}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${message}`);
      failed++;
    }
  }

  // 1. Registration fails if termsAccepted is false
  {
    const req = {
      body: {
        name: 'John Doe',
        email: 'john_noterms@test.com',
        password: 'Password123!',
        termsAccepted: false,
        privacyPolicyAcknowledged: true,
      },
      headers: {}
    };
    const res = createMockRes();
    await registerUser(req, res);
    assert(
      res.statusCode === 400 && res.body?.message?.includes('Privacy Notice and accept the Terms'),
      'Registration blocked (400) when Terms & Conditions are not accepted'
    );
  }

  // 2. Registration fails if privacyPolicyAcknowledged is false
  {
    const req = {
      body: {
        name: 'John Doe',
        email: 'john_noprivacy@test.com',
        password: 'Password123!',
        termsAccepted: true,
        privacyPolicyAcknowledged: false,
      },
      headers: {}
    };
    const res = createMockRes();
    await registerUser(req, res);
    assert(
      res.statusCode === 400 && res.body?.message?.includes('Privacy Notice and accept the Terms'),
      'Registration blocked (400) when Privacy Notice is not acknowledged'
    );
  }

  // 3. Registration fails if both are missing
  {
    const req = {
      body: {
        name: 'John Doe',
        email: 'john_neither@test.com',
        password: 'Password123!',
      },
      headers: {}
    };
    const res = createMockRes();
    await registerUser(req, res);
    assert(
      res.statusCode === 400 && res.body?.message?.includes('Privacy Notice and accept the Terms'),
      'Registration blocked (400) when neither Terms nor Privacy Notice are supplied'
    );
  }

  // Mock authenticated user object for privacy endpoint tests
  const mockUser = {
    _id: '6a997c4daf5b10ed047932fb',
    name: 'Shivansh Teotia',
    email: 'shivanshteotia1803@gmail.com',
    role: 'STUDENT',
    college: 'Lovely Professional University',
    registrationNumber: '12325606',
    privacyPreferences: {
      marketingConsent: false,
      marketingConsentUpdatedAt: new Date(),
      termsAcceptedAt: new Date(),
      privacyPolicyAcknowledgedAt: new Date(),
      policyVersion: 'v1.0-draft'
    }
  };

  // 4. getPrivacyPreferences returns correct preference structure & storage audit status
  {
    const req = { user: mockUser, headers: {} };
    const res = createMockRes();
    await getPrivacyPreferences(req, res);
    assert(
      res.statusCode === 200 &&
      res.body.storageStatus?.localStorageActive === true &&
      res.body.storageStatus?.httpCookiesUsed === false &&
      res.body.storageStatus?.analyticsActive === false &&
      res.body.policyVersion === 'v1.0-draft',
      'getPrivacyPreferences returns accurate local storage audit and policy metadata'
    );
  }

  // 5. updateMarketingPreferences to true
  {
    const req = {
      user: mockUser,
      body: { marketingConsent: true },
      headers: { 'user-agent': 'TestAgent/1.0', 'x-forwarded-for': '127.0.0.1' }
    };
    const res = createMockRes();
    await updateMarketingPreferences(req, res);
    assert(
      res.statusCode === 200 &&
      res.body.success === true &&
      res.body.marketingConsent === true &&
      res.body.message?.includes('granted'),
      'updateMarketingPreferences successfully grants marketing consent'
    );
  }

  // 6. updateMarketingPreferences to false (Withdrawal)
  {
    const req = {
      user: mockUser,
      body: { marketingConsent: false },
      headers: { 'user-agent': 'TestAgent/1.0' }
    };
    const res = createMockRes();
    await updateMarketingPreferences(req, res);
    assert(
      res.statusCode === 200 &&
      res.body.success === true &&
      res.body.marketingConsent === false &&
      res.body.message?.includes('withdrawn'),
      'updateMarketingPreferences successfully withdraws marketing consent'
    );
  }

  // 7. updateMarketingPreferences with invalid payload
  {
    const req = {
      user: mockUser,
      body: { marketingConsent: 'not_a_boolean' },
      headers: {}
    };
    const res = createMockRes();
    await updateMarketingPreferences(req, res);
    assert(
      res.statusCode === 400 && res.body?.message?.includes('marketingConsent boolean value is required'),
      'updateMarketingPreferences rejects non-boolean payload with 400'
    );
  }

  // 8. recordConsent with invalid consentType
  {
    const req = {
      user: mockUser,
      body: { consentType: 'INVALID_TYPE', status: 'GRANTED' },
      headers: {}
    };
    const res = createMockRes();
    await recordConsent(req, res);
    assert(
      res.statusCode === 400 && res.body?.message?.includes('Invalid or missing consentType'),
      'recordConsent rejects invalid consent type with 400'
    );
  }

  // 9. recordConsent with valid payload
  {
    const req = {
      user: mockUser,
      body: { 
        consentType: 'TERMS_AND_CONDITIONS', 
        status: 'GRANTED', 
        policyVersion: 'v1.0-draft',
        source: 'PROFILE_SETTINGS'
      },
      headers: { 'user-agent': 'Mozilla/5.0' }
    };
    const res = createMockRes();
    await recordConsent(req, res);
    assert(
      res.statusCode === 201 && res.body?.success === true && res.body?.consent?.status === 'GRANTED',
      'recordConsent creates valid consent entry with 201'
    );
  }

  // 10. getConsentHistory returns audit trail
  {
    const req = { user: mockUser, headers: {} };
    const res = createMockRes();
    await getConsentHistory(req, res);
    assert(
      res.statusCode === 200 &&
      Array.isArray(res.body?.history) &&
      res.body.history.length >= 1,
      `getConsentHistory returns array of audit trail entries (${res.body?.history?.length} records)`
    );
  }

  // 11. exportUserData (Right to Data Portability)
  {
    const req = { user: mockUser, headers: {} };
    const res = createMockRes();
    await exportUserData(req, res);
    const parsed = typeof res.body === 'string' ? JSON.parse(res.body) : res.body;
    assert(
      res.headers['Content-Disposition']?.includes('attachment; filename=') &&
      parsed?.exportMetadata?.regulatoryBasis?.includes('DPDP Act 2023') &&
      parsed?.personalProfile?.email === mockUser.email,
      'exportUserData delivers full JSON data export under DPDP Act 2023'
    );
  }

  // 12. submitPrivacyRequest for Account Deletion
  {
    const req = {
      user: mockUser,
      body: {
        requestType: 'ACCOUNT_DELETION',
        comments: 'Graduated from university, scrub my records'
      },
      headers: {}
    };
    const res = createMockRes();
    await submitPrivacyRequest(req, res);
    assert(
      res.statusCode === 201 &&
      res.body?.success === true &&
      res.body?.ticketId?.startsWith('REQ-') &&
      res.body?.status === 'RECEIVED',
      `submitPrivacyRequest logs account erasure request with ticket ${res.body?.ticketId}`
    );
  }

  // 13. submitPrivacyRequest with invalid requestType
  {
    const req = {
      user: mockUser,
      body: { requestType: 'UNKNOWN_REQUEST' },
      headers: {}
    };
    const res = createMockRes();
    await submitPrivacyRequest(req, res);
    assert(
      res.statusCode === 400 && res.body?.message?.includes('Invalid requestType'),
      'submitPrivacyRequest rejects invalid requestType with 400'
    );
  }

  console.log(`\nAll Tests Completed: ${passed} Passed, ${failed} Failed.`);
  process.exit(failed > 0 ? 1 : 0);
}

runTests();
