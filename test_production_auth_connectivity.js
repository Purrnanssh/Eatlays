/**
 * EatLays — Production Authentication Connectivity & Base URL Verification Suite
 *
 * Verifies:
 *  - Production vs local dev Axios baseURL resolution (same-origin `/api` in prod, localhost:5000 in dev)
 *  - 60,000ms Axios cold-start timeout resilience (succeeds past the legacy 3,500ms timeout)
 *  - Absence of unconditional localhost:5000 fallbacks across frontend modules + preserved vercel.json rewrite
 *  - Socket.IO URL resolution safety
 *  - Meaningful auth error formatting (timeout, network, 503, 502/504, 409, 401, 403, 400)
 *  - Live Express HTTP register/login flows, RBAC, duplicate email 409, and zero secret/stack leakage
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const assert = require('assert');
const { pathToFileURL } = require('url');

module.paths.push(path.resolve(__dirname, 'server/node_modules'));

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'eatlays_prod_auth_connectivity_test_secret_2026';

const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('./server/src/models/User');
const ConsentRecord = require('./server/src/models/ConsentRecord');
const authRoutes = require('./server/src/routes/authRoutes');
const axios = require(require.resolve('axios', { paths: [path.resolve(__dirname, 'client/node_modules')] }));

let readyStateStub = 1;
Object.defineProperty(mongoose.connection, 'readyState', {
  configurable: true,
  get: () => readyStateStub,
  set: () => {},
});

function installInMemoryAuthDoubles() {
  const users = new Map();
  const consents = [];

  const wrapUser = (doc) => {
    doc.toObject = function () {
      const plain = {};
      for (const [k, v] of Object.entries(this)) {
        if (typeof v !== 'function' && !k.startsWith('__')) plain[k] = v;
      }
      return plain;
    };
    doc.matchPassword = async function (entered) {
      return bcrypt.compare(String(entered), this.password);
    };
    return doc;
  };

  User.findOne = (filter = {}) => {
    let found = null;
    for (const u of users.values()) {
      if (filter.email && u.email === filter.email) { found = u; break; }
      if (filter.registrationNumber && u.registrationNumber === filter.registrationNumber) { found = u; break; }
      if (filter.teacherUID && u.teacherUID === filter.teacherUID) { found = u; break; }
    }
    return {
      select: () => Promise.resolve(found),
      then: (res, rej) => Promise.resolve(found).then(res, rej),
    };
  };

  User.findById = (id) => {
    const u = id ? users.get(id.toString()) || null : null;
    const sanitized = u ? wrapUser({ ...u.toObject() }) : null;
    if (sanitized) delete sanitized.password;
    return {
      select: () => Promise.resolve(sanitized),
      then: (res, rej) => Promise.resolve(sanitized).then(res, rej),
    };
  };

  User.create = async (data) => {
    const hashed = await bcrypt.hash(String(data.password), 6);
    const doc = wrapUser({
      ...data,
      _id: new mongoose.Types.ObjectId(),
      password: hashed,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    users.set(doc._id.toString(), doc);
    return doc;
  };

  ConsentRecord.create = async (docs) => {
    const arr = Array.isArray(docs) ? docs : [docs];
    consents.push(...arr);
    return arr;
  };

  return { users, consents };
}

let passed = 0;
let total = 0;
async function test(name, fn) {
  total++;
  try {
    await fn();
    console.log(`  [PASS] (${total}) ${name}`);
    passed++;
  } catch (err) {
    console.error(`  [FAIL] (${total}) ${name}: ${err.message}`);
  }
}

async function run() {
  console.log('======================================================================');
  console.log('  EATLAYS — PRODUCTION AUTH CONNECTIVITY & CONFIG VERIFICATION SUITE');
  console.log('======================================================================\n');

  const apiConfigUrl = pathToFileURL(path.resolve(__dirname, 'client/src/config/apiConfig.js')).href;
  const authErrorsUrl = pathToFileURL(path.resolve(__dirname, 'client/src/utils/authErrors.js')).href;
  const {
    DEFAULT_API_TIMEOUT_MS,
    resolveApiBaseUrl,
    resolveSocketUrl,
    configureAxiosDefaults,
  } = await import(apiConfigUrl);
  const { formatAuthError } = await import(authErrorsUrl);

  console.log('--- Suite 1: Frontend API Base URL, Timeout & Vercel Config Checks ---');

  await test('1. Production build with unset VITE_API_URL uses same-origin "" (never localhost:5000)', () => {
    assert.strictEqual(resolveApiBaseUrl({ viteApiUrl: undefined, isDev: false }), '');
    assert.strictEqual(resolveApiBaseUrl({ viteApiUrl: '', isDev: false }), '');
    assert.strictEqual(resolveApiBaseUrl({ viteApiUrl: '   ', isDev: false }), '');
  });

  await test('2. Explicit VITE_API_URL overrides cleanly with trailing slashes stripped', () => {
    assert.strictEqual(
      resolveApiBaseUrl({ viteApiUrl: ' https://eatlays.onrender.com/// ', isDev: false }),
      'https://eatlays.onrender.com'
    );
  });

  await test('3. Local Vite dev with unset VITE_API_URL continues targeting http://localhost:5000', () => {
    assert.strictEqual(resolveApiBaseUrl({ viteApiUrl: undefined, isDev: true }), 'http://localhost:5000');
  });

  await test('4. configureAxiosDefaults sets 60,000ms cold-start timeout and production baseURL', () => {
    assert.strictEqual(DEFAULT_API_TIMEOUT_MS, 60000);
    const dummyAxios = { defaults: {} };
    configureAxiosDefaults(dummyAxios, { viteApiUrl: undefined, isDev: false });
    assert.strictEqual(dummyAxios.defaults.baseURL, '');
    assert.strictEqual(dummyAxios.defaults.timeout, 60000);
  });

  await test('5. Socket URL resolution supports explicit backend URL or current origin without localhost fallback', () => {
    assert.strictEqual(
      resolveSocketUrl({ viteSocketUrl: undefined, viteApiUrl: undefined, origin: 'https://eatlays.vercel.app' }),
      'https://eatlays.vercel.app'
    );
    assert.strictEqual(
      resolveSocketUrl({ viteSocketUrl: undefined, viteApiUrl: 'https://eatlays.onrender.com/', origin: 'https://eatlays.vercel.app' }),
      'https://eatlays.onrender.com'
    );
  });

  await test('6. Frontend files have zero unconditional || localhost:5000 fallbacks & preserve client/vercel.json', () => {
    const mainSrc = fs.readFileSync(path.resolve(__dirname, 'client/src/main.jsx'), 'utf8');
    const navSrc = fs.readFileSync(path.resolve(__dirname, 'client/src/components/layout/Navbar.jsx'), 'utf8');
    const privSrc = fs.readFileSync(path.resolve(__dirname, 'client/src/components/privacy/PrivacyPreferencesSection.jsx'), 'utf8');
    const profSrc = fs.readFileSync(path.resolve(__dirname, 'client/src/pages/Profile.jsx'), 'utf8');
    const sockSrc = fs.readFileSync(path.resolve(__dirname, 'client/src/services/minutemanSocket.js'), 'utf8');

    for (const [name, src] of [
      ['main.jsx', mainSrc],
      ['Navbar.jsx', navSrc],
      ['PrivacyPreferencesSection.jsx', privSrc],
      ['Profile.jsx', profSrc],
      ['minutemanSocket.js', sockSrc],
    ]) {
      assert.strictEqual(
        src.includes("|| 'http://localhost:5000'") || src.includes('|| "http://localhost:5000"'),
        false,
        `${name} still contains || 'http://localhost:5000'`
      );
    }

    const vercelRaw = fs.readFileSync(path.resolve(__dirname, 'client/vercel.json'), 'utf8');
    const vercelJson = JSON.parse(vercelRaw);
    assert.ok(
      Array.isArray(vercelJson.rewrites) &&
        vercelJson.rewrites.some((r) => r.source === '/api/(.*)' && r.destination === 'https://eatlays.onrender.com/api/$1')
    );
  });

  await test('7. formatAuthError accurately distinguishes timeout, network error, 503, 502/504, 409 & 401', () => {
    assert(formatAuthError({ code: 'ECONNABORTED', message: 'timeout of 60000ms exceeded' }).includes('timed out'));
    assert(formatAuthError({ message: 'Network Error' }).includes('Unable to reach EatLays API server'));
    assert(formatAuthError({ response: { status: 503, data: {} } }).includes('503'));
    assert(formatAuthError({ response: { status: 502, data: {} } }).includes('waking up'));
    assert(formatAuthError({ response: { status: 409, data: { message: 'An account already exists with this email' } } }).includes('already exists'));
    assert.strictEqual(formatAuthError({ response: { status: 401, data: { message: 'Invalid email or password' } } }), 'Invalid email or password');
  });

  console.log('\n--- Suite 2: Live Express HTTP Auth & Cold-Start Timeout Verification ---');
  installInMemoryAuthDoubles();

  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRoutes);
  // Simulated cold-start slow endpoint (3.8s > legacy 3.5s, < new 60s timeout)
  app.post('/api/auth/slow-coldstart-probe', async (req, res) => {
    await new Promise((r) => setTimeout(r, 3800));
    res.json({ ok: true, waitedMs: 3800 });
  });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    const client = axios.create();
    configureAxiosDefaults(client, { viteApiUrl: baseUrl, isDev: false });

    await test('8. Register succeeds (201) with valid STUDENT data + mandatory consents and returns JWT', async () => {
      const res = await client.post('/api/auth/register', {
        name: '  Production Student  ',
        email: '  Prod.Student@LPU.in ',
        password: 'StrongPassword123!',
        role: 'STUDENT',
        registrationNumber: '12209999',
        termsAccepted: true,
        privacyPolicyAcknowledged: true,
      });
      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.data.email, 'prod.student@lpu.in');
      assert.strictEqual(res.data.role, 'STUDENT');
      assert.ok(res.data.token);
      assert.strictEqual(res.data.password, undefined);
    });

    await test('9. Duplicate email returns 409 conflict without stack traces', async () => {
      let caught = null;
      try {
        await client.post('/api/auth/register', {
          name: 'Dup Student',
          email: 'prod.student@lpu.in',
          password: 'StrongPassword123!',
          role: 'STUDENT',
          termsAccepted: true,
          privacyPolicyAcknowledged: true,
        });
      } catch (err) {
        caught = err;
      }
      assert.strictEqual(caught?.response?.status, 409);
      assert.strictEqual(caught?.response?.data?.stack, undefined);
    });

    await test('10. Register validates invalid email (400), short password (400), missing consent (400) & privileged roles (403)', async () => {
      const checkStatus = async (payload, expectedStatus) => {
        let status = null;
        try {
          await client.post('/api/auth/register', payload);
        } catch (err) {
          status = err?.response?.status;
        }
        assert.strictEqual(status, expectedStatus);
      };

      await checkStatus({ name: 'A', email: 'not-an-email', password: 'Password123!', termsAccepted: true, privacyPolicyAcknowledged: true }, 400);
      await checkStatus({ name: 'A', email: 'short@lpu.in', password: '123', termsAccepted: true, privacyPolicyAcknowledged: true }, 400);
      await checkStatus({ name: 'A', email: 'noconsent@lpu.in', password: 'Password123!', termsAccepted: false, privacyPolicyAcknowledged: true }, 400);

      for (const badRole of ['ADMIN', 'MASTER_ADMIN', 'VENDOR', 'DELIVERY_PARTNER']) {
        await checkStatus({ name: 'A', email: `${badRole.toLowerCase()}@lpu.in`, password: 'Password123!', role: badRole, termsAccepted: true, privacyPolicyAcknowledged: true }, 403);
      }
    });

    await test('11. Login succeeds (200), rejects wrong password (401) & fails closed 503 when DB down', async () => {
      const okRes = await client.post('/api/auth/login', {
        email: 'prod.student@lpu.in',
        password: 'StrongPassword123!',
      });
      assert.strictEqual(okRes.status, 200);
      assert.ok(okRes.data.token);

      let wrongStatus = null;
      try {
        await client.post('/api/auth/login', { email: 'prod.student@lpu.in', password: 'WrongPassword!' });
      } catch (err) {
        wrongStatus = err?.response?.status;
      }
      assert.strictEqual(wrongStatus, 401);

      readyStateStub = 0;
      let dbDownStatus = null;
      try {
        await client.post('/api/auth/login', { email: 'prod.student@lpu.in', password: 'StrongPassword123!' });
      } catch (err) {
        dbDownStatus = err?.response?.status;
      }
      readyStateStub = 1;
      assert.strictEqual(dbDownStatus, 503);
    });

    await test('12. 60,000ms Axios timeout survives simulated 3.8s Render cold-start latency (> 3.5s)', async () => {
      const slowRes = await client.post('/api/auth/slow-coldstart-probe', {});
      assert.strictEqual(slowRes.status, 200);
      assert.strictEqual(slowRes.data.ok, true);
    });

    console.log('\n======================================================================');
    console.log(`  RESULTS: ${passed}/${total} TESTS PASSED`);
    console.log('======================================================================');
    if (passed !== total) process.exitCode = 1;
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

run().catch((err) => {
  console.error('Fatal suite error:', err);
  process.exit(1);
});
