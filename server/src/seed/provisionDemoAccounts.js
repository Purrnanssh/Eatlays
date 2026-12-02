/**
 * EatLays — Unified Development/Test Demo Account Provisioner
 *
 * Provisions canonical demo accounts across all 5 operational roles:
 *   - STUDENT (student@demo.com) — linked to BH-1 / Block A for Minute Man ordering
 *   - VENDOR (all 5 accounts in DEMO_VENDORS_CATALOG including vendor.nescafe@eatlays.local)
 *   - DELIVERY_PARTNER (partner@demo.com + approved MinuteManPartner record)
 *   - ADMIN (admin@demo.com)
 *   - MASTER_ADMIN (masteradmin@demo.com)
 *
 * Security Rules:
 *   - Enforces assertSafeSeedEnvironment() BEFORE connecting/writing (never Atlas `noqueue`).
 *   - Credentials MUST come from environment variables (`EATLAYS_DEMO_PASSWORD`,
 *     `EATLAYS_DEMO_PASSWORDS_JSON`, `SKIP_QUEUE_DEMO_VENDOR_PASSWORD`).
 *   - Zero hardcoded plaintext passwords in source code.
 *   - Never prints or returns plaintext credentials.
 *   - Idempotent: reuses existing users without resetting tokenVersion/deactivation unless
 *     `EATLAYS_ROTATE_DEMO_PASSWORDS=true`.
 */

const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

const User = require('../models/User');
const College = require('../models/College');
const MinuteManLocation = require('../models/minuteman/MinuteManLocation');
const MinuteManHostel = require('../models/minuteman/MinuteManHostel');
const MinuteManBlock = require('../models/minuteman/MinuteManBlock');
const MinuteManPartner = require('../models/minuteman/MinuteManPartner');

const { assertSafeSeedEnvironment } = require('./seedGuard');
const { COLLEGE_SEED } = require('./outletCatalog');
const { MIN_PASSWORD_LENGTH, provisionDemoVendors } = require('./provisionDemoVendors');

const DEMO_ACCOUNTS_CATALOG = [
  {
    key: 'student',
    name: 'Demo Student',
    email: 'student@demo.com',
    role: 'STUDENT',
    registrationNumber: '12201001',
    department: 'Computer Science',
    residentialRoomNumber: '204',
  },
  {
    key: 'delivery_partner',
    name: 'Demo MinuteMan Partner',
    email: 'partner@demo.com',
    role: 'DELIVERY_PARTNER',
    registrationNumber: '12201099',
    department: 'Campus Operations',
    residentialRoomNumber: '108',
    partnerProfile: {
      partnerId: 'MM-PTR-DEMO-01',
      studentId: '12201099',
      phone: '9876500101',
    },
  },
  {
    key: 'admin',
    name: 'Campus Admin',
    email: 'admin@demo.com',
    role: 'ADMIN',
    department: 'Campus Authority',
  },
  {
    key: 'master_admin',
    name: 'Master Platform Admin',
    email: 'masteradmin@demo.com',
    role: 'MASTER_ADMIN',
    department: 'Platform Governance',
  },
];

const parseDemoCredentialConfig = () => {
  const shared =
    process.env.EATLAYS_DEMO_PASSWORD ||
    process.env.SKIP_QUEUE_DEMO_VENDOR_PASSWORD ||
    '';

  let overrides = {};
  if (process.env.EATLAYS_DEMO_PASSWORDS_JSON) {
    try {
      const parsed = JSON.parse(process.env.EATLAYS_DEMO_PASSWORDS_JSON);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        overrides = parsed;
      }
    } catch {
      throw new Error('PROVISION ABORT: EATLAYS_DEMO_PASSWORDS_JSON is not valid JSON.');
    }
  }

  return { shared: String(shared || ''), overrides };
};

