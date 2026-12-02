/**
 * EatLays — Phase 3.1 Development-Only Demo Vendor Provisioning
 *
 * Security & Integrity Rules:
 *  - Requires guard-verified isolated dev/test environment (never production / Atlas).
 *  - Creates canonical VENDOR accounts via User model (bcrypt pre-save hook).
 *  - Credentials MUST be supplied via environment variables (zero hardcoded passwords in code).
 *  - Never logs or returns plaintext passwords.
 *  - Preserves existing passwords and deactivated status (isActive: false) on rerun unless explicit rotation is enabled.
 */

const User = require('../models/User');
const { DEMO_VENDORS_CATALOG } = require('./outletCatalog');

const MIN_PASSWORD_LENGTH = 8;

const parseVendorCredentialMap = () => {
  const defaultPassword = process.env.SKIP_QUEUE_DEMO_VENDOR_PASSWORD
    ? String(process.env.SKIP_QUEUE_DEMO_VENDOR_PASSWORD)
    : '';

  let overrides = {};
  if (process.env.SKIP_QUEUE_DEMO_VENDOR_PASSWORDS_JSON) {
    try {
      const parsed = JSON.parse(process.env.SKIP_QUEUE_DEMO_VENDOR_PASSWORDS_JSON);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        overrides = parsed;
      }
    } catch {
      throw new Error(
        'PROVISION ABORT: SKIP_QUEUE_DEMO_VENDOR_PASSWORDS_JSON is not valid JSON.'
      );
    }
  }

  return { defaultPassword, overrides };
};

const resolvePasswordForVendor = (vendorDef, { defaultPassword, overrides }) => {
  const raw =
    overrides[vendorDef.key] ??
    overrides[vendorDef.email] ??
    defaultPassword;

  if (!raw || typeof raw !== 'string' || raw.length < MIN_PASSWORD_LENGTH) {
    throw new Error(
      `PROVISION ABORT: Missing or short credential for demo vendor "${vendorDef.email}". Set SKIP_QUEUE_DEMO_VENDOR_PASSWORD (>= ${MIN_PASSWORD_LENGTH} chars) or SKIP_QUEUE_DEMO_VENDOR_PASSWORDS_JSON in your local dev environment.`
    );
  }

  return raw;
};

const provisionDemoVendors = async ({
  college,
  rotatePasswords = process.env.SKIP_QUEUE_ROTATE_DEMO_PASSWORDS === 'true',
  logger = console,
} = {}) => {
  const creds = parseVendorCredentialMap();
  const vendorsByKey = new Map();
  const summary = {
    created: 0,
    reused: 0,
    rotated: 0,
    accounts: [],
  };

  for (const vendorDef of DEMO_VENDORS_CATALOG) {
    const normalizedEmail = vendorDef.email.toLowerCase().trim();
    let user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      const rawPassword = resolvePasswordForVendor(vendorDef, creds);
      user = await User.create({
        name: vendorDef.name,
        email: normalizedEmail,
        password: rawPassword,
        role: 'VENDOR',
        isActive: true,
        tokenVersion: 0,
        collegeId: college?._id || null,
        college: college?.name || 'Lovely Professional University',
      });
      summary.created++;
    } else {
      let dirty = false;
      if (user.role !== 'VENDOR') {
        throw new Error(
          `PROVISION CONFLICT: Existing user "${normalizedEmail}" has role "${user.role}", expected "VENDOR". Refusing automatic role promotion.`
        );
      }
      if (!user.collegeId && college?._id) {
        user.collegeId = college._id;
        user.college = college.name;
        dirty = true;
      }
      if (rotatePasswords) {
        const nextPassword = resolvePasswordForVendor(vendorDef, creds);
        user.password = nextPassword;
        user.tokenVersion = (user.tokenVersion || 0) + 1;
        dirty = true;
        summary.rotated++;
      } else {
        summary.reused++;
      }
      if (dirty) {
        await user.save();
      }
    }

    vendorsByKey.set(vendorDef.key, user);
    summary.accounts.push({
      key: vendorDef.key,
      userId: user._id.toString(),
      email: normalizedEmail,
      role: user.role,
      isActive: user.isActive !== false,
      tokenVersion: user.tokenVersion || 0,
      ownedSlugs: [...vendorDef.ownedSlugs],
    });
  }

  if (logger && typeof logger.log === 'function') {
    logger.log(
      `[ProvisionVendors] Vendors ready: created=${summary.created}, reused=${summary.reused}, rotated=${summary.rotated}`
    );
  }

  return { vendorsByKey, summary };
};

/**
 * Set optional User.outletId hint cleanly AFTER owned Shop records exist.
 * Reminder: Shop.vendorId remains the sole authorization source; User.outletId is only a UI/default hint.
 */
const syncVendorDefaultOutletHints = async ({ vendorsByKey, shopsBySlug }) => {
  for (const vendorDef of DEMO_VENDORS_CATALOG) {
    const user = vendorsByKey.get(vendorDef.key);
    const defaultShop = shopsBySlug.get(vendorDef.defaultOutletSlug);
    if (!user || !defaultShop) continue;

    const currentHint = user.outletId ? user.outletId.toString() : null;
    if (currentHint !== defaultShop._id.toString()) {
      user.outletId = defaultShop._id;
      await user.save();
    }
  }
};

module.exports = {
  MIN_PASSWORD_LENGTH,
  parseVendorCredentialMap,
  resolvePasswordForVendor,
  provisionDemoVendors,
  syncVendorDefaultOutletHints,
};
