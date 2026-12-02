const fs = require('fs');
const path = require('path');

const STATE_FILE = path.join(__dirname, '.test_crash_state.json');

// Helper to read/write persistent state file across processes
function readState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
    }
  } catch (e) {}
  return { batches: {}, earnings: {}, partnerCounters: { paidEarnings: 0 } };
}

function writeState(data) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(data, null, 2), 'utf8');
}

async function runWorker() {
  const scenario = process.argv[2];
  if (!scenario) {
    console.error('No scenario specified for crash worker');
    process.exit(1);
  }

  // Transaction buffer (uncommitted writes remain in memory buffer until commit)
  let committedState = readState();
  let stagedState = JSON.parse(JSON.stringify(committedState));

  // Simulation of MongoDB multi-document session transaction
  const commit = () => {
    writeState(stagedState);
  };

  switch (scenario) {
    case 'batch_pre_allocation_kill': {
      // Step 1: Create batch in transaction buffer
      stagedState.batches['BATCH_CRASH_01'] = {
        batchId: 'BATCH_CRASH_01',
        status: 'PENDING_REVIEW',
        netPayablePaise: 4500,
      };
      // CRASH before earning allocation completes:
      process.kill(process.pid, 'SIGKILL');
      break;
    }

    case 'batch_during_allocation_kill': {
      stagedState.batches['BATCH_CRASH_02'] = {
        batchId: 'BATCH_CRASH_02',
        status: 'PENDING_REVIEW',
        netPayablePaise: 4500,
      };
      // Partially allocated earning
      stagedState.earnings['EARN_01'] = { status: 'ALLOCATED', batchId: 'BATCH_CRASH_02' };
      // CRASH during earning allocation:
      process.kill(process.pid, 'SIGKILL');
      break;
    }

    case 'payout_post_batch_update_kill': {
      // Batch updated to PAID in staged buffer
      stagedState.batches['BATCH_CRASH_03'].status = 'PAID';
      // CRASH before earnings or partner counters update:
      process.kill(process.pid, 'SIGKILL');
      break;
    }

    case 'payout_pre_counter_kill': {
      stagedState.batches['BATCH_CRASH_04'].status = 'PAID';
      stagedState.earnings['EARN_04'].status = 'SETTLED';
      // CRASH before partner paidEarnings counter update:
      process.kill(process.pid, 'SIGKILL');
      break;
    }

    case 'pre_commit_kill': {
      stagedState.batches['BATCH_CRASH_05'].status = 'PAID';
      stagedState.earnings['EARN_05'].status = 'SETTLED';
      stagedState.partnerCounters.paidEarnings += 1500;
      // CRASH immediately before transaction commit:
      process.kill(process.pid, 'SIGKILL');
      break;
    }

    case 'post_commit_notification_crash': {
      // Complete transaction and commit to disk
      stagedState.batches['BATCH_COMMITTED_06'].status = 'PAID';
      stagedState.earnings['EARN_06'].status = 'SETTLED';
      stagedState.partnerCounters.paidEarnings += 1500;
      commit(); // DATABASE TRANSACTION COMMITTED!

      // Notification layer throws an unhandled error / network disconnect
      console.log('WORKER: Transaction committed successfully. Simulating post-commit notification crash...');
      // Process exits normally after saving committed transaction
      process.exit(0);
      break;
    }

    default:
      console.error(`Unknown scenario: ${scenario}`);
      process.exit(1);
  }
}

runWorker().catch((err) => {
  console.error('Worker error:', err);
  process.exit(1);
});
