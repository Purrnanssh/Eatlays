/**
 * EatLays — Dedicated Deployment Demo Student Bootstrap
 *
 * Strictly provisions ONE restricted `STUDENT` demo account into `eatlays_deployment` ONLY.
 *
 * Security & Safety Invariants:
 *  - Requires explicit opt-in: `EATLAYS_DEPLOYMENT_BOOTSTRAP_ENABLED === 'true'`
 *  - Requires exact target database name: `'eatlays_deployment'` (refuses `noqueue`, `prod`,
 *    `eatlays_dev`, `eatlays_test`, or any other database name before & after connecting)
 *  - Leaves existing development `seedGuard.js` untouched and unweakened
 *  - Never creates ADMIN, MASTER_ADMIN, VENDOR, or DELIVERY_PARTNER accounts
 *  - Reads password exclusively from `EATLAYS_DEPLOY_DEMO_STUDENT_PASSWORD` (min 8 chars)
 *  - Never prints or returns plaintext passwords; hashes via User model bcrypt pre-save hook
 *  - Idempotent: reuses existing STUDENT account without duplicate creation, supporting
 *    explicit password rotation via `EATLAYS_DEPLOY_DEMO_STUDENT_ROTATE_PASSWORD=true`
 */

const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

const User = require('../models/User');
const ConsentRecord = require('../models/ConsentRecord');
const { parseTargetMongoIdentity } = require('./seedGuard');

const REQUIRED_DEPLOYMENT_DB = 'eatlays_deployment';
const MIN_DEPLOY_DEMO_PASSWORD_LENGTH = 8;

const assertSafeDeploymentBootstrap = ({
  mongoUri = process.env.MONGO_URI,
  connectedDbName = null,
  logger = console,
} = {}) => {
  if (process.env.EATLAYS_DEPLOYMENT_BOOTSTRAP_ENABLED !== 'true') {
    throw new Error(
      'DEPLOY BOOTSTRAP ABORT: EATLAYS_DEPLOYMENT_BOOTSTRAP_ENABLED must be explicitly set to "true".'
    );
  }

  const identity = parseTargetMongoIdentity(mongoUri);
  const resolvedDbName = connectedDbName || identity.dbName;

  if (!resolvedDbName || resolvedDbName.toLowerCase() === 'noqueue') {
    throw new Error(
      `DEPLOY BOOTSTRAP ABORT: Refusing blocked database "${resolvedDbName || '(empty)'}". Never target "noqueue".`
    );
  }

  if (resolvedDbName !== REQUIRED_DEPLOYMENT_DB) {
    throw new Error(
      `DEPLOY BOOTSTRAP ABORT: Deployment demo student bootstrap requires exact database "${REQUIRED_DEPLOYMENT_DB}" (received "${resolvedDbName}").`
    );
  }

  if (logger && typeof logger.log === 'function') {
    logger.log(
      `[DeployBootstrap] Verified target -> host=${identity.host}, db=${resolvedDbName}`
    );
  }

  return {
    scheme: identity.scheme,
    host: identity.host,
    dbName: resolvedDbName,
  };
};

const resolveDeploymentStudentCredential = () => {
  const email = String(
    process.env.EATLAYS_DEPLOY_DEMO_STUDENT_EMAIL || 'student@demo.com'
  )
    .toLowerCase()
    .trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('DEPLOY BOOTSTRAP ABORT: Invalid EATLAYS_DEPLOY_DEMO_STUDENT_EMAIL.');
  }

  const password = process.env.EATLAYS_DEPLOY_DEMO_STUDENT_PASSWORD
    ? String(process.env.EATLAYS_DEPLOY_DEMO_STUDENT_PASSWORD)
    : '';

  if (password.length < MIN_DEPLOY_DEMO_PASSWORD_LENGTH) {
    throw new Error(
      `DEPLOY BOOTSTRAP ABORT: EATLAYS_DEPLOY_DEMO_STUDENT_PASSWORD must be provided with at least ${MIN_DEPLOY_DEMO_PASSWORD_LENGTH} characters.`
    );
  }

  return { email, password };
};

