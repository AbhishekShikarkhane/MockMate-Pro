"use client";

import React, { useState } from "react";
import {
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  Save,
  LayoutTemplate,
} from "lucide-react";
import { RESUME_TEMPLATES } from "@/lib/resume/generator";
import { ResumeDocument, ResumeSectionKey, ResumeTemplateId } from "@/types";

interface ResumeEditorPanelProps {
  doc: ResumeDocument;
  onChange: (next: ResumeDocument) => void;
  onSave?: () => void;
  saveLabel?: string;
}

const SECTION_LABELS: Record<ResumeSectionKey, string> = {
  summary: "Professional Summary",
  skills: "Technical & Soft Skills",
  experience: "Work Experience",
  projects: "Projects",
  education: "Education",
  certifications: "Certifications",
  achievements: "Achievements",
  optional: "Additional Info",
};

export function ResumeEditorPanel({
  doc,
  onChange,
  onSave,
  saveLabel = "Save Resume Changes",
}: ResumeEditorPanelProps) {
  const [newSkill, setNewSkill] = useState("");
  const [newSoftSkill, setNewSoftSkill] = useState("");

  const handleTemplateChange = (templateId: ResumeTemplateId) => {
    const meta = RESUME_TEMPLATES.find((t) => t.id === templateId);
    onChange({
      ...doc,
      templateId,
      sectionOrder: meta ? [...meta.defaultOrder] : doc.sectionOrder,
    });
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= doc.sectionOrder.length) return;
    const nextOrder = [...doc.sectionOrder];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(target, 0, moved);
    onChange({ ...doc, sectionOrder: nextOrder });
  };

  const toggleSection = (key: ResumeSectionKey) => {
    const exists = doc.enabledSections.includes(key);
    onChange({
      ...doc,
      enabledSections: exists
        ? doc.enabledSections.filter((s) => s !== key)
        : [...doc.enabledSections, key],
    });
  };

  const updateHeader = (field: keyof ResumeDocument["header"], value: string) => {
    onChange({
      ...doc,
      header: { ...doc.header, [field]: value },
    });
  };

  const addTechnicalSkill = () => {
    const clean = newSkill.trim();
    if (!clean) return;
    if (doc.technicalSkills.some((s) => s.skillName.toLowerCase() === clean.toLowerCase())) {
      setNewSkill("");
      return;
    }
    onChange({
      ...doc,
      technicalSkills: [
        ...doc.technicalSkills,
        { skillName: clean, category: "Languages", proficiencyLevel: "intermediate" },
      ],
    });
    setNewSkill("");
  };

  const removeTechnicalSkill = (idx: number) => {
    onChange({
      ...doc,
      technicalSkills: doc.technicalSkills.filter((_, i) => i !== idx),
    });
  };

  const addSoftSkill = () => {
    const clean = newSoftSkill.trim();
    if (!clean) return;
    onChange({
      ...doc,
      softSkills: Array.from(new Set([...doc.softSkills, clean])),
    });
    setNewSoftSkill("");
  };

  return (
    <div className="space-y-5">
      {/* Template & Save Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <LayoutTemplate className="w-4 h-4 text-emerald-600" />
            Template Style
          </div>
          {onSave && (
            <button
              type="button"
              onClick={onSave}
              data-testid="save-resume-editor-btn"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              {saveLabel}
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {RESUME_TEMPLATES.map((tpl) => {
            const active = doc.templateId === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => handleTemplateChange(tpl.id)}
                className={`text-left px-3 py-2 rounded-lg border text-xs transition-all ${
                  active
                    ? "border-emerald-600 bg-emerald-50 text-emerald-900 font-semibold"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                }`}
              >
                <div>{tpl.name}</div>
                <div className="text-[10.5px] font-normal text-slate-500 truncate">{tpl.intendedUse}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Section Order & Visibility */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Section Order & Visibility</h4>
        <div className="space-y-1.5">
          {doc.sectionOrder.map((sec, idx) => {
            const enabled = doc.enabledSections.includes(sec);
            return (
              <div
                key={sec}
                className="flex items-center justify-between px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50/70 text-xs"
              >
                <span className={enabled ? "font-medium text-slate-800" : "text-slate-400 line-through"}>
                  {SECTION_LABELS[sec]}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Move ${SECTION_LABELS[sec]} up`}
                    disabled={idx === 0}
                    onClick={() => moveSection(idx, -1)}
                    className="p-1 rounded hover:bg-slate-200 disabled:opacity-30"
                  >
                    <ArrowUp className="w-3.5 h-3.5 text-slate-600" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${SECTION_LABELS[sec]} down`}
                    disabled={idx === doc.sectionOrder.length - 1}
                    onClick={() => moveSection(idx, 1)}
                    className="p-1 rounded hover:bg-slate-200 disabled:opacity-30"
                  >
                    <ArrowDown className="w-3.5 h-3.5 text-slate-600" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Toggle ${SECTION_LABELS[sec]}`}
                    onClick={() => toggleSection(sec)}
                    className={`p-1 rounded ${enabled ? "text-emerald-700 hover:bg-emerald-100" : "text-slate-400 hover:bg-slate-200"}`}
                  >
                    {enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Contact Header & Target */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Header & Target Role</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <input
            type="text"
            placeholder="Full Name"
            value={doc.header.fullName}
            onChange={(e) => updateHeader("fullName", e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <input
            type="email"
            placeholder="Email Address"
            value={doc.header.email}
            onChange={(e) => updateHeader("email", e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <input
            type="text"
            placeholder="Phone Number"
            value={doc.header.phoneNumber || ""}
            onChange={(e) => updateHeader("phoneNumber", e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <input
            type="text"
            placeholder="Location (City, Country)"
            value={doc.header.location || ""}
            onChange={(e) => updateHeader("location", e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <input
            type="text"
            placeholder="Target Role"
            value={doc.targetRole}
            onChange={(e) => onChange({ ...doc, targetRole: e.target.value })}
            className="px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <input
            type="text"
            placeholder="Target Company (optional)"
            value={doc.targetCompany || ""}
            onChange={(e) => onChange({ ...doc, targetCompany: e.target.value })}
            className="px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <input
            type="text"
            placeholder="LinkedIn URL"
            value={doc.header.linkedinUrl || ""}
            onChange={(e) => updateHeader("linkedinUrl", e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <input
            type="text"
            placeholder="GitHub URL"
            value={doc.header.githubUrl || ""}
            onChange={(e) => updateHeader("githubUrl", e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {/* Summary */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Professional Summary</h4>
          <span className="text-[11px] text-slate-400">
            {doc.summary.trim() ? doc.summary.trim().split(/\s+/).length : 0} words
          </span>
        </div>
        <textarea
          rows={3}
          value={doc.summary}
          onChange={(e) => onChange({ ...doc, summary: e.target.value })}
          data-testid="resume-summary-editor"
          placeholder="Write a concise, factual summary highlighting your education, core technologies, and project scope..."
          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>

      {/* Skills */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Skills</h4>
        <div className="flex flex-wrap gap-1.5">
          {doc.technicalSkills.map((skill, idx) => (
            <span
              key={`${skill.skillName}_${idx}`}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs"
            >
              {skill.skillName}
              <button
                type="button"
                onClick={() => removeTechnicalSkill(idx)}
                className="text-emerald-600 hover:text-rose-600 ml-0.5"
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
            placeholder="Add technical skill..."
            className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            type="button"
            onClick={addTechnicalSkill}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-800 text-white hover:bg-slate-900"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>

        {doc.softSkills.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {doc.softSkills.map((s, idx) => (
              <span key={s} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px]">
                {s}
                <button
                  type="button"
                  onClick={() => onChange({ ...doc, softSkills: doc.softSkills.filter((_, i) => i !== idx) })}
                  className="text-slate-400 hover:text-rose-600"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <input
            type="text"
            value={newSoftSkill}
            onChange={(e) => setNewSoftSkill(e.target.value)}
            placeholder="Add soft skill (e.g., Technical Writing)..."
            className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            type="button"
            onClick={addSoftSkill}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
          >
            + Soft Skill
          </button>
        </div>
      </div>

      {/* Experience Bullets */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Experience Entries</h4>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...doc,
                experience: [
                  ...doc.experience,
                  { jobTitle: "Software Engineer Intern", organization: "Company", bullets: [""], technologiesUsed: [] },
                ],
              })
            }
            className="text-xs font-medium text-emerald-700 hover:underline inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Experience
          </button>
        </div>
        {doc.experience.map((exp, idx) => (
          <div key={idx} className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="grid grid-cols-2 gap-2 flex-1">
                <input
                  type="text"
                  value={exp.jobTitle}
                  placeholder="Role Title"
                  onChange={(e) => {
                    const next = [...doc.experience];
                    next[idx] = { ...exp, jobTitle: e.target.value };
                    onChange({ ...doc, experience: next });
                  }}
                  className="px-2.5 py-1.5 rounded border border-slate-200 bg-white"
                />
                <input
                  type="text"
                  value={exp.organization}
                  placeholder="Organization"
                  onChange={(e) => {
                    const next = [...doc.experience];
                    next[idx] = { ...exp, organization: e.target.value };
                    onChange({ ...doc, experience: next });
                  }}
                  className="px-2.5 py-1.5 rounded border border-slate-200 bg-white"
                />
              </div>
              <button
                type="button"
                onClick={() => onChange({ ...doc, experience: doc.experience.filter((_, i) => i !== idx) })}
                className="p-1.5 text-slate-400 hover:text-rose-600"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <textarea
              rows={3}
              value={exp.bullets.join("\n")}
              placeholder="One impact bullet per line..."
              onChange={(e) => {
                const next = [...doc.experience];
                next[idx] = {
                  ...exp,
                  bullets: e.target.value.split("\n"),
                };
                onChange({ ...doc, experience: next });
              }}
              className="w-full px-2.5 py-1.5 rounded border border-slate-200 bg-white text-xs"
            />
          </div>
        ))}
      </div>

      {/* Project Bullets */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Project Entries</h4>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...doc,
                projects: [
                  ...doc.projects,
                  { projectTitle: "New Project", bullets: [""], technologies: [] },
                ],
              })
            }
            className="text-xs font-medium text-emerald-700 hover:underline inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Project
          </button>
        </div>
        {doc.projects.map((proj, idx) => (
          <div key={idx} className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={proj.projectTitle}
                placeholder="Project Title"
                onChange={(e) => {
                  const next = [...doc.projects];
                  next[idx] = { ...proj, projectTitle: e.target.value };
                  onChange({ ...doc, projects: next });
                }}
                className="flex-1 px-2.5 py-1.5 rounded border border-slate-200 bg-white"
              />
              <button
                type="button"
                onClick={() => onChange({ ...doc, projects: doc.projects.filter((_, i) => i !== idx) })}
                className="p-1.5 text-slate-400 hover:text-rose-600"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <textarea
              rows={2}
              value={proj.bullets.join("\n")}
              placeholder="Project bullets (one per line)..."
              onChange={(e) => {
                const next = [...doc.projects];
                next[idx] = { ...proj, bullets: e.target.value.split("\n") };
                onChange({ ...doc, projects: next });
              }}
              className="w-full px-2.5 py-1.5 rounded border border-slate-200 bg-white text-xs"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
