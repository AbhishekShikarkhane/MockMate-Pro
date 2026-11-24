import fs from "fs";
import path from "path";
import { verifyBaselineIntegrity } from "./verify-baseline-integrity";

const ROOT_DIR = path.resolve(__dirname, "..");
const ORIGINAL_BASELINE = path.join(ROOT_DIR, "QA_TEST_BASELINE.md");
const TEMP_BASELINE = path.join(ROOT_DIR, "QA_TEST_BASELINE_CONTROLLED_TEST.tmp.md");

console.log("================================================================================");
console.log("       CONTROLLED QA BASELINE TAMPER-DETECTION TEST (SECTION 5)");
console.log("================================================================================\n");

// 1. Verify Original Baseline is Intact
console.log("Step 1: Verifying original permanent baseline...");
const originalCheck = verifyBaselineIntegrity();
if (!originalCheck.intact) {
  console.error("FAILED: Original baseline is not intact before test!");
  process.exit(1);
}
console.log(`Original SHA-256: ${originalCheck.checksum} (INTACT ✓)\n`);

// 2. Create Temporary Copy
console.log("Step 2: Creating temporary copy for controlled modification...");
const originalContent = fs.readFileSync(ORIGINAL_BASELINE, "utf8");
// Modify one character in a test condition
const tamperedContent = originalContent.replace("AUTH-001", "AUTH-001-TAMPERED");
fs.writeFileSync(TEMP_BASELINE, tamperedContent, "utf8");
console.log(`Temporary tampered file written: ${TEMP_BASELINE}\n`);

// 3. Run Verifier against Tampered File
console.log("Step 3: Executing verifier against tampered file...");
const tamperedCheck = verifyBaselineIntegrity(TEMP_BASELINE);
console.log(`Tampered File SHA-256: ${tamperedCheck.checksum}`);
console.log(`Expected SHA-256:      ${tamperedCheck.expectedChecksum}`);
console.log(`Verdict Intact:        ${tamperedCheck.intact}`);
console.log(`Reported Errors:       ${tamperedCheck.errors.join("; ")}\n`);

// 4. Clean up temporary file
console.log("Step 4: Cleaning up temporary test file...");
fs.unlinkSync(TEMP_BASELINE);
console.log("Temporary file removed.\n");

// 5. Assert Verifier Behavior
console.log("Step 5: Evaluating controlled test results...");
const checksumMismatchCaught = tamperedCheck.errors.some((e) => e.includes("CHECKSUM MISMATCH"));
const isTamperDetected = !tamperedCheck.intact && checksumMismatchCaught;

if (isTamperDetected) {
  console.log("✓ SUCCESS: The integrity verifier successfully detected the unauthorized change!");
  console.log("  - Checksum mismatch was caught.");
  console.log("  - Verification status was FAILED.");
  console.log("  - Original permanent baseline remained completely unaltered.");
  console.log("\n================================================================================");
} else {
  console.error("✗ FAILURE: The verifier failed to catch the unauthorized modification!");
  process.exit(1);
}
