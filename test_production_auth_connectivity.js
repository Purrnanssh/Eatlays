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
const {
  REQUIRED_DEPLOYMENT_DB,
  assertSafeDeploymentBootstrap,
  bootstrapDeploymentDemoStudent,
} = require('./server/src/seed/bootstrapDeploymentDemoStudent');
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
    doc.save = async function () {
      if (this.password && !String(this.password).startsWith('$2')) {
        this.password = await bcrypt.hash(String(this.password), 6);
      }
      this.updatedAt = new Date();
      users.set(this._id.toString(), this);
      return this;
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
      tokenVersion: 0,
      isActive: true,
      ...data,
      _id: new mongoose.Types.ObjectId(),
      password: hashed,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    users.set(doc._id.toString(), doc);
    return doc;
  };

  User.deleteOne = async (filter = {}) => {
    if (filter._id && users.has(filter._id.toString())) {
      users.delete(filter._id.toString());
      return { deletedCount: 1 };
    }
    return { deletedCount: 0 };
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
  const { formatAuthError, classifyAuthError } = await import(authErrorsUrl);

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

  await test('7. classifyAuthError & formatAuthError accurately distinguish timeout, network error, 503, 502/504, 409 duplicate field & 400 validation errors', () => {
    assert(formatAuthError({ code: 'ECONNABORTED', message: 'timeout of 60000ms exceeded' }).includes('timed out'));
    assert(formatAuthError({ message: 'Network Error' }).includes('Unable to reach EatLays API server'));
    assert(formatAuthError({ response: { status: 503, data: {} } }).includes('503'));
    assert(formatAuthError({ response: { status: 502, data: {} } }).includes('waking up'));
    assert(formatAuthError({ response: { status: 409, data: { message: 'An account already exists with this email' } } }).includes('already exists'));
    assert.strictEqual(formatAuthError({ response: { status: 401, data: { message: 'Invalid email or password' } } }), 'Invalid email or password');

    const dup = classifyAuthError({ response: { status: 409, data: { message: 'Registration number is already in use', field: 'registrationNumber' } } }, 'register');
    assert.strictEqual(dup.category, 'duplicate');
    assert.strictEqual(dup.field, 'registrationNumber');

    const dbDenied = classifyAuthError({ response: { status: 503, data: { message: 'Write denied', errorCode: 'DB_WRITE_DENIED' } } }, 'register');
    assert.strictEqual(dbDenied.category, 'database');
  });

  console.log('\n--- Suite 2: Live Express HTTP Auth & Cold-Start Timeout Verification ---');
  const doubles = installInMemoryAuthDoubles();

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

    console.log('\n--- Suite 3: Registration Normalization, Consent Rollback & Demo Student Bootstrap ---');

    await test('13. Register normalizes registrationNumber uppercase/trimmed, rejects duplicate regNo (409), invalid age/gender (400), and supports VISITOR without regNo (201)', async () => {
      const regRes = await client.post('/api/auth/register', {
        name: 'Student Two',
        email: 'student2@lpu.in',
        password: 'Password123!',
        role: 'STUDENT',
        age: '21',
        gender: 'Female',
        registrationNumber: '  1220ab88  ',
        termsAccepted: true,
        privacyPolicyAcknowledged: true,
      });
      assert.strictEqual(regRes.status, 201);
      assert.strictEqual(regRes.data.registrationNumber, '1220AB88');
      assert.strictEqual(regRes.data.age, 21);

      let dupRegStatus = null;
      try {
        await client.post('/api/auth/register', {
          name: 'Dup Reg',
          email: 'student3@lpu.in',
          password: 'Password123!',
          role: 'STUDENT',
          registrationNumber: '1220ab88',
          termsAccepted: true,
          privacyPolicyAcknowledged: true,
        });
      } catch (err) {
        dupRegStatus = err?.response?.status;
      }
      assert.strictEqual(dupRegStatus, 409);

      for (const badPayload of [
        { name: 'Bad Age', email: 'badage@lpu.in', password: 'Password123!', role: 'STUDENT', age: 8, termsAccepted: true, privacyPolicyAcknowledged: true },
        { name: 'Bad Gender', email: 'badgender@lpu.in', password: 'Password123!', role: 'STUDENT', gender: 'InvalidOption', termsAccepted: true, privacyPolicyAcknowledged: true },
      ]) {
        let badStatus = null;
        try {
          await client.post('/api/auth/register', badPayload);
        } catch (err) {
          badStatus = err?.response?.status;
        }
        assert.strictEqual(badStatus, 400);
      }

      const visitorRes = await client.post('/api/auth/register', {
        name: 'Campus Visitor',
        email: 'visitor1@lpu.in',
        password: 'Password123!',
        role: 'VISITOR',
        termsAccepted: true,
        privacyPolicyAcknowledged: true,
      });
      assert.strictEqual(visitorRes.status, 201);
      assert.strictEqual(visitorRes.data.role, 'VISITOR');

      const visitorLogin = await client.post('/api/auth/login', {
        email: 'visitor1@lpu.in',
        password: 'Password123!',
      });
      assert.strictEqual(visitorLogin.status, 200);
      const meRes = await client.get('/api/auth/me', {
        headers: { Authorization: `Bearer ${visitorLogin.data.token}` },
      });
      assert.strictEqual(meRes.status, 200);
      assert.strictEqual(meRes.data.email, 'visitor1@lpu.in');
    });

    await test('14. ConsentRecord persistence failure rolls back created User and never returns false 201 success; DB down returns 503', async () => {
      const origConsentCreate = ConsentRecord.create;
      const beforeCount = doubles.users.size;
      ConsentRecord.create = async () => {
        throw new Error('Simulated ConsentRecord write outage');
      };

      let errStatus = null;
      let errMsg = '';
      try {
        await client.post('/api/auth/register', {
          name: 'Rollback Student',
          email: 'rollback@lpu.in',
          password: 'Password123!',
          role: 'STUDENT',
          registrationNumber: '12209900',
          termsAccepted: true,
          privacyPolicyAcknowledged: true,
        });
      } catch (err) {
        errStatus = err?.response?.status;
        errMsg = err?.response?.data?.message || '';
      } finally {
        ConsentRecord.create = origConsentCreate;
      }

      assert.strictEqual(errStatus, 500);
      assert(errMsg.includes('consent'), `Unexpected message: ${errMsg}`);
      assert.strictEqual(doubles.users.size, beforeCount, 'Partial user record must be rolled back');

      readyStateStub = 0;
      let dbDownRegStatus = null;
      try {
        await client.post('/api/auth/register', {
          name: 'Offline DB Student',
          email: 'offlinedb@lpu.in',
          password: 'Password123!',
          role: 'STUDENT',
          termsAccepted: true,
          privacyPolicyAcknowledged: true,
        });
      } catch (err) {
        dbDownRegStatus = err?.response?.status;
      } finally {
        readyStateStub = 1;
      }
      assert.strictEqual(dbDownRegStatus, 503);
    });

    await test('15. Deployment bootstrap refuses noqueue, non-eatlays_deployment DBs, and missing opt-in flag', () => {
      const prevEnabled = process.env.EATLAYS_DEPLOYMENT_BOOTSTRAP_ENABLED;
      const prevPw = process.env.EATLAYS_DEPLOY_DEMO_STUDENT_PASSWORD;
      try {
        delete process.env.EATLAYS_DEPLOYMENT_BOOTSTRAP_ENABLED;
        assert.throws(
          () => assertSafeDeploymentBootstrap({ mongoUri: 'mongodb+srv://cluster/eatlays_deployment' }),
          /EATLAYS_DEPLOYMENT_BOOTSTRAP_ENABLED/
        );

        process.env.EATLAYS_DEPLOYMENT_BOOTSTRAP_ENABLED = 'true';
        for (const blockedDb of ['noqueue', 'eatlays_dev', 'eatlays_test', 'prod']) {
          assert.throws(
            () => assertSafeDeploymentBootstrap({ mongoUri: `mongodb+srv://cluster/${blockedDb}` }),
            /ABORT/
          );
        }

        const safeTarget = assertSafeDeploymentBootstrap({
          mongoUri: 'mongodb+srv://user:pass@cluster.mongodb.net/eatlays_deployment?retryWrites=true',
          logger: null,
        });
        assert.strictEqual(safeTarget.dbName, REQUIRED_DEPLOYMENT_DB);
      } finally {
        if (prevEnabled === undefined) delete process.env.EATLAYS_DEPLOYMENT_BOOTSTRAP_ENABLED;
        else process.env.EATLAYS_DEPLOYMENT_BOOTSTRAP_ENABLED = prevEnabled;
        if (prevPw === undefined) delete process.env.EATLAYS_DEPLOY_DEMO_STUDENT_PASSWORD;
        else process.env.EATLAYS_DEPLOY_DEMO_STUDENT_PASSWORD = prevPw;
      }
    });

    await test('16. Deployment bootstrap idempotently provisions one restricted STUDENT, enables login, and rotates password + tokenVersion safely', async () => {
      const prevEnabled = process.env.EATLAYS_DEPLOYMENT_BOOTSTRAP_ENABLED;
      const prevEmail = process.env.EATLAYS_DEPLOY_DEMO_STUDENT_EMAIL;
      const prevPw = process.env.EATLAYS_DEPLOY_DEMO_STUDENT_PASSWORD;
      const prevRegNo = process.env.EATLAYS_DEPLOY_DEMO_STUDENT_REGNO;
      try {
        process.env.EATLAYS_DEPLOYMENT_BOOTSTRAP_ENABLED = 'true';
        process.env.EATLAYS_DEPLOY_DEMO_STUDENT_EMAIL = 'deploy.student@demo.com';
        process.env.EATLAYS_DEPLOY_DEMO_STUDENT_PASSWORD = 'DeployDemoPassword!2026';
        process.env.EATLAYS_DEPLOY_DEMO_STUDENT_REGNO = 'DEMO202609';

        const created = await bootstrapDeploymentDemoStudent({
          mongoUri: 'mongodb+srv://cluster.mongodb.net/eatlays_deployment',
          connectedDbName: 'eatlays_deployment',
          rotatePassword: false,
          logger: null,
        });
        assert.strictEqual(created.status, 'created');
        assert.strictEqual(created.role, 'STUDENT');
        assert.strictEqual(created.dbName, 'eatlays_deployment');

        const login1 = await client.post('/api/auth/login', {
          email: 'deploy.student@demo.com',
          password: 'DeployDemoPassword!2026',
        });
        assert.strictEqual(login1.status, 200);
        assert.strictEqual(login1.data.role, 'STUDENT');
        const oldToken = login1.data.token;

        const reused = await bootstrapDeploymentDemoStudent({
          mongoUri: 'mongodb+srv://cluster.mongodb.net/eatlays_deployment',
          connectedDbName: 'eatlays_deployment',
          rotatePassword: false,
          logger: null,
        });
        assert.strictEqual(reused.status, 'reused');
        assert.strictEqual(reused.userId, created.userId);

        process.env.EATLAYS_DEPLOY_DEMO_STUDENT_PASSWORD = 'RotatedPassword!2026';
        const rotated = await bootstrapDeploymentDemoStudent({
          mongoUri: 'mongodb+srv://cluster.mongodb.net/eatlays_deployment',
          connectedDbName: 'eatlays_deployment',
          rotatePassword: true,
          logger: null,
        });
        assert.strictEqual(rotated.status, 'rotated');
        assert.strictEqual(rotated.tokenVersion, 1);

        let staleTokenStatus = null;
        try {
          await client.get('/api/auth/me', { headers: { Authorization: `Bearer ${oldToken}` } });
        } catch (err) {
          staleTokenStatus = err?.response?.status;
        }
        assert.strictEqual(staleTokenStatus, 401);

        const login2 = await client.post('/api/auth/login', {
          email: 'deploy.student@demo.com',
          password: 'RotatedPassword!2026',
        });
        assert.strictEqual(login2.status, 200);
      } finally {
        if (prevEnabled === undefined) delete process.env.EATLAYS_DEPLOYMENT_BOOTSTRAP_ENABLED;
        else process.env.EATLAYS_DEPLOYMENT_BOOTSTRAP_ENABLED = prevEnabled;
        if (prevEmail === undefined) delete process.env.EATLAYS_DEPLOY_DEMO_STUDENT_EMAIL;
        else process.env.EATLAYS_DEPLOY_DEMO_STUDENT_EMAIL = prevEmail;
        if (prevPw === undefined) delete process.env.EATLAYS_DEPLOY_DEMO_STUDENT_PASSWORD;
        else process.env.EATLAYS_DEPLOY_DEMO_STUDENT_PASSWORD = prevPw;
        if (prevRegNo === undefined) delete process.env.EATLAYS_DEPLOY_DEMO_STUDENT_REGNO;
        else process.env.EATLAYS_DEPLOY_DEMO_STUDENT_REGNO = prevRegNo;
      }
    });

    await test('17. Public Login & Home UI restrict quick-fill to Student Demo only and exclude Admin/Vendor/Partner/Vite password secrets', () => {
      const loginSrc = fs.readFileSync(path.resolve(__dirname, 'client/src/pages/Login.jsx'), 'utf8');
      const homeSrc = fs.readFileSync(path.resolve(__dirname, 'client/src/pages/Home.jsx'), 'utf8');
      for (const forbidden of [
        'admin@demo.com',
        'masteradmin@demo.com',
        'partner@demo.com',
        'vendor.nescafe@eatlays.local',
        'Vendor: NesCafe',
        'VITE_DEMO_PASSWORD',
        'VITE_DEMO_STUDENT_PASSWORD',
        'EATLAYS_DEMO_PASSWORD',
      ]) {
        assert.strictEqual(loginSrc.includes(forbidden), false, `Login.jsx must not expose ${forbidden}`);
        assert.strictEqual(homeSrc.includes(forbidden), false, `Home.jsx must not expose ${forbidden}`);
      }
      assert(loginSrc.includes('Fill Limited-Access Student Demo'));
      assert(homeSrc.includes('Student Demo Access'));
    });

    await test('18. MongoDB write/auth error (code 13) returns 503 DB_WRITE_DENIED and ValidationError returns field-specific 400 (never generic "Please verify submitted fields")', async () => {
      const origUserCreate = User.create;
      try {
        User.create = async () => {
          const err = new Error('not authorized on eatlays_deployment to execute command insert');
          err.name = 'MongoServerError';
          err.code = 13;
          throw err;
        };

        let dbErrResp = null;
        try {
          await client.post('/api/auth/register', {
            name: 'DB Auth Test',
            email: 'dbauth@lpu.in',
            password: 'Password123!',
            role: 'STUDENT',
            age: 20,
            gender: 'Male',
            registrationNumber: '12207777',
            termsAccepted: true,
            privacyPolicyAcknowledged: true,
          });
        } catch (err) {
          dbErrResp = err?.response;
        }
        assert.strictEqual(dbErrResp?.status, 503);
        assert.strictEqual(dbErrResp?.data?.errorCode, 'DB_WRITE_DENIED');

        User.create = async () => {
          const ve = new Error('User validation failed');
          ve.name = 'ValidationError';
          ve.errors = { email: { message: 'Path `email` is invalid.' } };
          throw ve;
        };

        let valErrResp = null;
        try {
          await client.post('/api/auth/register', {
            name: 'Val Test',
            email: 'valtest@lpu.in',
            password: 'Password123!',
            role: 'STUDENT',
            age: 20,
            gender: 'Male',
            registrationNumber: '12207778',
            termsAccepted: true,
            privacyPolicyAcknowledged: true,
          });
        } catch (err) {
          valErrResp = err?.response;
        }
        assert.strictEqual(valErrResp?.status, 400);
        assert.strictEqual(valErrResp?.data?.field, 'email');
        assert.ok(Array.isArray(valErrResp?.data?.errors) && valErrResp.data.errors.length === 1);
      } finally {
        User.create = origUserCreate;
      }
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
