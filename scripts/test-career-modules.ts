// Mock localStorage for Node.js test environment
const memStore = new Map<string, string>();
if (typeof window === "undefined") {
  (global as any).window = {
    localStorage: {
      getItem: (k: string) => memStore.get(k) ?? null,
      setItem: (k: string, v: string) => memStore.set(k, v),
      removeItem: (k: string) => memStore.delete(k),
      clear: () => memStore.clear(),
      key: (i: number) => Array.from(memStore.keys())[i],
      get length() {
        return memStore.size;
      },
    },
  };
}

import { authService } from "../src/lib/services/authService";
import { companyService, extractCompanyRegion } from "../src/lib/services/companyService";
import { jobRoleService, parseSalaryRangeLpa } from "../src/lib/services/jobRoleService";
import { profileService } from "../src/lib/services/profileService";
import { COMPANIES_DATASET } from "../src/data/datasets/companies";
import { JOB_ROLES_DATASET } from "../src/data/datasets/jobRoles";

console.log("================================================================================");
console.log("   MOCKMATE CAREER SECTION (COMPANIES & JOB ROLES) UNIT & INTEGRATION SUITE");
console.log("================================================================================");

const results: { id: string; desc: string; pass: boolean; details: string }[] = [];

function check(id: string, desc: string, pass: boolean, details: string) {
  results.push({ id, desc, pass, details });
  console.log(`${pass ? "✓ [PASS]" : "✗ [FAIL]"} ${id}: ${desc} — ${details}`);
}

// Register isolated User A
authService.register({
  name: "Career User A",
  email: `career_a_${Date.now()}@college.edu`,
  password: "Password123!",
  college: "NIT Surathkal",
  education: "B.Tech CS",
  branch: "Computer Science",
});

const allCompanies = companyService.getCompanies();
const allRoles = jobRoleService.getJobRoles();

// CAR-001: Catalog completeness & bidirectional integrity
const uncovered = allCompanies.filter((c) => jobRoleService.getJobRolesByCompany(c.id).length === 0);
const orphanRoles = allRoles.filter((r) => !allCompanies.some((c) => c.id === r.companyId));
const companiesWithTech = allCompanies.filter((c) => c.techStack && c.techStack.length > 0);
check(
  "CAR-001",
  "All 26 companies have >=1 cataloged role, techStack, and zero orphaned roles",
  allCompanies.length === COMPANIES_DATASET.length &&
    allRoles.length === JOB_ROLES_DATASET.length &&
    uncovered.length === 0 &&
    orphanRoles.length === 0 &&
    companiesWithTech.length === allCompanies.length,
  `companies=${allCompanies.length}, roles=${allRoles.length}, uncovered=${uncovered.length}, orphans=${orphanRoles.length}, withTech=${companiesWithTech.length}`
);

// CAR-002: Company search across techStack, headquarters, industry, popularRoles
const rustMatches = companyService.filterAndSortCompanies({ query: "Rust" }, allRoles);
const indiaVeryHigh = companyService.filterAndSortCompanies(
  { region: "India Presence", difficulty: "Very High", sortBy: "name_asc" },
  allRoles
);
const isAscSorted = indiaVeryHigh.every(
  (c, idx) => idx === 0 || indiaVeryHigh[idx - 1].name.localeCompare(c.name) <= 0
);
check(
  "CAR-002",
  "Company search, multi-filters (region + hiring bar), and sorting return accurate results",
  rustMatches.some((c) => c.name === "Cloudflare") &&
    indiaVeryHigh.length > 0 &&
    indiaVeryHigh.every((c) => extractCompanyRegion(c.headquarters).includes("India Presence") && c.hiringDifficulty === "Very High") &&
    isAscSorted,
  `rustMatches=${rustMatches.map((c) => c.name).join(",")}; indiaVeryHigh=${indiaVeryHigh.map((c) => c.name).join(",")}`
);

// CAR-003: Legacy cached catalog upgrade preserves custom items & bookmarks while hydrating missing fields
const legacyPartial = COMPANIES_DATASET.slice(0, 10).map((c) => ({ ...c, techStack: undefined }));
(global as any).window.localStorage.setItem("mockmate_proto_companies_catalog", JSON.stringify(legacyPartial));
const upgradedCompanies = companyService.getCompanies();
check(
  "CAR-003",
  "Seed catalog merge upgrades partial cached catalogs cleanly",
  upgradedCompanies.length === COMPANIES_DATASET.length &&
    upgradedCompanies.every((c) => Boolean(c.techStack && c.techStack.length > 0)),
  `count=${upgradedCompanies.length}`
);

