import fs from "fs";
import path from "path";
import crypto from "crypto";

const ROOT_DIR = path.resolve(__dirname, "..");
const BASELINE_FILE = path.join(ROOT_DIR, "QA_TEST_BASELINE.md");
const LOCK_FILE = path.join(ROOT_DIR, "QA_TEST_BASELINE_LOCK.md");

interface VerificationResult {
  checksum: string;
  expectedChecksum: string | null;
  totalCases: number;
  expectedCases: number | null;
  moduleCounts: Record<string, number>;
  duplicateIds: string[];
  missingFields: { testId: string; missing: string[] }[];
  intact: boolean;
  errors: string[];
}

export function verifyBaselineIntegrity(customBaselineFile?: string): VerificationResult {
  const result: VerificationResult = {
    checksum: "",
    expectedChecksum: null,
    totalCases: 0,
    expectedCases: null,
    moduleCounts: {},
    duplicateIds: [],
    missingFields: [],
    intact: false,
    errors: [],
  };

  const targetFile = customBaselineFile ? path.resolve(customBaselineFile) : BASELINE_FILE;

  if (!fs.existsSync(targetFile)) {
    result.errors.push(`Baseline file not found at ${targetFile}`);
    return result;
  }

  // Calculate SHA-256 Checksum
  const content = fs.readFileSync(targetFile, "utf8");
  result.checksum = crypto.createHash("sha256").update(content).digest("hex");

  // Read Lock file if exists
  if (fs.existsSync(LOCK_FILE)) {
    const lockContent = fs.readFileSync(LOCK_FILE, "utf8");
    const checksumMatch = lockContent.match(/SHA-256 Checksum:\s*`([a-f0-9]{64})`/i) ||
      lockContent.match(/`([a-f0-9]{64})`/);
    if (checksumMatch) {
      result.expectedChecksum = checksumMatch[1].toLowerCase();
    }

    const casesMatch = lockContent.match(/Total Test Cases:\s*(\d+)/i);
    if (casesMatch) {
      result.expectedCases = parseInt(casesMatch[1], 10);
    }
  }

  // Parse Test Cases
  const lines = content.split("\n");
  const seenIds = new Set<string>();
  const testIdRegex = /^- \*\*Test ID:\*\*\s*(.+)$/;

  let currentId: string | null = null;
  let currentFields = new Set<string>();

  const requiredFields = [
    "Test ID",
    "Module",
    "Test condition",
    "Preconditions",
    "Test steps",
    "Test input",
    "Expected result",
    "Actual result",
    "Status",
    "Priority",
  ];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    const idMatch = line.match(testIdRegex);

    if (idMatch) {
      if (currentId) {
        // Validate previous test case fields
        const missing = requiredFields.filter((f) => !currentFields.has(f));
        if (missing.length > 0) {
          result.missingFields.push({ testId: currentId, missing });
        }
      }

      currentId = idMatch[1].trim();
      currentFields = new Set(["Test ID"]);

      if (seenIds.has(currentId)) {
        result.duplicateIds.push(currentId);
      } else {
        seenIds.add(currentId);
      }

      result.totalCases++;
      const prefix = currentId.split("-")[0];
      result.moduleCounts[prefix] = (result.moduleCounts[prefix] || 0) + 1;
    } else if (currentId && line.startsWith("- **")) {
      const fieldMatch = line.match(/^- \*\*([^:]+):\*\*/);
      if (fieldMatch) {
        currentFields.add(fieldMatch[1].trim());
      }
    }
  }

  // Check last test case
  if (currentId) {
    const missing = requiredFields.filter((f) => !currentFields.has(f));
    if (missing.length > 0) {
      result.missingFields.push({ testId: currentId, missing });
    }
  }

  // Check integrity assertions
  if (result.duplicateIds.length > 0) {
    result.errors.push(`Duplicate Test IDs found: ${result.duplicateIds.join(", ")}`);
  }

  if (result.missingFields.length > 0) {
    result.errors.push(
      `Test cases missing required fields: ${result.missingFields.map((m) => `${m.testId} missing [${m.missing.join(", ")}]`).join("; ")}`
    );
  }

  if (result.expectedChecksum && result.checksum.toLowerCase() !== result.expectedChecksum) {
    result.errors.push(
      `CHECKSUM MISMATCH! Expected ${result.expectedChecksum}, got ${result.checksum.toLowerCase()}`
    );
  }

  if (result.expectedCases !== null && result.totalCases !== result.expectedCases) {
    result.errors.push(
      `CASE COUNT MISMATCH! Expected ${result.expectedCases}, got ${result.totalCases}`
    );
  }

  result.intact = result.errors.length === 0;
  return result;
}

// Direct CLI Execution
if (require.main === module || process.argv[1]?.endsWith("verify-baseline-integrity.ts")) {
  console.log("================================================================================");
  console.log("       MOCKMATE QA TEST BASELINE INTEGRITY & IMMUTABILITY AUDIT");
  console.log("================================================================================\n");

  const customTarget = process.argv[2];
  const audit = verifyBaselineIntegrity(customTarget);

  console.log(`Baseline File:           ${customTarget || "QA_TEST_BASELINE.md"}`);
  console.log(`Calculated SHA-256:      ${audit.checksum}`);
  if (audit.expectedChecksum) {
    console.log(`Locked Expected SHA-256: ${audit.expectedChecksum}`);
  }
  console.log(`Total Test Cases:        ${audit.totalCases}`);
  if (audit.expectedCases !== null) {
    console.log(`Locked Expected Cases:   ${audit.expectedCases}`);
  }
  console.log("\nModule Distribution:");
  for (const [mod, count] of Object.entries(audit.moduleCounts).sort()) {
    console.log(`  - ${mod.padEnd(8)}: ${count} cases`);
  }

  console.log("\n--------------------------------------------------------------------------------");
  if (audit.intact) {
    console.log("STATUS: INTACT & VERIFIED ✓");
    console.log("All baseline test cases adhere to the immutable schema specification.");
    console.log("================================================================================");
    process.exit(0);
  } else {
    console.error("STATUS: TAMPER DETECTED / FAILED ✗");
    for (const err of audit.errors) {
      console.error(`  ERROR: ${err}`);
    }
    console.log("================================================================================");
    process.exit(1);
  }
}