const bootstrapDeploymentDemoStudent = async ({
  mongoUri = process.env.MONGO_URI,
  connectedDbName = null,
  rotatePassword = process.env.EATLAYS_DEPLOY_DEMO_STUDENT_ROTATE_PASSWORD === 'true',
  logger = console,
} = {}) => {
  const target = assertSafeDeploymentBootstrap({ mongoUri, connectedDbName, logger });
  const { email, password } = resolveDeploymentStudentCredential();

  let user = await User.findOne({ email });
  let status = 'reused';

  if (!user) {
    const regNo = String(
      process.env.EATLAYS_DEPLOY_DEMO_STUDENT_REGNO || 'DEMO202601'
    )
      .trim()
      .toUpperCase();

    user = await User.create({
      name: 'Demo Student',
      email,
      password,
      role: 'STUDENT',
      isActive: true,
      tokenVersion: 0,
      college: 'Lovely Professional University',
      age: 20,
      gender: 'Prefer not to say',
      registrationNumber: regNo,
      privacyPreferences: {
        marketingConsent: false,
        marketingConsentUpdatedAt: new Date(),
        termsAcceptedAt: new Date(),
        privacyPolicyAcknowledgedAt: new Date(),
        policyVersion: 'v1.0-draft',
      },
    });

    await ConsentRecord.create([
      {
        userId: user._id,
        consentType: 'TERMS_AND_CONDITIONS',
        status: 'GRANTED',
        policyVersion: 'v1.0-draft',
        source: 'ADMIN_ACTION',
        timestamp: new Date(),
      },
      {
        userId: user._id,
        consentType: 'PRIVACY_NOTICE_ACKNOWLEDGEMENT',
        status: 'GRANTED',
        policyVersion: 'v1.0-draft',
        source: 'ADMIN_ACTION',
        timestamp: new Date(),
      },
      {
        userId: user._id,
        consentType: 'MARKETING_COMMUNICATIONS',
        status: 'DECLINED',
        policyVersion: 'v1.0-draft',
        source: 'ADMIN_ACTION',
        timestamp: new Date(),
      },
    ]);

    status = 'created';
  } else {
    if (user.role !== 'STUDENT') {
      throw new Error(
        `DEPLOY BOOTSTRAP CONFLICT: Existing account "${email}" has role "${user.role}", expected "STUDENT". Refusing to modify privileged or operational account.`
      );
    }

    if (rotatePassword) {
      user.password = password;
      user.tokenVersion = (user.tokenVersion || 0) + 1;
      await user.save();
      status = 'rotated';
    }
  }

  if (logger && typeof logger.log === 'function') {
    logger.log(
      `[DeployBootstrap] Restricted STUDENT demo ready -> email=${email}, status=${status}, db=${target.dbName}`
    );
  }

  return {
    status,
    userId: user._id.toString(),
    email,
    role: user.role,
    dbName: target.dbName,
    tokenVersion: user.tokenVersion || 0,
  };
};

const runCli = async () => {
  dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

  assertSafeDeploymentBootstrap({
    mongoUri: process.env.MONGO_URI,
    logger: console,
  });

  await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 15000,
  });

  try {
    await bootstrapDeploymentDemoStudent({
      mongoUri: process.env.MONGO_URI,
      connectedDbName: mongoose.connection.name,
      logger: console,
    });
  } finally {
    await mongoose.disconnect();
  }
};

if (require.main === module) {
  runCli().catch((err) => {
    console.error(`[DeployBootstrap] FAILED: ${err.message}`);
    process.exit(1);
  });
}

module.exports = {
  REQUIRED_DEPLOYMENT_DB,
  MIN_DEPLOY_DEMO_PASSWORD_LENGTH,
  assertSafeDeploymentBootstrap,
  bootstrapDeploymentDemoStudent,
};