// CAR-004: Job role multi-criteria filtering & numeric salary bounds sorting
const aiMidHard = jobRoleService.filterAndSortRoles({
  category: "Data Science & AI",
  experienceLevel: "mid",
  difficulty: "Hard",
  sortBy: "salary_desc",
});
const salarySorted = aiMidHard.every(
  (r, i) => i === 0 || parseSalaryRangeLpa(aiMidHard[i - 1].averageSalary).mid >= parseSalaryRangeLpa(r.averageSalary).mid
);
check(
  "CAR-004",
  "Job Role multi-filters & numeric salary_desc sorting behave deterministically",
  aiMidHard.length >= 3 &&
    aiMidHard.every((r) => r.category === "Data Science & AI" && r.experienceLevel === "mid" && r.difficulty === "Hard") &&
    salarySorted,
  `matches=${aiMidHard.length}, salaries=${aiMidHard.map((r) => r.averageSalary).join(" | ")}`
);

// CAR-005: Job role deep search (responsibilities, preferredSkills, interviewTopics)
const raftRoles = jobRoleService.filterAndSortRoles({ query: "WiredTiger" });
check(
  "CAR-005",
  "Job role search indexes preferredSkills and responsibilities",
  raftRoles.some((r) => r.companyName === "MongoDB" && r.title.includes("Kernel")),
  `matches=${raftRoles.map((r) => r.id).join(",")}`
);

// CAR-006: Target Company & Target Role persistence into Career Goals
companyService.setTargetCompany("DoorDash");
jobRoleService.setTargetRole("Backend Software Engineer (Logistics Dispatch)", "DoorDash");
const prof = profileService.getProfile();
check(
  "CAR-006",
  "Set as Target Company & Set as Target Role persist cleanly into user profile Career Goals",
  prof.careerGoals.preferredCompanies?.[0] === "DoorDash" &&
    prof.careerGoals.targetJobRole === "Backend Software Engineer (Logistics Dispatch)",
  `preferredCompanies=${JSON.stringify(prof.careerGoals.preferredCompanies)}, targetRole=${prof.careerGoals.targetJobRole}`
);

// CAR-007: Account isolation for bookmarks across User A and User B
const initialStripeBookmark = Boolean(companyService.getCompanyById("comp_stripe")?.bookmarked);
companyService.toggleBookmark("comp_stripe");
const afterToggleUserA = Boolean(companyService.getCompanyById("comp_stripe")?.bookmarked);

authService.register({
  name: "Career User B",
  email: `career_b_${Date.now()}@college.edu`,
  password: "Password123!",
  college: "IIT Madras",
  education: "B.Tech EE",
  branch: "Electrical",
});
const userBTargetComp = companyService.getTargetCompanies();
const userBTargetRole = jobRoleService.getTargetRole();
companyService.toggleBookmark("comp_nvidia");
const userBNvidia = Boolean(companyService.getCompanyById("comp_nvidia")?.bookmarked);

check(
  "CAR-007",
  "Career preferences and bookmarks isolate per user account",
  afterToggleUserA !== initialStripeBookmark &&
    userBTargetComp.length === 0 &&
    userBTargetRole === "" &&
    userBNvidia === true,
  `userAStripeToggled=${afterToggleUserA !== initialStripeBookmark}, userBTargets=${userBTargetComp.length}`
);

// CAR-008: Corrupted storage graceful fallback without crash
(global as any).window.localStorage.setItem("companies_catalog", "{invalid_json");
(global as any).window.localStorage.setItem("job_roles_catalog", "{invalid_json");
const fallbackComps = companyService.getCompanies();
const fallbackRoles = jobRoleService.getJobRoles();
check(
  "CAR-008",
  "Corrupted catalog storage falls back cleanly without throwing",
  fallbackComps.length === COMPANIES_DATASET.length && fallbackRoles.length === JOB_ROLES_DATASET.length,
  `companies=${fallbackComps.length}, roles=${fallbackRoles.length}`
);

const passed = results.filter((r) => r.pass).length;
const failed = results.filter((r) => !r.pass).length;
console.log("\n================================================================================");
console.log(`CAREER MODULE TESTS: ${passed}/${results.length} PASSED, ${failed} FAILED`);
console.log("================================================================================");
if (failed > 0) process.exit(1);
