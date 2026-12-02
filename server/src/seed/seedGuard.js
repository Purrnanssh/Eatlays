/**
 * EatLays — Phase 3.1 Database Write-Protection Guard
 *
 * Enforces five mandatory conditions before ANY seed write executes:
 *  1. SKIP_QUEUE_DEMO_SEED_ENABLED === 'true'
 *  2. NODE_ENV is strictly 'development' or 'test'
 *  3. Target database name matches an explicit isolated allowlist
 *  4. Connection does NOT point to shared Atlas hosts ('mongodb.net') or 'noqueue'
 *  5. Target database identity (redacted, zero credentials) is printed prior to execution
 */

const DEFAULT_ALLOWED_ISOLATED_DBS = [
  'eatlays_dev',
  'eatlays_test',
  'eatlays_skip_queue_dev',
  'eatlays_phase3_dev',
];

const BLOCKED_DB_NAMES = new Set(['noqueue', 'admin', 'local', 'config', 'prod', 'production']);

const parseTargetMongoIdentity = (mongoUri) => {
  if (!mongoUri || typeof mongoUri !== 'string') {
    throw new Error('SEED GUARD ABORT: MONGO_URI is missing.');
  }

  const trimmed = mongoUri.trim();
  if (!trimmed.startsWith('mongodb://') && !trimmed.startsWith('mongodb+srv://')) {
    throw new Error('SEED GUARD ABORT: Unsupported MongoDB URI scheme.');
  }

  // Strip credentials cleanly before parsing/printing
  const withoutCreds = trimmed.replace(/\/\/[^@/]+@/, '//');
  let host = 'unknown';
  let dbName = '';

  try {
    const normalized = withoutCreds.replace(/^mongodb\+srv:\/\//, 'http://').replace(/^mongodb:\/\//, 'http://');
    const parsed = new URL(normalized);
    host = parsed.host || 'unknown';
    dbName = (parsed.pathname || '').replace(/^\/+/, '').split('/')[0] || '';
  } catch {
    throw new Error('SEED GUARD ABORT: Could not parse target MongoDB URI safely.');
  }

  return {
    scheme: trimmed.startsWith('mongodb+srv://') ? 'mongodb+srv' : 'mongodb',
    host,
    dbName,
  };
};

const getAllowedIsolatedDbs = () => {
  const custom = process.env.SKIP_QUEUE_ALLOWED_SEED_DBS;
  const list = custom
    ? custom
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : DEFAULT_ALLOWED_ISOLATED_DBS;

  return list.filter((name) => !BLOCKED_DB_NAMES.has(name.toLowerCase()));
};

const assertSafeSeedEnvironment = ({
  mongoUri = process.env.MONGO_URI,
  connectedDbName = null,
  logger = console,
} = {}) => {
  // 1. Explicit opt-in flag
  if (process.env.SKIP_QUEUE_DEMO_SEED_ENABLED !== 'true') {
    throw new Error(
      'SEED GUARD ABORT: SKIP_QUEUE_DEMO_SEED_ENABLED must be explicitly set to "true".'
    );
  }

  // 2. Development / Test environment only
  const nodeEnv = (process.env.NODE_ENV || '').trim().toLowerCase();
  if (!['development', 'test'].includes(nodeEnv)) {
    throw new Error(
      `SEED GUARD ABORT: Seeding is restricted to NODE_ENV=development or test (received "${nodeEnv || 'unset'}").`
    );
  }

  const identity = parseTargetMongoIdentity(mongoUri);
  const resolvedDbName = connectedDbName || identity.dbName;

  // 4. Reject shared Atlas clusters & 'noqueue' explicitly
  if (
    identity.scheme === 'mongodb+srv' ||
    identity.host.toLowerCase().includes('mongodb.net')
  ) {
    throw new Error(
      `SEED GUARD ABORT: Refusing to seed shared/remote Atlas host (${identity.host}). Use an isolated local MongoDB instance.`
    );
  }

  if (!resolvedDbName || BLOCKED_DB_NAMES.has(resolvedDbName.toLowerCase())) {
    throw new Error(
      `SEED GUARD ABORT: Target database "${resolvedDbName || '(empty)'}" is blocked or unset.`
    );
  }

  // 3. Explicit isolated database allowlist
  const allowedDbs = getAllowedIsolatedDbs();
  if (!allowedDbs.includes(resolvedDbName)) {
    throw new Error(
      `SEED GUARD ABORT: Database "${resolvedDbName}" is not in allowed isolated seed DB list [${allowedDbs.join(', ')}].`
    );
  }

  // 5. Print redacted target database identity prior to execution (no passwords/secrets)
  if (logger && typeof logger.log === 'function') {
    logger.log(
      `[SeedGuard] Verified isolated seed target -> env=${nodeEnv}, host=${identity.host}, db=${resolvedDbName}`
    );
  }

  return {
    nodeEnv,
    host: identity.host,
    dbName: resolvedDbName,
  };
};

module.exports = {
  DEFAULT_ALLOWED_ISOLATED_DBS,
  BLOCKED_DB_NAMES,
  parseTargetMongoIdentity,
  getAllowedIsolatedDbs,
  assertSafeSeedEnvironment,
};