const resolveDemoAccountPassword = (accountDef, { shared, overrides }) => {
  const raw =
    overrides[accountDef.key] ??
    overrides[accountDef.email] ??
    overrides[accountDef.role] ??
    shared;

  if (!raw || typeof raw !== 'string' || raw.length < MIN_PASSWORD_LENGTH) {
    throw new Error(
      `PROVISION ABORT: Missing or short credential for demo account "${accountDef.email}". Set EATLAYS_DEMO_PASSWORD (>= ${MIN_PASSWORD_LENGTH} chars) or EATLAYS_DEMO_PASSWORDS_JSON in your local dev environment.`
    );
  }
  return raw;
};

const ensureDefaultHostelTopology = async () => {
  let hub = await MinuteManLocation.findOne({ locationId: 'LOC-CENTRAL' });
  if (!hub) {
    hub = await MinuteManLocation.create({
      locationId: 'LOC-CENTRAL',
      name: 'Central Campus Fulfilment Hub',
      description: 'Central stock hub serving Boys Hostels 1-7',
      address: 'Block 32, Ground Floor',
      isActive: true,
    });
  }

  let hostel = await MinuteManHostel.findOne({ hostelId: 'BH-1' });
  if (!hostel) {
    hostel = await MinuteManHostel.create({
      hostelId: 'BH-1',
      name: 'Boys Hostel 1',
      category: 'BOYS',
      residentTypes: ['STUDENT'],
      inventoryLocationId: hub._id,
      associatedLocationIds: [hub._id],
      isActive: true,
      totalBlocks: 3,
    });
  }

  let block = await MinuteManBlock.findOne({ blockId: 'BH-1-BLOCK-A' });
  if (!block) {
    block = await MinuteManBlock.create({
      blockId: 'BH-1-BLOCK-A',
      hostelId: hostel._id,
      name: 'Block A',
      isActive: true,
      isDeliveryEligible: true,
      inventoryLocationId: hub._id,
    });
  }

  await MinuteManLocation.findByIdAndUpdate(hub._id, {
    $addToSet: {
      servingHostelIds: hostel._id,
      servingBlockIds: block._id,
    },
  });

  return { hub, hostel, block };
};

