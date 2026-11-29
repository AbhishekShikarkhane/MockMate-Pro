"use client";

import React from "react";
import { Mail, Phone, MapPin, Globe, ExternalLink } from "lucide-react";
import { ResumeDocument, ResumeSectionKey } from "@/types";

interface ResumeDocumentPreviewProps {
  doc: ResumeDocument;
  className?: string;
}

const SECTION_TITLES: Record<ResumeSectionKey, string> = {
  summary: "Professional Summary",
  skills: "Skills",
  experience: "Experience",
  projects: "Projects",
  education: "Education",
  certifications: "Certifications",
  achievements: "Achievements & Honors",
  optional: "Additional Information",
};

export function ResumeDocumentPreview({ doc, className = "" }: ResumeDocumentPreviewProps) {
  const isModern = doc.templateId === "modern-professional";
  const isTech = doc.templateId === "technical";
  const isFresher = doc.templateId === "graduate-fresher";
  const enabledSet = new Set(doc.enabledSections);

  const renderSectionHeading = (title: string) => {
    if (isModern) {
      return (
        <div className="flex items-center gap-2 mb-2.5 border-b border-emerald-200 pb-1">
          <span className="w-1.5 h-4 rounded-full bg-emerald-600 inline-block" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-900">{title}</h3>
        </div>
      );
    }
    if (isTech) {
      return (
        <div className="flex items-center justify-between mb-2 border-b border-slate-300 pb-1">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-800">{title}</h3>
        </div>
      );
    }
    if (isFresher) {
      return (
        <div className="mb-2 bg-slate-100 px-2.5 py-1 rounded border-l-2 border-slate-700">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">{title}</h3>
        </div>
      );
    }
    return (
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-800 pb-0.5 mb-2">
        {title}
      </h3>
    );
  };

  const renderSection = (key: ResumeSectionKey) => {
    if (!enabledSet.has(key)) return null;

    switch (key) {
      case "summary": {
        if (!doc.summary?.trim()) return null;
        return (
          <section key={key} className="mb-4">
            {renderSectionHeading(SECTION_TITLES.summary)}
            <p className="text-xs leading-relaxed text-slate-700 break-words">{doc.summary}</p>
          </section>
        );
      }

      case "skills": {
        if (doc.technicalSkills.length === 0 && doc.softSkills.length === 0) return null;
        return (
          <section key={key} className="mb-4">
            {renderSectionHeading(SECTION_TITLES.skills)}
            {doc.technicalSkills.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-1.5">
                {doc.technicalSkills.map((skill, idx) => (
                  <span
                    key={`${skill.skillName}_${idx}`}
                    className={
                      isTech
                        ? "px-2 py-0.5 text-[11px] font-mono bg-slate-100 text-slate-800 rounded border border-slate-200"
                        : isModern
                        ? "px-2 py-0.5 text-[11px] bg-emerald-50 text-emerald-800 rounded-md border border-emerald-200 font-medium"
                        : "px-1.5 py-0.5 text-[11px] text-slate-800 bg-slate-50 border border-slate-200 rounded"
                    }
                  >
                    {skill.skillName}
                    {skill.proficiencyLevel ? ` (${skill.proficiencyLevel})` : ""}
                  </span>
                ))}
              </div>
            )}
            {doc.softSkills.length > 0 && (
              <p className="text-[11px] text-slate-600 mt-1 break-words">
                <span className="font-semibold text-slate-700">Core Competencies: </span>
                {doc.softSkills.join(" · ")}
              </p>
            )}
          </section>
        );
      }

      case "experience": {
        if (doc.experience.length === 0) return null;
        return (
          <section key={key} className="mb-4">
            {renderSectionHeading(SECTION_TITLES.experience)}
            <div className="space-y-3">
              {doc.experience.map((exp, idx) => (
                <div key={`${exp.organization}_${idx}`} className="text-xs">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="font-bold text-slate-900 break-words">
                      {exp.jobTitle}
                      <span className="font-medium text-slate-600"> — {exp.organization}</span>
                    </div>
                    <span className="text-[11px] text-slate-500 shrink-0">
                      {[exp.startDate, exp.currentRoleStatus ? "Present" : exp.endDate].filter(Boolean).join(" – ")}
                    </span>
                  </div>
                  {exp.bullets.length > 0 && (
                    <ul className="list-disc pl-4 mt-1 space-y-0.5 text-slate-700">
                      {exp.bullets.map((bullet, bIdx) => (
                        <li key={bIdx} className="leading-relaxed break-words">
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  )}
                  {exp.technologiesUsed && exp.technologiesUsed.length > 0 && (
                    <p className="text-[10.5px] text-slate-500 mt-1 break-words">
                      Stack: {exp.technologiesUsed.join(", ")}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      }

      case "projects": {
        if (doc.projects.length === 0) return null;
        return (
          <section key={key} className="mb-4">
            {renderSectionHeading(SECTION_TITLES.projects)}
            <div className="space-y-2.5">
              {doc.projects.map((proj, idx) => (
                <div key={`${proj.projectTitle}_${idx}`} className="text-xs">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="font-bold text-slate-900 break-words">
                      {proj.projectTitle}
                      {proj.role && <span className="font-medium text-slate-600"> ({proj.role})</span>}
                    </div>
                    {proj.duration && <span className="text-[11px] text-slate-500">{proj.duration}</span>}
                  </div>
                  {proj.bullets.length > 0 && (
                    <ul className="list-disc pl-4 mt-1 space-y-0.5 text-slate-700">
                      {proj.bullets.map((bullet, bIdx) => (
                        <li key={bIdx} className="leading-relaxed break-words">
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  )}
                  {proj.technologies && proj.technologies.length > 0 && (
                    <p className="text-[10.5px] text-slate-500 mt-0.5 break-words">
                      Technologies: {proj.technologies.join(", ")}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      }

      case "education": {
        if (doc.education.length === 0) return null;
        return (
          <section key={key} className="mb-4">
            {renderSectionHeading(SECTION_TITLES.education)}
            <div className="space-y-2">
              {doc.education.map((edu, idx) => (
                <div key={`${edu.institutionName}_${idx}`} className="text-xs">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="font-bold text-slate-900 break-words">
                      {edu.degreeOrQualification}
                      {edu.branchOrSpecialization ? ` (${edu.branchOrSpecialization})` : ""}
                    </div>
                    <span className="text-[11px] text-slate-500">
                      {[edu.startYear, edu.graduationYear].filter(Boolean).join(" – ")}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-slate-600 mt-0.5">
                    <span>{edu.institutionName}</span>
                    {edu.gradeOrPercentage !== undefined && edu.gradeOrPercentage !== "" && (
                      <span className="font-semibold text-slate-700">Grade: {edu.gradeOrPercentage}</span>
                    )}
                  </div>
                  {edu.relevantCoursework && edu.relevantCoursework.length > 0 && (
                    <p className="text-[10.5px] text-slate-500 mt-0.5 break-words">
                      Coursework: {edu.relevantCoursework.join(", ")}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      }

      case "certifications": {
        if (doc.certifications.length === 0) return null;
        return (
          <section key={key} className="mb-4">
            {renderSectionHeading(SECTION_TITLES.certifications)}
            <ul className="space-y-1 text-xs text-slate-700">
              {doc.certifications.map((cert, idx) => (
                <li key={`${cert.certificationName}_${idx}`} className="flex flex-wrap justify-between gap-2">
                  <span className="font-medium text-slate-800 break-words">
                    {cert.certificationName} — <span className="text-slate-600 font-normal">{cert.issuingOrganization}</span>
                  </span>
                  {cert.issueDate && <span className="text-[11px] text-slate-500">{cert.issueDate}</span>}
                </li>
              ))}
            </ul>
          </section>
        );
      }

      case "achievements": {
        if (doc.achievements.length === 0) return null;
        return (
          <section key={key} className="mb-4">
            {renderSectionHeading(SECTION_TITLES.achievements)}
            <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700">
              {doc.achievements.map((ach, idx) => (
                <li key={`${ach.title}_${idx}`} className="break-words">
                  <span className="font-semibold text-slate-800">{ach.title}</span>
                  {ach.issuerOrContext ? ` (${ach.issuerOrContext})` : ""}
                  {ach.description ? ` — ${ach.description}` : ""}
                </li>
              ))}
            </ul>
          </section>
        );
      }

      case "optional": {
        const opt = doc.optionalSections;
        const lines: { label: string; items: string[] }[] = [];
        const fmtEntries = (arr?: { title: string; organizationOrVenue?: string; dateOrDuration?: string }[]) =>
          (arr || []).map((e) => [e.title, e.organizationOrVenue, e.dateOrDuration].filter(Boolean).join(" — "));
        if (opt.leadership?.length) lines.push({ label: "Leadership", items: fmtEntries(opt.leadership) });
        if (opt.volunteering?.length) lines.push({ label: "Volunteering", items: fmtEntries(opt.volunteering) });
        if (opt.extracurriculars?.length) lines.push({ label: "Extracurriculars", items: fmtEntries(opt.extracurriculars) });
        if (opt.publications?.length) lines.push({ label: "Publications", items: fmtEntries(opt.publications) });
        if (opt.relevantCoursework?.length) lines.push({ label: "Relevant Coursework", items: opt.relevantCoursework });
        if (lines.length === 0) return null;
        return (
          <section key={key} className="mb-2">
            {renderSectionHeading(SECTION_TITLES.optional)}
            <div className="space-y-1 text-xs text-slate-700">
              {lines.map((entry) => (
                <p key={entry.label} className="break-words">
                  <span className="font-semibold text-slate-800">{entry.label}: </span>
                  {entry.items.join(", ")}
                </p>
              ))}
            </div>
          </section>
        );
      }
    }
  };

  const links = [
    doc.header.linkedinUrl && { label: "LinkedIn", url: doc.header.linkedinUrl },
    doc.header.githubUrl && { label: "GitHub", url: doc.header.githubUrl },
    doc.header.portfolioUrl && { label: "Portfolio", url: doc.header.portfolioUrl },
    doc.header.websiteUrl && { label: "Website", url: doc.header.websiteUrl },
  ].filter(Boolean) as { label: string; url: string }[];

  return (
    <div
      data-testid="resume-document-preview"
      data-template={doc.templateId}
      className={`bg-white border border-slate-200 rounded-xl shadow-sm p-6 sm:p-8 text-slate-900 print:shadow-none print:border-0 ${className}`}
    >
      {/* Header */}
      <header
        className={`pb-4 mb-4 border-b ${
          isModern
            ? "border-emerald-200 bg-emerald-50/40 -mx-6 -mt-6 px-6 pt-6 rounded-t-xl"
            : isTech
            ? "border-slate-800 bg-slate-900 text-white -mx-6 -mt-6 px-6 pt-6 rounded-t-xl"
            : "border-slate-300"
        }`}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className={`text-xl font-bold tracking-tight break-words ${isTech ? "text-white font-mono" : "text-slate-900"}`}>
            {doc.header.fullName || "Candidate Name"}
          </h2>
          {doc.targetRole && (
            <span className={`text-xs font-medium ${isTech ? "text-emerald-300" : isModern ? "text-emerald-700" : "text-slate-600"}`}>
              {doc.targetRole}
              {doc.targetCompany ? ` @ ${doc.targetCompany}` : ""}
            </span>
          )}
        </div>

        <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] mt-2 ${isTech ? "text-slate-300" : "text-slate-600"}`}>
          {doc.header.email && (
            <span className="inline-flex items-center gap-1 break-all">
              <Mail className="w-3 h-3 shrink-0" />
              {doc.header.email}
            </span>
          )}
          {doc.header.phoneNumber && (
            <span className="inline-flex items-center gap-1">
              <Phone className="w-3 h-3 shrink-0" />
              {doc.header.phoneNumber}
            </span>
          )}
          {doc.header.location && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3 h-3 shrink-0" />
              {doc.header.location}
            </span>
          )}
          {links.map((item) => (
            <span key={item.label} className="inline-flex items-center gap-1 break-all">
              <Globe className="w-3 h-3 shrink-0" />
              {item.url.replace(/^https?:\/\//i, "")}
              <ExternalLink className="w-2.5 h-2.5 shrink-0 opacity-60" />
            </span>
          ))}
        </div>
      </header>

      {/* Sections rendered in dynamic user order */}
      <div>{doc.sectionOrder.map((sec) => renderSection(sec))}</div>
    </div>
  );
}
