"use client";

import React, { useState, useEffect } from "react";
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
  ExternalLink,
  Image as ImageIcon,
  Building2,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { profileService } from "@/lib/services/profileService";
import { authService } from "@/lib/services/authService";
import { UserProfile, TechnicalSkill, ProjectItem, ExperienceItem, EducationItem } from "@/types";

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [savedMessage, setSavedMessage] = useState(false);

  useEffect(() => {
    setProfile(profileService.getProfile());
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    profileService.saveProfile(profile);
    setSavedMessage(true);
    setTimeout(() => setSavedMessage(false), 3000);
  };

  const handleReset = () => {
    const res = profileService.resetToDefault();
    setProfile(res);
  };

  // Skill management
  const addSkill = () => {
    if (!profile) return;
    const newSkill: TechnicalSkill = {
      skillName: "New Technical Skill",
      category: "Languages",
      proficiencyLevel: "intermediate",
    };
    setProfile({
      ...profile,
      technicalSkills: [...profile.technicalSkills, newSkill],
    });
  };

  const removeSkill = (index: number) => {
    if (!profile) return;
    const updated = [...profile.technicalSkills];
    updated.splice(index, 1);
    setProfile({ ...profile, technicalSkills: updated });
  };

  // Project management
  const addProject = () => {
    if (!profile) return;
    const newProject: ProjectItem = {
      projectTitle: "New Project",
      description: "Brief summary of problem solved, architecture, and tradeoffs.",
      technologies: ["React", "TypeScript", "Node.js"],
      repositoryUrl: "https://github.com/candidate/project",
      projectUrl: "",
    };
    setProfile({
      ...profile,
      projects: [...profile.projects, newProject],
    });
  };

  const removeProject = (index: number) => {
    if (!profile) return;
    const updated = [...profile.projects];
    updated.splice(index, 1);
    setProfile({ ...profile, projects: updated });
  };

  // Experience management
  const addExperience = () => {
    if (!profile) return;
    const newExp: ExperienceItem = {
      organization: "Tech Organization",
      jobTitle: "Software Engineering Intern",
      employmentType: "internship",
      startDate: "2025-05-01",
      endDate: "2025-07-31",
      currentRoleStatus: false,
      description: "Engineered scalable features and improved pipeline latency.",
      technologiesUsed: ["TypeScript", "Next.js", "SQL"],
    };
    setProfile({
      ...profile,
      experience: [...profile.experience, newExp],
    });
  };

  const removeExperience = (index: number) => {
    if (!profile) return;
    const updated = [...profile.experience];
    updated.splice(index, 1);
    setProfile({ ...profile, experience: updated });
  };

  // Education management
  const addEducation = () => {
    if (!profile) return;
    const newEdu: EducationItem = {
      institutionName: "University / College",
      degreeOrQualification: "Degree & Specialization",
      branchOrSpecialization: "Computer Science",
      startYear: 2022,
      graduationYear: 2026,
      currentStudyStatus: true,
      gradeOrPercentage: "8.5 CGPA",
    };
    setProfile({
      ...profile,
      education: [...profile.education, newEdu],
    });
  };

  const removeEducation = (index: number) => {
    if (!profile || profile.education.length <= 1) return;
    const updated = [...profile.education];
    updated.splice(index, 1);
    setProfile({ ...profile, education: updated });
  };

  if (!profile) return null;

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
              Candidate Profile
            </div>
            <h1 className="text-xl md:text-2xl font-bold text-slate-900 mt-1">
              Student Profile & Credentials
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Keep your credentials, projects, and target roles current. MockMate AI personalizes question depth and rubric scoring to this profile.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-medium transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Reset Default
            </button>

            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs shadow-emerald-600/30 transition-all active:scale-98"
            >
              <Save className="w-4 h-4" /> Save Profile
            </button>
          </div>
        </div>

        {savedMessage && (
          <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs font-medium flex items-center gap-2 animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Profile updated and persisted successfully! Dashboard and header reflect your changes.
          </div>
        )}

        {/* Section 1: Personal Details & Avatar */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-2 border-b border-slate-100">
            <User className="w-4 h-4 text-emerald-600" /> Personal Information & Avatar
          </h2>

          <div className="flex flex-wrap items-center gap-4 pb-2">
            <div className="w-16 h-16 rounded-full overflow-hidden bg-slate-100 border-2 border-emerald-500 shrink-0">
              {profile.avatarUrl ? (
                <img src={profile.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-bold text-slate-400">
                  {profile.fullName.charAt(0)}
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
                    onClick={() => setProfile({ ...profile, avatarUrl: url })}
                    className={`w-9 h-9 rounded-full overflow-hidden border-2 transition-transform ${
                      profile.avatarUrl === url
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Full Name</label>
              <input
                type="text"
                value={profile.fullName}
                onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                required
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="block text-slate-600 font-semibold mb-1">Email Address</label>
              <input
                type="email"
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                required
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="block text-slate-600 font-semibold mb-1">Phone Number</label>
              <input
                type="text"
                value={profile.phoneNumber || ""}
                onChange={(e) => setProfile({ ...profile, phoneNumber: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div className="text-xs">
            <label className="block text-slate-600 font-semibold mb-1">Professional Bio</label>
            <textarea
              value={profile.bio || ""}
              onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
              placeholder="Share a concise professional summary highlighting your technical strengths and career ambitions..."
              rows={2}
              className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
        </div>

        {/* Section 2: Academic Background */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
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
            {profile.education.map((edu, idx) => (
              <div key={idx} className="p-4 bg-slate-50/60 rounded-xl border border-slate-200 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">Institution #{idx + 1}</span>
                  {profile.education.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeEducation(idx)}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-slate-500 font-semibold mb-1">Institution Name</label>
                    <input
                      type="text"
                      value={edu.institutionName}
                      onChange={(e) => {
                        const updated = [...profile.education];
                        updated[idx].institutionName = e.target.value;
                        setProfile({ ...profile, education: updated });
                      }}
                      className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 font-semibold mb-1">Degree / Program</label>
                    <input
                      type="text"
                      value={edu.degreeOrQualification}
                      onChange={(e) => {
                        const updated = [...profile.education];
                        updated[idx].degreeOrQualification = e.target.value;
                        setProfile({ ...profile, education: updated });
                      }}
                      className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 font-semibold mb-1">Grade / CGPA</label>
                    <input
                      type="text"
                      value={edu.gradeOrPercentage || ""}
                      onChange={(e) => {
                        const updated = [...profile.education];
                        updated[idx].gradeOrPercentage = e.target.value;
                        setProfile({ ...profile, education: updated });
                      }}
                      className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 3: Technical Skills */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Code2 className="w-4 h-4 text-emerald-600" /> Technical Skills & Proficiency
            </h2>
            <button
              type="button"
              onClick={addSkill}
              className="flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              <Plus className="w-3.5 h-3.5" /> Add Skill
            </button>
          </div>

          {profile.technicalSkills.length === 0 ? (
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
              {profile.technicalSkills.map((sk, idx) => (
                <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={sk.skillName}
                      onChange={(e) => {
                        const updated = [...profile.technicalSkills];
                        updated[idx].skillName = e.target.value;
                        setProfile({ ...profile, technicalSkills: updated });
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
                        const updated = [...profile.technicalSkills];
                        updated[idx].category = e.target.value as any;
                        setProfile({ ...profile, technicalSkills: updated });
                      }}
                      className="p-1 rounded-md border border-slate-200 bg-white text-[11px] font-medium"
                    >
                      <option value="Languages">Languages</option>
                      <option value="Frameworks">Frameworks</option>
                      <option value="Databases">Databases</option>
                      <option value="Cloud & DevOps">Cloud & DevOps</option>
                      <option value="Core CS">Core CS</option>
                      <option value="Tools">Tools</option>
                    </select>

                    <select
                      value={sk.proficiencyLevel || "intermediate"}
                      onChange={(e) => {
                        const updated = [...profile.technicalSkills];
                        updated[idx].proficiencyLevel = e.target.value as any;
                        setProfile({ ...profile, technicalSkills: updated });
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
        </div>

        {/* Section 4: Projects */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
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

          {profile.projects.length === 0 ? (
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
              {profile.projects.map((proj, idx) => (
              <div key={idx} className="p-4 bg-slate-50/60 rounded-xl border border-slate-200 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <input
                    type="text"
                    value={proj.projectTitle}
                    onChange={(e) => {
                      const updated = [...profile.projects];
                      updated[idx].projectTitle = e.target.value;
                      setProfile({ ...profile, projects: updated });
                    }}
                    placeholder="Project Title"
                    className="font-bold text-sm text-slate-900 bg-white p-1.5 rounded-lg border border-slate-200 max-w-sm w-full"
                  />
                  <button
                    type="button"
                    onClick={() => removeProject(idx)}
                    className="text-slate-400 hover:text-red-600 p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Project Description</label>
                  <textarea
                    value={proj.description}
                    onChange={(e) => {
                      const updated = [...profile.projects];
                      updated[idx].description = e.target.value;
                      setProfile({ ...profile, projects: updated });
                    }}
                    rows={2}
                    className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-500 font-semibold mb-1">GitHub / Repository Link</label>
                    <input
                      type="text"
                      value={proj.repositoryUrl || ""}
                      onChange={(e) => {
                        const updated = [...profile.projects];
                        updated[idx].repositoryUrl = e.target.value;
                        setProfile({ ...profile, projects: updated });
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
                        const updated = [...profile.projects];
                        updated[idx].projectUrl = e.target.value;
                        setProfile({ ...profile, projects: updated });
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

        {/* Section 5: Internship & Experience */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-emerald-600" /> Work Experience & Internships
            </h2>
            <button
              type="button"
              onClick={addExperience}
              className="flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              <Plus className="w-3.5 h-3.5" /> Add Experience
            </button>
          </div>

          {profile.experience.length === 0 ? (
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
              {profile.experience.map((exp, idx) => (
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-500 font-semibold mb-1">Company / Organization</label>
                    <input
                      type="text"
                      value={exp.organization}
                      onChange={(e) => {
                        const updated = [...profile.experience];
                        updated[idx].organization = e.target.value;
                        setProfile({ ...profile, experience: updated });
                      }}
                      className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 font-semibold mb-1">Role Title</label>
                    <input
                      type="text"
                      value={exp.jobTitle}
                      onChange={(e) => {
                        const updated = [...profile.experience];
                        updated[idx].jobTitle = e.target.value;
                        setProfile({ ...profile, experience: updated });
                      }}
                      className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Key Contributions & Impact</label>
                  <textarea
                    value={exp.description || ""}
                    onChange={(e) => {
                      const updated = [...profile.experience];
                      updated[idx].description = e.target.value;
                      setProfile({ ...profile, experience: updated });
                    }}
                    rows={2}
                    className="w-full p-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
                  />
                </div>
              </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 6: Career Goals */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-2 border-b border-slate-100">
            <Target className="w-4 h-4 text-emerald-600" /> Career Goals & Preferences
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-slate-600 font-semibold mb-1">Target Job Role</label>
              <input
                type="text"
                value={profile.careerGoals.targetJobRole || ""} placeholder="e.g. Software Development Engineer I (SDE-1)"
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    careerGoals: { ...profile.careerGoals, targetJobRole: e.target.value },
                  })
                }
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800"
              />
            </div>

            <div>
              <label className="block text-slate-600 font-semibold mb-1">Preferred Location</label>
              <input
                type="text"
                value={profile.careerGoals.preferredWorkLocation || ""} placeholder="e.g. Bengaluru / Hyderabad / Remote"
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    careerGoals: { ...profile.careerGoals, preferredWorkLocation: e.target.value },
                  })
                }
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800"
              />
            </div>
          </div>
        </div>
      </form>
    </AppShell>
  );
}
