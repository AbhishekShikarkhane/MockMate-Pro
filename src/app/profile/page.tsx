"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  User,
  GraduationCap,
  Code2,
  Briefcase,
  FolderGit2,
  Target,
  Save,
  CheckCircle2,
  Plus,
  Trash2,
  RefreshCw,
  Award,
  Trophy,
  Layers,
  AlertCircle,
  FileText,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ProfileIntelligencePanel } from "@/components/profile/ProfileIntelligencePanel";
import { profileService, normalizeUserProfile } from "@/lib/services/profileService";
import {
  UserProfile,
  TechnicalSkill,
  ProjectItem,
  ExperienceItem,
  EducationItem,
  CertificationItem,
  AchievementItem,
  OptionalSectionEntry,
  ProfileValidationIssue,
} from "@/types";

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [softSkillDraft, setSoftSkillDraft] = useState("");
  const [showOptionalSections, setShowOptionalSections] = useState(false);

  useEffect(() => {
    const loaded = profileService.getProfile();
    setProfile(loaded);
    const hasOpt =
      (loaded.optionalSections?.leadership?.length || 0) > 0 ||
      (loaded.optionalSections?.volunteering?.length || 0) > 0 ||
      (loaded.optionalSections?.extracurriculars?.length || 0) > 0 ||
      (loaded.optionalSections?.publications?.length || 0) > 0;
    setShowOptionalSections(hasOpt);
  }, []);

  if (!profile) return null;

  const normalized = normalizeUserProfile(profile);
  const validation = profileService.validateProfileData(normalized);
  const completeness = profileService.getCompletenessReport(normalized);

  const jumpToSection = (sectionKey: ProfileValidationIssue["section"]) => {
    const el = document.getElementById(`section-${sectionKey}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMessage(null);
    setSaveError(null);

    const check = profileService.validateProfileData(normalized);
    if (!check.isValid) {
      setSaveError(check.errors[0]?.message || "Please resolve profile validation errors before saving.");
      jumpToSection(check.errors[0]?.section || "personal");
      return;
    }

    const updated = profileService.saveProfile(normalized);
    setProfile(updated);
    setSavedMessage("Profile validated and saved! Changes sync automatically to Resume Builder and AI workflows.");
    setTimeout(() => setSavedMessage(null), 4000);
  };

  const handleReset = () => {
    setSaveError(null);
    const res = profileService.resetToDefault();
    setProfile(res);
    setSavedMessage("Profile reset to default baseline.");
    setTimeout(() => setSavedMessage(null), 3000);
  };

  // Technical Skill management
  const addSkill = () => {
    setProfile({
      ...normalized,
      technicalSkills: [
        ...normalized.technicalSkills,
        { skillName: "", category: "Languages", proficiencyLevel: "intermediate" },
      ],
    });
  };

  const removeSkill = (index: number) => {
    const updated = [...normalized.technicalSkills];
    updated.splice(index, 1);
    setProfile({ ...normalized, technicalSkills: updated });
  };

  // Soft Skill management
  const addSoftSkill = () => {
    const val = softSkillDraft.trim();
    if (!val) return;
    const currentSoft = normalized.softSkills || [];
    if (!currentSoft.some((s) => s.toLowerCase() === val.toLowerCase())) {
      setProfile({ ...normalized, softSkills: [...currentSoft, val] });
    }
    setSoftSkillDraft("");
  };

  const removeSoftSkill = (idx: number) => {
    const currentSoft = [...(normalized.softSkills || [])];
    currentSoft.splice(idx, 1);
    setProfile({ ...normalized, softSkills: currentSoft });
  };

  // Project management
  const addProject = () => {
    const newProject: ProjectItem = {
      projectTitle: "New Engineering Project",
      description: "Concise summary explaining problem solved, implementation architecture, and measurable outcomes.",
      technologies: ["React", "TypeScript"],
      role: "Full-Stack Developer",
      duration: "",
      problemSolved: "",
      implementationDetails: "",
      measurableImpact: "",
      repositoryUrl: "",
      projectUrl: "",
    };
    setProfile({
      ...normalized,
      projects: [...normalized.projects, newProject],
    });
  };

  const removeProject = (index: number) => {
    const updated = [...normalized.projects];
    updated.splice(index, 1);
    setProfile({ ...normalized, projects: updated });
  };

  // Experience management
  const addExperience = () => {
    const newExp: ExperienceItem = {
      organization: "Organization Name",
      jobTitle: "Software Engineering Intern",
      employmentType: "internship",
      startDate: "2025-05-01",
      endDate: "2025-07-31",
      currentRoleStatus: false,
      description: "Engineered reliable software components and documented measurable outcomes.",
      responsibilities: [],
      achievements: [],
      measurableResults: [],
      technologiesUsed: ["TypeScript"],
    };
    setProfile({
      ...normalized,
      experience: [...normalized.experience, newExp],
    });
  };

  const removeExperience = (index: number) => {
    const updated = [...normalized.experience];
    updated.splice(index, 1);
    setProfile({ ...normalized, experience: updated });
  };

  // Education management
  const addEducation = () => {
    const newEdu: EducationItem = {
      institutionName: "University / Institute",
      degreeOrQualification: "B.Tech in Computer Science",
      branchOrSpecialization: "Computer Science",
      startYear: 2022,
      graduationYear: 2026,
      currentStudyStatus: true,
      gradeOrPercentage: "",
      relevantCoursework: [],
    };
    setProfile({
      ...normalized,
      education: [...normalized.education, newEdu],
    });
  };

  const removeEducation = (index: number) => {
    if (normalized.education.length <= 1) return;
    const updated = [...normalized.education];
    updated.splice(index, 1);
    setProfile({ ...normalized, education: updated });
  };

  // Certification management
  const addCertification = () => {
    const nextCert: CertificationItem = {
      certificationName: "Certification Name",
      issuingOrganization: "Issuing Organization",
      issueDate: "",
      credentialId: "",
      credentialUrl: "",
    };
    setProfile({
      ...normalized,
      certifications: [...normalized.certifications, nextCert],
    });
  };

  const removeCertification = (index: number) => {
    const updated = [...normalized.certifications];
    updated.splice(index, 1);
    setProfile({ ...normalized, certifications: updated });
  };

  // Achievement management
  const addAchievement = () => {
    const nextAch: AchievementItem = {
      title: "Achievement / Honor Title",
      category: "accomplishment",
      issuerOrContext: "",
      date: "",
      description: "",
    };
    setProfile({
      ...normalized,
      achievements: [...(normalized.achievements || []), nextAch],
    });
  };

  const removeAchievement = (index: number) => {
    const updated = [...(normalized.achievements || [])];
    updated.splice(index, 1);
    setProfile({ ...normalized, achievements: updated });
  };

  // Optional Section helpers
  const addOptionalEntry = (key: "leadership" | "volunteering" | "extracurriculars" | "publications") => {
    setShowOptionalSections(true);
    const currentList = normalized.optionalSections?.[key] || [];
    const entry: OptionalSectionEntry = {
      title: "",
      organizationOrVenue: "",
      dateOrDuration: "",
      description: "",
    };
    setProfile({
      ...normalized,
      optionalSections: {
        ...normalized.optionalSections,
        [key]: [...currentList, entry],
      },
    });
  };

  const removeOptionalEntry = (
    key: "leadership" | "volunteering" | "extracurriculars" | "publications",
    idx: number
  ) => {
    const currentList = [...(normalized.optionalSections?.[key] || [])];
    currentList.splice(idx, 1);
    setProfile({
      ...normalized,
      optionalSections: {
        ...normalized.optionalSections,
        [key]: currentList,
      },
    });
  };

  const avatarOptions = [
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
  ];

  return (
    <AppShell>
      <form onSubmit={handleSave} className="space-y-6">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200">
              <User className="w-3.5 h-3.5 text-emerald-600" />
              Master Candidate Profile
            </div>
            <h1 className="text-xl md:text-2xl font-bold text-slate-900 mt-1">
              Student Profile & Credentials
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Master career record powering personalized MockMate AI interviews and Resume Intelligence generation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/resume?tab=generate"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-bold transition-colors"
            >
              <FileText className="w-3.5 h-3.5" /> Resume Builder
            </Link>

            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-medium transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Reset Default
            </button>

            <button
              type="submit"
              data-testid="save-profile-btn"
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs shadow-emerald-600/30 transition-all active:scale-98"
            >
              <Save className="w-4 h-4" /> Save Profile
            </button>
          </div>
        </div>

        {saveError && (
          <div
            data-testid="profile-save-error"
            className="p-3.5 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs font-semibold flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{saveError}</span>
          </div>
        )}

        {savedMessage && (
          <div
            data-testid="profile-save-success"
            className="p-3.5 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs font-medium flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{savedMessage}</span>
          </div>
        )}

        {/* Live Completeness & Validation Diagnostics */}
        <ProfileIntelligencePanel
          completeness={completeness}
          validation={validation}
          onJumpToSection={jumpToSection}
        />

        {/* Section 1: Personal Details, Contact & Professional Links */}
        <div id="section-personal" className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-2 border-b border-slate-100">
            <User className="w-4 h-4 text-emerald-600" /> Personal Information, Location & Professional Links
          </h2>

          <div className="flex flex-wrap items-center gap-4 pb-2">
            <div className="w-16 h-16 rounded-full overflow-hidden bg-slate-100 border-2 border-emerald-500 shrink-0">
              {normalized.avatarUrl ? (
                <img src={normalized.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-bold text-slate-400">
                  {normalized.fullName.charAt(0)}
                </div>
              )}
            </div>

            <div className="space-y-1">
              <span className="text-xs font-semibold text-slate-700 block">Select Profile Avatar:</span>
              <div className="flex items-center gap-2">
                {avatarOptions.map((url, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setProfile({ ...normalized, avatarUrl: url })}
                    className={`w-9 h-9 rounded-full overflow-hidden border-2 transition-transform ${
                      normalized.avatarUrl === url
                        ? "border-emerald-600 ring-2 ring-emerald-300 scale-105"
                        : "border-slate-200 hover:border-slate-400"
                    }`}
                  >
                    <img src={url} alt={`Option ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Full Name *</label>
              <input
                type="text"
                value={normalized.fullName}
                onChange={(e) => setProfile({ ...normalized, fullName: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="block text-slate-600 font-semibold mb-1">Email Address *</label>
              <input
                type="email"
                value={normalized.email}
                onChange={(e) => setProfile({ ...normalized, email: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="block text-slate-600 font-semibold mb-1">Phone Number</label>
              <input
                type="text"
                value={normalized.phoneNumber || ""}
                onChange={(e) => setProfile({ ...normalized, phoneNumber: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="block text-slate-600 font-semibold mb-1">Location</label>
              <input
                type="text"
                value={normalized.location || ""}
                onChange={(e) => setProfile({ ...normalized, location: e.target.value })}
                placeholder="Bengaluru, India"
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="block text-slate-600 font-semibold mb-1">LinkedIn URL</label>
              <input
                type="text"
                value={normalized.linkedinUrl || ""}
                onChange={(e) => setProfile({ ...normalized, linkedinUrl: e.target.value })}
                placeholder="https://linkedin.com/in/..."
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="block text-slate-600 font-semibold mb-1">GitHub URL</label>
              <input
                type="text"
                value={normalized.githubUrl || ""}
                onChange={(e) => setProfile({ ...normalized, githubUrl: e.target.value })}
                placeholder="https://github.com/..."
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="block text-slate-600 font-semibold mb-1">Portfolio URL</label>
              <input
                type="text"
                value={normalized.portfolioUrl || ""}
                onChange={(e) => setProfile({ ...normalized, portfolioUrl: e.target.value })}
                placeholder="https://portfolio.dev"
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="block text-slate-600 font-semibold mb-1">Personal Website</label>
              <input
                type="text"
                value={normalized.websiteUrl || ""}
                onChange={(e) => setProfile({ ...normalized, websiteUrl: e.target.value })}
                placeholder="https://..."
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div className="text-xs">
            <label className="block text-slate-600 font-semibold mb-1">Short Profile Bio</label>
            <textarea
              value={normalized.bio || ""}
              onChange={(e) => setProfile({ ...normalized, bio: e.target.value })}
              placeholder="Share a concise professional bio highlighting your technical background..."
              rows={2}
              className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
        </div>

        {/* Section 2: Career Goals & Resume Summary */}
        <div id="section-career" className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-2 border-b border-slate-100">
            <Target className="w-4 h-4 text-emerald-600" /> Career Information & Resume Summary
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Target Job Role</label>
              <input
                type="text"
                value={normalized.careerGoals.targetJobRole || ""}
                placeholder="e.g. Software Development Engineer I (SDE-1)"
                onChange={(e) =>
                  setProfile({
                    ...normalized,
                    careerGoals: { ...normalized.careerGoals, targetJobRole: e.target.value },
                  })
                }
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800"
              />
            </div>

            <div>
              <label className="block text-slate-600 font-semibold mb-1">Preferred Industry</label>
              <input
                type="text"
                value={normalized.careerGoals.preferredIndustry || ""}
                placeholder="e.g. Cloud & AI Systems"
                onChange={(e) =>
                  setProfile({
                    ...normalized,
                    careerGoals: { ...normalized.careerGoals, preferredIndustry: e.target.value },
                  })
                }
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800"
              />
            </div>

            <div>
              <label className="block text-slate-600 font-semibold mb-1">Preferred Work Location</label>
              <input
                type="text"
                value={normalized.careerGoals.preferredWorkLocation || ""}
                placeholder="e.g. Bengaluru / Hyderabad / Remote"
                onChange={(e) =>
                  setProfile({
                    ...normalized,
                    careerGoals: { ...normalized.careerGoals, preferredWorkLocation: e.target.value },
                  })
                }
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Professional Resume Summary</label>
              <textarea
                rows={2}
                value={normalized.careerGoals.professionalSummary || ""}
                placeholder="Concise factual summary used as your default resume intro..."
                onChange={(e) =>
                  setProfile({
                    ...normalized,
                    careerGoals: { ...normalized.careerGoals, professionalSummary: e.target.value },
                  })
                }
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800"
              />
            </div>

            <div>
              <label className="block text-slate-600 font-semibold mb-1">Career Objective</label>
              <textarea
                rows={2}
                value={normalized.careerGoals.careerObjectives || ""}
                placeholder="Career focus and engineering trajectory..."
                onChange={(e) =>
                  setProfile({
                    ...normalized,
                    careerGoals: { ...normalized.careerGoals, careerObjectives: e.target.value },
                  })
                }
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Preferred Companies (comma-separated)</label>
              <input
                type="text"
                value={(normalized.careerGoals.preferredCompanies || []).join(", ")}
                placeholder="Google, Microsoft, Amazon"
                onChange={(e) =>
                  setProfile({
                    ...normalized,
                    careerGoals: {
                      ...normalized.careerGoals,
                      preferredCompanies: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                    },
                  })
                }
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800"
              />
            </div>

            <div>
              <label className="block text-slate-600 font-semibold mb-1">Career Interests (comma-separated)</label>
              <input
                type="text"
                value={(normalized.careerGoals.careerInterests || []).join(", ")}
                placeholder="Distributed Systems, Full-Stack Web"
                onChange={(e) =>
                  setProfile({
                    ...normalized,
                    careerGoals: {
                      ...normalized.careerGoals,
                      careerInterests: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                    },
                  })
                }
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Academic Background */}
        <div id="section-education" className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-emerald-600" /> Academic Background
            </h2>
            <button
              type="button"
              onClick={addEducation}
              className="flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              <Plus className="w-3.5 h-3.5" /> Add Institution
            </button>
          </div>

          <div className="space-y-3">
            {normalized.education.map((edu, idx) => (
              <div key={idx} className="p-4 bg-slate-50/60 rounded-xl border border-slate-200 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">Institution #{idx + 1}</span>
                  {normalized.education.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeEducation(idx)}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                  <div className="lg:col-span-2">
                    <label className="block text-slate-500 font-semibold mb-1">Institution Name *</label>
                    <input
                      type="text"
                      value={edu.institutionName}
                      onChange={(e) => {
                        const updated = [...normalized.education];
                        updated[idx] = { ...updated[idx], institutionName: e.target.value };
                        setProfile({ ...normalized, education: updated });
                      }}
                      className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 font-semibold mb-1">Degree / Program *</label>
                    <input
                      type="text"
                      value={edu.degreeOrQualification}
                      onChange={(e) => {
                        const updated = [...normalized.education];
                        updated[idx] = { ...updated[idx], degreeOrQualification: e.target.value };
                        setProfile({ ...normalized, education: updated });
                      }}
                      className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 font-semibold mb-1">Branch / Major</label>
                    <input
                      type="text"
                      value={edu.branchOrSpecialization || ""}
                      onChange={(e) => {
                        const updated = [...normalized.education];
                        updated[idx] = { ...updated[idx], branchOrSpecialization: e.target.value };
                        setProfile({ ...normalized, education: updated });
                      }}
                      className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 font-semibold mb-1">Start / Grad Year</label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="number"
                        placeholder="Start"
                        value={edu.startYear ?? ""}
                        onChange={(e) => {
                          const updated = [...normalized.education];
                          updated[idx] = { ...updated[idx], startYear: e.target.value ? Number(e.target.value) : undefined };
                          setProfile({ ...normalized, education: updated });
                        }}
                        className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                      />
                      <input
                        type="number"
                        placeholder="End"
                        value={edu.graduationYear ?? ""}
                        onChange={(e) => {
                          const updated = [...normalized.education];
                          updated[idx] = { ...updated[idx], graduationYear: e.target.value ? Number(e.target.value) : undefined };
                          setProfile({ ...normalized, education: updated });
                        }}
                        className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-500 font-semibold mb-1">Grade / CGPA</label>
                    <input
                      type="text"
                      placeholder="8.82 CGPA / 95%"
                      value={edu.gradeOrPercentage ?? ""}
                      onChange={(e) => {
                        const updated = [...normalized.education];
                        updated[idx] = { ...updated[idx], gradeOrPercentage: e.target.value };
                        setProfile({ ...normalized, education: updated });
                      }}
                      className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Relevant Coursework (comma-separated)</label>
                  <input
                    type="text"
                    placeholder="Data Structures, Operating Systems, DBMS"
                    value={(edu.relevantCoursework || []).join(", ")}
                    onChange={(e) => {
                      const updated = [...normalized.education];
                      updated[idx] = {
                        ...updated[idx],
                        relevantCoursework: e.target.value.split(",").map((c) => c.trim()).filter(Boolean),
                      };
                      setProfile({ ...normalized, education: updated });
                    }}
                    className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 4: Technical & Soft Skills */}
        <div id="section-skills" className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Code2 className="w-4 h-4 text-emerald-600" /> Technical & Soft Skills
            </h2>
            <button
              type="button"
              onClick={addSkill}
              className="flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              <Plus className="w-3.5 h-3.5" /> Add Skill
            </button>
          </div>

          {normalized.technicalSkills.length === 0 ? (
            <div className="p-6 text-center border border-dashed border-slate-200 rounded-xl text-slate-400 text-xs space-y-2">
              <p>No technical skills added yet.</p>
              <button
                type="button"
                onClick={addSkill}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-semibold text-xs hover:bg-emerald-100 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Add Your First Skill
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {normalized.technicalSkills.map((sk, idx) => (
                <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={sk.skillName}
                      placeholder="Skill name (e.g. TypeScript)"
                      onChange={(e) => {
                        const updated = [...normalized.technicalSkills];
                        updated[idx] = { ...updated[idx], skillName: e.target.value };
                        setProfile({ ...normalized, technicalSkills: updated });
                      }}
                      className="flex-1 bg-white p-1.5 rounded-lg border border-slate-200 font-semibold text-slate-800 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeSkill(idx)}
                      className="text-slate-400 hover:text-red-600 shrink-0 p-1"
                      title="Remove skill"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={sk.category || "Core CS"}
                      onChange={(e) => {
                        const updated = [...normalized.technicalSkills];
                        updated[idx] = { ...updated[idx], category: e.target.value as TechnicalSkill["category"] };
                        setProfile({ ...normalized, technicalSkills: updated });
                      }}
                      className="p-1 rounded-md border border-slate-200 bg-white text-[11px] font-medium"
                    >
                      <option value="Languages">Languages</option>
                      <option value="Frameworks">Frameworks</option>
                      <option value="Technologies">Technologies</option>
                      <option value="Databases">Databases</option>
                      <option value="Cloud & DevOps">Cloud & DevOps</option>
                      <option value="Core CS">Core CS</option>
                      <option value="Tools">Tools</option>
                      <option value="Other">Other</option>
                    </select>

                    <select
                      value={sk.proficiencyLevel || "intermediate"}
                      onChange={(e) => {
                        const updated = [...normalized.technicalSkills];
                        updated[idx] = {
                          ...updated[idx],
                          proficiencyLevel: e.target.value as TechnicalSkill["proficiencyLevel"],
                        };
                        setProfile({ ...normalized, technicalSkills: updated });
                      }}
                      className="p-1 rounded-md border border-slate-200 bg-white text-[11px] font-semibold text-emerald-800 uppercase"
                    >
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                      <option value="expert">Expert</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Soft Skills */}
          <div className="pt-3 border-t border-slate-100 text-xs space-y-2">
            <label className="block text-slate-700 font-bold">Soft Skills</label>
            <div className="flex flex-wrap gap-2">
              {(normalized.softSkills || []).map((soft, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium"
                >
                  {soft}
                  <button type="button" onClick={() => removeSoftSkill(idx)} className="text-emerald-600 hover:text-red-600">
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2 max-w-md">
              <input
                type="text"
                value={softSkillDraft}
                onChange={(e) => setSoftSkillDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addSoftSkill();
                  }
                }}
                placeholder="Add soft skill (e.g. Technical Communication)"
                className="flex-1 p-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-800"
              />
              <button
                type="button"
                onClick={addSoftSkill}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
              >
                Add
              </button>
            </div>
          </div>
        </div>

        {/* Section 5: Flagship Projects */}
        <div id="section-projects" className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FolderGit2 className="w-4 h-4 text-emerald-600" /> Flagship Projects
            </h2>
            <button
              type="button"
              onClick={addProject}
              className="flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              <Plus className="w-3.5 h-3.5" /> Add Project
            </button>
          </div>

          {normalized.projects.length === 0 ? (
            <div className="p-6 text-center border border-dashed border-slate-200 rounded-xl text-slate-400 text-xs space-y-2">
              <p>No flagship projects added yet.</p>
              <button
                type="button"
                onClick={addProject}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-semibold text-xs hover:bg-emerald-100 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Add Your First Project
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {normalized.projects.map((proj, idx) => (
                <div key={idx} className="p-4 bg-slate-50/60 rounded-xl border border-slate-200 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 flex-1">
                      <input
                        type="text"
                        value={proj.projectTitle}
                        onChange={(e) => {
                          const updated = [...normalized.projects];
                          updated[idx] = { ...updated[idx], projectTitle: e.target.value };
                          setProfile({ ...normalized, projects: updated });
                        }}
                        placeholder="Project Title *"
                        className="font-bold text-sm text-slate-900 bg-white p-1.5 rounded-lg border border-slate-200 max-w-xs w-full"
                      />
                      <input
                        type="text"
                        value={proj.role || ""}
                        onChange={(e) => {
                          const updated = [...normalized.projects];
                          updated[idx] = { ...updated[idx], role: e.target.value };
                          setProfile({ ...normalized, projects: updated });
                        }}
                        placeholder="Role (e.g. Lead Developer)"
                        className="text-slate-700 bg-white p-1.5 rounded-lg border border-slate-200 max-w-[180px] w-full"
                      />
                      <input
                        type="text"
                        value={proj.duration || ""}
                        onChange={(e) => {
                          const updated = [...normalized.projects];
                          updated[idx] = { ...updated[idx], duration: e.target.value };
                          setProfile({ ...normalized, projects: updated });
                        }}
                        placeholder="Duration (e.g. Jan–Mar 2025)"
                        className="text-slate-700 bg-white p-1.5 rounded-lg border border-slate-200 max-w-[180px] w-full"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeProject(idx)}
                      className="text-slate-400 hover:text-red-600 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div>
                    <label className="block text-slate-500 font-semibold mb-1">Project Description *</label>
                    <textarea
                      value={proj.description}
                      onChange={(e) => {
                        const updated = [...normalized.projects];
                        updated[idx] = { ...updated[idx], description: e.target.value };
                        setProfile({ ...normalized, projects: updated });
                      }}
                      rows={2}
                      className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-slate-500 font-semibold mb-1">Technologies Used (comma-separated)</label>
                      <input
                        type="text"
                        value={(proj.technologies || []).join(", ")}
                        onChange={(e) => {
                          const updated = [...normalized.projects];
                          updated[idx] = {
                            ...updated[idx],
                            technologies: e.target.value.split(",").map((t) => t.trim()).filter(Boolean),
                          };
                          setProfile({ ...normalized, projects: updated });
                        }}
                        placeholder="React, TypeScript, Go"
                        className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 font-semibold mb-1">Problem Solved</label>
                      <input
                        type="text"
                        value={proj.problemSolved || ""}
                        onChange={(e) => {
                          const updated = [...normalized.projects];
                          updated[idx] = { ...updated[idx], problemSolved: e.target.value };
                          setProfile({ ...normalized, projects: updated });
                        }}
                        placeholder="Core challenge addressed"
                        className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 font-semibold mb-1">Measurable Impact</label>
                      <input
                        type="text"
                        value={proj.measurableImpact || ""}
                        onChange={(e) => {
                          const updated = [...normalized.projects];
                          updated[idx] = { ...updated[idx], measurableImpact: e.target.value };
                          setProfile({ ...normalized, projects: updated });
                        }}
                        placeholder="e.g. Reduced query latency by 40%"
                        className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-500 font-semibold mb-1">GitHub / Repository Link</label>
                      <input
                        type="text"
                        value={proj.repositoryUrl || ""}
                        onChange={(e) => {
                          const updated = [...normalized.projects];
                          updated[idx] = { ...updated[idx], repositoryUrl: e.target.value };
                          setProfile({ ...normalized, projects: updated });
                        }}
                        placeholder="https://github.com/..."
                        className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 font-semibold mb-1">Live Demo Link</label>
                      <input
                        type="text"
                        value={proj.projectUrl || ""}
                        onChange={(e) => {
                          const updated = [...normalized.projects];
                          updated[idx] = { ...updated[idx], projectUrl: e.target.value };
                          setProfile({ ...normalized, projects: updated });
                        }}
                        placeholder="https://..."
                        className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 6: Work, Internship, Freelance & Research Experience */}
        <div id="section-experience" className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-emerald-600" /> Work Experience, Internships & Research
            </h2>
            <button
              type="button"
              onClick={addExperience}
              className="flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              <Plus className="w-3.5 h-3.5" /> Add Experience
            </button>
          </div>

          {normalized.experience.length === 0 ? (
            <div className="p-6 text-center border border-dashed border-slate-200 rounded-xl text-slate-400 text-xs space-y-2">
              <p>No internships or work experience added yet.</p>
              <button
                type="button"
                onClick={addExperience}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-semibold text-xs hover:bg-emerald-100 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Add Your First Experience
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {normalized.experience.map((exp, idx) => (
                <div key={idx} className="p-4 bg-slate-50/60 rounded-xl border border-slate-200 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800">Experience #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => removeExperience(idx)}
                      className="text-slate-400 hover:text-red-600 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <div>
                      <label className="block text-slate-500 font-semibold mb-1">Organization *</label>
                      <input
                        type="text"
                        value={exp.organization}
                        onChange={(e) => {
                          const updated = [...normalized.experience];
                          updated[idx] = { ...updated[idx], organization: e.target.value };
                          setProfile({ ...normalized, experience: updated });
                        }}
                        className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-500 font-semibold mb-1">Position / Role Title *</label>
                      <input
                        type="text"
                        value={exp.jobTitle}
                        onChange={(e) => {
                          const updated = [...normalized.experience];
                          updated[idx] = { ...updated[idx], jobTitle: e.target.value };
                          setProfile({ ...normalized, experience: updated });
                        }}
                        className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-500 font-semibold mb-1">Type</label>
                      <select
                        value={exp.employmentType || "internship"}
                        onChange={(e) => {
                          const updated = [...normalized.experience];
                          updated[idx] = {
                            ...updated[idx],
                            employmentType: e.target.value as ExperienceItem["employmentType"],
                          };
                          setProfile({ ...normalized, experience: updated });
                        }}
                        className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                      >
                        <option value="internship">Internship</option>
                        <option value="full-time">Full-Time</option>
                        <option value="part-time">Part-Time</option>
                        <option value="freelance">Freelance</option>
                        <option value="research">Research</option>
                        <option value="contract">Contract</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-500 font-semibold mb-1">Start Date</label>
                      <input
                        type="text"
                        placeholder="YYYY-MM-DD"
                        value={exp.startDate || ""}
                        onChange={(e) => {
                          const updated = [...normalized.experience];
                          updated[idx] = { ...updated[idx], startDate: e.target.value };
                          setProfile({ ...normalized, experience: updated });
                        }}
                        className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-500 font-semibold mb-1">End Date</label>
                      <input
                        type="text"
                        placeholder={exp.currentRoleStatus ? "Present" : "YYYY-MM-DD"}
                        disabled={Boolean(exp.currentRoleStatus)}
                        value={exp.currentRoleStatus ? "Present" : exp.endDate || ""}
                        onChange={(e) => {
                          const updated = [...normalized.experience];
                          updated[idx] = { ...updated[idx], endDate: e.target.value };
                          setProfile({ ...normalized, experience: updated });
                        }}
                        className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800 disabled:opacity-60"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-500 font-semibold mb-1">Responsibilities & Summary</label>
                      <textarea
                        value={exp.description || ""}
                        onChange={(e) => {
                          const updated = [...normalized.experience];
                          updated[idx] = { ...updated[idx], description: e.target.value };
                          setProfile({ ...normalized, experience: updated });
                        }}
                        rows={2}
                        className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 font-semibold mb-1">Technologies Used (comma-separated)</label>
                      <input
                        type="text"
                        value={(exp.technologiesUsed || []).join(", ")}
                        onChange={(e) => {
                          const updated = [...normalized.experience];
                          updated[idx] = {
                            ...updated[idx],
                            technologiesUsed: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                          };
                          setProfile({ ...normalized, experience: updated });
                        }}
                        placeholder="Next.js, Redis, TypeScript"
                        className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                      />
                      <label className="inline-flex items-center gap-1.5 mt-2 text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(exp.currentRoleStatus)}
                          onChange={(e) => {
                            const updated = [...normalized.experience];
                            updated[idx] = { ...updated[idx], currentRoleStatus: e.target.checked };
                            setProfile({ ...normalized, experience: updated });
                          }}
                        />
                        Currently working in this role
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 7: Certifications */}
        <div id="section-certifications" className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-600" /> Certifications
            </h2>
            <button
              type="button"
              onClick={addCertification}
              className="flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              <Plus className="w-3.5 h-3.5" /> Add Certification
            </button>
          </div>

          {normalized.certifications.length === 0 ? (
            <p className="text-xs text-slate-400">No certifications added (optional).</p>
          ) : (
            <div className="space-y-3">
              {normalized.certifications.map((cert, idx) => (
                <div key={idx} className="p-3.5 bg-slate-50/70 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs items-end">
                  <div>
                    <label className="block text-slate-500 font-semibold mb-1">Certification Name *</label>
                    <input
                      type="text"
                      value={cert.certificationName}
                      onChange={(e) => {
                        const updated = [...normalized.certifications];
                        updated[idx] = { ...updated[idx], certificationName: e.target.value };
                        setProfile({ ...normalized, certifications: updated });
                      }}
                      className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 font-semibold mb-1">Issuer *</label>
                    <input
                      type="text"
                      value={cert.issuingOrganization}
                      onChange={(e) => {
                        const updated = [...normalized.certifications];
                        updated[idx] = { ...updated[idx], issuingOrganization: e.target.value };
                        setProfile({ ...normalized, certifications: updated });
                      }}
                      className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 font-semibold mb-1">Issue Date</label>
                    <input
                      type="text"
                      placeholder="YYYY-MM-DD"
                      value={cert.issueDate || ""}
                      onChange={(e) => {
                        const updated = [...normalized.certifications];
                        updated[idx] = { ...updated[idx], issueDate: e.target.value };
                        setProfile({ ...normalized, certifications: updated });
                      }}
                      className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 font-semibold mb-1">Credential ID / URL</label>
                    <input
                      type="text"
                      placeholder="ID or https://..."
                      value={cert.credentialUrl || cert.credentialId || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        const updated = [...normalized.certifications];
                        updated[idx] = val.startsWith("http")
                          ? { ...updated[idx], credentialUrl: val }
                          : { ...updated[idx], credentialId: val, credentialUrl: "" };
                        setProfile({ ...normalized, certifications: updated });
                      }}
                      className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeCertification(idx)}
                      className="p-2 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 8: Achievements & Optional Sections */}
        <div id="section-achievements" className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-emerald-600" /> Achievements, Awards & Optional Sections
            </h2>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={addAchievement}
                className="flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                <Plus className="w-3.5 h-3.5" /> Add Achievement
              </button>
              <button
                type="button"
                onClick={() => setShowOptionalSections((v) => !v)}
                className="flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                <Layers className="w-3.5 h-3.5" /> {showOptionalSections ? "Hide Optional Sections" : "Show Optional Sections"}
              </button>
            </div>
          </div>

          {(normalized.achievements || []).length === 0 ? (
            <p className="text-xs text-slate-400">No competition or academic achievements listed (optional).</p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {(normalized.achievements || []).map((ach, idx) => (
                <div key={idx} className="p-3 bg-slate-50/70 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-3 items-center">
                  <input
                    type="text"
                    value={ach.title}
                    placeholder="Achievement Title"
                    onChange={(e) => {
                      const updated = [...(normalized.achievements || [])];
                      updated[idx] = { ...updated[idx], title: e.target.value };
                      setProfile({ ...normalized, achievements: updated });
                    }}
                    className="p-2 rounded-lg border border-slate-200 bg-white font-semibold text-slate-800"
                  />
                  <select
                    value={ach.category || "accomplishment"}
                    onChange={(e) => {
                      const updated = [...(normalized.achievements || [])];
                      updated[idx] = { ...updated[idx], category: e.target.value as AchievementItem["category"] };
                      setProfile({ ...normalized, achievements: updated });
                    }}
                    className="p-2 rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="competition">Competition</option>
                    <option value="academic">Academic</option>
                    <option value="award">Award</option>
                    <option value="accomplishment">Accomplishment</option>
                  </select>
                  <input
                    type="text"
                    value={ach.description || ""}
                    placeholder="Context / Verified impact"
                    onChange={(e) => {
                      const updated = [...(normalized.achievements || [])];
                      updated[idx] = { ...updated[idx], description: e.target.value };
                      setProfile({ ...normalized, achievements: updated });
                    }}
                    className="p-2 rounded-lg border border-slate-200 bg-white"
                  />
                  <div className="flex justify-end">
                    <button type="button" onClick={() => removeAchievement(idx)} className="p-1.5 text-slate-400 hover:text-red-600">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {showOptionalSections && (
            <div id="section-optional" className="pt-4 border-t border-slate-100 space-y-4 text-xs">
              {(["leadership", "volunteering", "extracurriculars", "publications"] as const).map((secKey) => {
                const items = normalized.optionalSections?.[secKey] || [];
                return (
                  <div key={secKey} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800 capitalize">{secKey}</span>
                      <button
                        type="button"
                        onClick={() => addOptionalEntry(secKey)}
                        className="text-emerald-700 font-semibold hover:underline"
                      >
                        + Add {secKey}
                      </button>
                    </div>
                    {items.map((item, i) => (
                      <div key={i} className="p-3 bg-slate-50 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-2 items-center">
                        <input
                          type="text"
                          value={item.title}
                          placeholder="Title / Role"
                          onChange={(e) => {
                            const updated = [...items];
                            updated[i] = { ...updated[i], title: e.target.value };
                            setProfile({
                              ...normalized,
                              optionalSections: { ...normalized.optionalSections, [secKey]: updated },
                            });
                          }}
                          className="p-2 rounded-lg border border-slate-200 bg-white"
                        />
                        <input
                          type="text"
                          value={item.organizationOrVenue || ""}
                          placeholder="Organization / Venue"
                          onChange={(e) => {
                            const updated = [...items];
                            updated[i] = { ...updated[i], organizationOrVenue: e.target.value };
                            setProfile({
                              ...normalized,
                              optionalSections: { ...normalized.optionalSections, [secKey]: updated },
                            });
                          }}
                          className="p-2 rounded-lg border border-slate-200 bg-white"
                        />
                        <input
                          type="text"
                          value={item.description || ""}
                          placeholder="Description"
                          onChange={(e) => {
                            const updated = [...items];
                            updated[i] = { ...updated[i], description: e.target.value };
                            setProfile({
                              ...normalized,
                              optionalSections: { ...normalized.optionalSections, [secKey]: updated },
                            });
                          }}
                          className="p-2 rounded-lg border border-slate-200 bg-white"
                        />
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => removeOptionalEntry(secKey, i)}
                            className="p-1.5 text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </form>
    </AppShell>
  );
}