const provisionDemoAccounts = async ({
  college = null,
  rotatePasswords = process.env.EATLAYS_ROTATE_DEMO_PASSWORDS === 'true',
  logger = console,
} = {}) => {
  const creds = parseDemoCredentialConfig();

  // Ensure vendor provisioner can use shared EATLAYS_DEMO_PASSWORD seamlessly when SKIP_QUEUE_DEMO_VENDOR_PASSWORD is unset
  if (!process.env.SKIP_QUEUE_DEMO_VENDOR_PASSWORD && creds.shared) {
    process.env.SKIP_QUEUE_DEMO_VENDOR_PASSWORD = creds.shared;
  }

  let resolvedCollege = college;
  if (!resolvedCollege) {
    resolvedCollege = await College.findOne({ name: COLLEGE_SEED.name });
    if (!resolvedCollege) {
      resolvedCollege = await College.create({
        name: COLLEGE_SEED.name,
        location: COLLEGE_SEED.location,
      });
    }
  }

  const { hub, hostel, block } = await ensureDefaultHostelTopology();
  const accountsByEmail = new Map();
  const summary = {
    created: 0,
    reused: 0,
    rotated: 0,
    partnerProfilesReady: 0,
    vendorSummary: null,
    accounts: [],
  };

  for (const def of DEMO_ACCOUNTS_CATALOG) {
    const normalizedEmail = def.email.toLowerCase().trim();
    let user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      const rawPassword = resolveDemoAccountPassword(def, creds);
      user = await User.create({
        name: def.name,
        email: normalizedEmail,
        password: rawPassword,
        role: def.role,
        isActive: true,
        tokenVersion: 0,
        collegeId: resolvedCollege._id,
        college: resolvedCollege.name,
        registrationNumber: def.registrationNumber,
        department: def.department,
        residentialHostelId: def.residentialRoomNumber ? hostel._id : undefined,
        residentialBlockId: def.residentialRoomNumber ? block._id : undefined,
        residentialRoomNumber: def.residentialRoomNumber || undefined,
      });
      summary.created++;
    } else {
      if (user.role !== def.role) {
        throw new Error(
          `PROVISION CONFLICT: User "${normalizedEmail}" has role "${user.role}", expected "${def.role}". Refusing automatic role change.`
        );
      }

      let dirty = false;
      if (!user.collegeId && resolvedCollege._id) {
        user.collegeId = resolvedCollege._id;
        user.college = resolvedCollege.name;
        dirty = true;
      }
      if (def.residentialRoomNumber && !user.residentialHostelId) {
        user.residentialHostelId = hostel._id;
        user.residentialBlockId = block._id;
        user.residentialRoomNumber = def.residentialRoomNumber;
        dirty = true;
      }
      if (rotatePasswords) {
        user.password = resolveDemoAccountPassword(def, creds);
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

    if (def.partnerProfile) {
      let partner = await MinuteManPartner.findOne({ userId: user._id });
      if (!partner) {
        partner = await MinuteManPartner.create({
          userId: user._id,
          partnerId: def.partnerProfile.partnerId,
          fullName: def.name,
          studentId: def.partnerProfile.studentId,
          phone: def.partnerProfile.phone,
          hostelId: hostel._id,
          primaryBlockId: block._id,
          locationId: hub._id,
          residentType: 'STUDENT',
          applicationStatus: 'APPROVED',
          verificationStatus: 'APPROVED',
          approvedAt: new Date(),
          verifiedAt: new Date(),
          isActive: true,
          isOnline: true,
          isSuspended: false,
          deliveryPayoutPaise: 1500,
        });
      } else {
        // Keep partner link intact for demo partner readiness
        let dirtyPartner = false;
        if (!partner.locationId) {
          partner.locationId = hub._id;
          dirtyPartner = true;
        }
        if (partner.applicationStatus !== 'APPROVED') {
          partner.applicationStatus = 'APPROVED';
          dirtyPartner = true;
        }
        if (partner.verificationStatus !== 'APPROVED') {
          partner.verificationStatus = 'APPROVED';
          dirtyPartner = true;
        }
        if (dirtyPartner) {
          await partner.save();
        }
      }
      summary.partnerProfilesReady++;
    }

    accountsByEmail.set(normalizedEmail, user);
    summary.accounts.push({
      userId: user._id.toString(),
      email: normalizedEmail,
      role: user.role,
      isActive: user.isActive !== false,
    });
  }

  const vendorProvision = await provisionDemoVendors({
    college: resolvedCollege,
    rotatePasswords,
    logger,
  });
  summary.vendorSummary = vendorProvision.summary;
  for (const acc of vendorProvision.summary.accounts) {
    summary.accounts.push({
      userId: acc.userId,
      email: acc.email,
      role: acc.role,
      isActive: acc.isActive,
      ownedSlugs: acc.ownedSlugs,
    });
  }

  if (logger && typeof logger.log === 'function') {
    logger.log(
      `[ProvisionDemoAccounts] Core accounts created=${summary.created}, reused=${summary.reused}, rotated=${summary.rotated}; partners=${summary.partnerProfilesReady}; vendors created=${vendorProvision.summary.created}, reused=${vendorProvision.summary.reused}`
    );
  }

  return {
    college: resolvedCollege,
    hostel,
    block,
    hub,
    accountsByEmail,
    vendorsByKey: vendorProvision.vendorsByKey,
    summary,
  };
};

const runCli = async () => {
  dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

  assertSafeSeedEnvironment({
    mongoUri: process.env.MONGO_URI,
    logger: console,
  });

  await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 10000,
  });

  try {
    assertSafeSeedEnvironment({
      mongoUri: process.env.MONGO_URI,
      connectedDbName: mongoose.connection.name,
      logger: console,
    });

    await provisionDemoAccounts({ logger: console });
  } finally {
    await mongoose.disconnect();
  }
};

if (require.main === module) {
  runCli().catch((err) => {
    console.error(`[ProvisionDemoAccounts] FAILED: ${err.message}`);
    process.exit(1);
  });
}

module.exports = {
  DEMO_ACCOUNTS_CATALOG,
  provisionDemoAccounts,
  ensureDefaultHostelTopology,
};
