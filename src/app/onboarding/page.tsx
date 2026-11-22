"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  BrainCircuit,
  GraduationCap,
  Code2,
  FolderGit2,
  Target,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { authService } from "@/lib/services/authService";
import { profileService } from "@/lib/services/profileService";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);

  // Initialize with currently logged-in user credentials if available
  const currentUser = authService.getCurrentUser();

  // Step 1: Academic details
  const [college, setCollege] = useState(currentUser?.college || "");
  const [degree, setDegree] = useState(currentUser?.education || "");
  const [gradYear, setGradYear] = useState("2026");
  const [cgpa, setCgpa] = useState("");

  // Step 2: Technical Skills
  const [skills, setSkills] = useState("");

  // Step 3: Projects & Experience
  const [projectTitle, setProjectTitle] = useState("");
  const [projectDesc, setProjectDesc] = useState("");
  const [internshipOrg, setInternshipOrg] = useState("");
  const [internshipRole, setInternshipRole] = useState("");

  // Step 4: Career preferences
  const [targetRole, setTargetRole] = useState("Software Development Engineer I (SDE-1)");
  const [targetCompanies, setTargetCompanies] = useState("");
  const [targetLocation, setTargetLocation] = useState("");

  const handleFinishOnboarding = () => {
    authService.completeOnboarding();

    const educationList = college.trim()
      ? [
          {
            institutionName: college.trim(),
            degreeOrQualification: degree.trim() || "B.Tech in Computer Science",
            startYear: 2022,
            graduationYear: Number(gradYear) || 2026,
            gradeOrPercentage: cgpa.trim() ? `${cgpa.trim()} CGPA` : "N/A",
          },
        ]
      : [];

    const parsedSkills = skills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((skillName) => ({
        skillName,
        category: "Languages" as const,
        proficiencyLevel: "intermediate" as const,
      }));

    const projectsList = projectTitle.trim()
      ? [
          {
            projectTitle: projectTitle.trim(),
            description: projectDesc.trim() || "Key candidate project demonstrating technical design and problem solving.",
            technologies: parsedSkills.slice(0, 3).map((s) => s.skillName),
            repositoryUrl: "",
            projectUrl: "",
          },
        ]
      : [];

    const experienceList = internshipOrg.trim()
      ? [
          {
            organization: internshipOrg.trim(),
            jobTitle: internshipRole.trim() || "Software Engineering Intern",
            employmentType: "internship" as const,
            startDate: "2025-05-01",
            endDate: "2025-07-31",
            currentRoleStatus: false,
            description: "Developed core features and worked with engineering team.",
            technologiesUsed: parsedSkills.slice(0, 3).map((s) => s.skillName),
          },
        ]
      : [];

    profileService.saveProfile({
      education: educationList,
      technicalSkills: parsedSkills,
      projects: projectsList,
      experience: experienceList,
      careerGoals: {
        targetJobRole: targetRole.trim() || "Software Development Engineer I (SDE-1)",
        preferredCompanies: targetCompanies
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        preferredWorkLocation: targetLocation.trim() || "Bengaluru / Remote",
      },
    });

    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-4 md:p-8">
      {/* Top Header */}
      <div className="max-w-2xl w-full mx-auto flex items-center justify-between pb-6">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold">
            <BrainCircuit className="w-5 h-5" />
          </div>
          <span className="text-base font-bold text-slate-900">MockMate Pro</span>
        </div>

        <span className="text-xs font-semibold text-slate-500">
          Step {step} of 4
        </span>
      </div>

      {/* Main Wizard Card */}
      <div className="max-w-2xl w-full mx-auto bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 md:p-10 space-y-6">
        {/* Progress Bar */}
        <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all duration-300"
            style={{ width: `${(step / 4) * 100}%` }}
          />
        </div>

        {/* Step 1 */}
        {step === 1 && (
          <div className="space-y-4 animate-fade-in text-xs">
            <div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-2">
                <GraduationCap className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Academic Background</h2>
              <p className="text-slate-500">Tell us where you study and your current educational focus.</p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-slate-600 font-semibold mb-1">College / University</label>
                <input
                  type="text"
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  placeholder="e.g. Indian Institute of Technology, Bombay"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">Degree & Branch</label>
                <input
                  type="text"
                  value={degree}
                  onChange={(e) => setDegree(e.target.value)}
                  placeholder="e.g. B.Tech in Computer Science and Engineering"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Graduation Year</label>
                  <input
                    type="text"
                    value={gradYear}
                    onChange={(e) => setGradYear(e.target.value)}
                    placeholder="2026"
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">CGPA / Percentage</label>
                  <input
                    type="text"
                    value={cgpa}
                    onChange={(e) => setCgpa(e.target.value)}
                    placeholder="e.g. 8.5"
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 2 */}
        {step === 2 && (
          <div className="space-y-4 animate-fade-in text-xs">
            <div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-2">
                <Code2 className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Technical Skills</h2>
              <p className="text-slate-500">List programming languages, frameworks, and databases you work with.</p>
            </div>

            <div>
              <label className="block text-slate-600 font-semibold mb-1">
                Technical Stack & Skills (comma separated)
              </label>
              <textarea
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                rows={4}
                placeholder="e.g. React, Next.js, TypeScript, Python, SQL, Docker"
                className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium leading-relaxed"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                MockMate uses these to test your algorithmic and architectural mastery during technical rounds.
              </p>
            </div>
          </div>
        )}

        {/* Step 3 */}
        {step === 3 && (
          <div className="space-y-4 animate-fade-in text-xs">
            <div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-2">
                <FolderGit2 className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Projects & Experience</h2>
              <p className="text-slate-500">Highlight your flagship project or recent internship experience.</p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-slate-600 font-semibold mb-1">Flagship Project Title</label>
                <input
                  type="text"
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  placeholder="e.g. Distributed Task Queue"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">Project Summary</label>
                <input
                  type="text"
                  value={projectDesc}
                  onChange={(e) => setProjectDesc(e.target.value)}
                  placeholder="e.g. High-throughput job scheduling engine with Redis and Go workers"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Internship Organization</label>
                  <input
                    type="text"
                    value={internshipOrg}
                    onChange={(e) => setInternshipOrg(e.target.value)}
                    placeholder="e.g. Acme Tech Labs"
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Internship Title</label>
                  <input
                    type="text"
                    value={internshipRole}
                    onChange={(e) => setInternshipRole(e.target.value)}
                    placeholder="e.g. Backend Engineering Intern"
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 4 */}
        {step === 4 && (
          <div className="space-y-4 animate-fade-in text-xs">
            <div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-2">
                <Target className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Career Aspirations</h2>
              <p className="text-slate-500">Where are you aiming to interview?</p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-slate-600 font-semibold mb-1">Target Job Role</label>
                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="e.g. Software Development Engineer I (SDE-1)"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">Preferred Companies</label>
                <input
                  type="text"
                  value={targetCompanies}
                  onChange={(e) => setTargetCompanies(e.target.value)}
                  placeholder="e.g. Google, Microsoft, Amazon, Uber"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">Preferred Location</label>
                <input
                  type="text"
                  value={targetLocation}
                  onChange={(e) => setTargetLocation(e.target.value)}
                  placeholder="e.g. Bengaluru / Hyderabad / Remote"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium"
                />
              </div>
            </div>
          </div>
        )}

        {/* Buttons */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          {step > 1 ? (
            <button
              onClick={() => setStep(step - 1)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Previous
            </button>
          ) : (
            <div />
          )}

          {step < 4 ? (
            <button
              onClick={() => setStep(step + 1)}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs shadow-emerald-600/30"
            >
              Next Step <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              onClick={handleFinishOnboarding}
              className="flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs shadow-emerald-600/30"
            >
              <CheckCircle2 className="w-4 h-4" /> Go to Dashboard
            </button>
          )}
        </div>
      </div>

      <div className="text-center py-4 text-xs text-slate-400">
        MockMate Pro Prototype • Designed for Academic Evaluation
      </div>
    </div>
  );
}
