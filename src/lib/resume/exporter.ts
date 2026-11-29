import { ResumeDocument, ResumeSectionKey } from "@/types";

function sanitizeAscii(input: string): string {
  return (input || "")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, "-")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapePdfLiteral(str: string): string {
  return sanitizeAscii(str)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapText(text: string, maxChars: number): string[] {
  const clean = sanitizeAscii(text);
  if (!clean) return [];
  const words = clean.split(" ");
  const lines: string[] = [];
  let curr = "";
  for (const w of words) {
    if (!curr) {
      curr = w;
    } else if (curr.length + 1 + w.length <= maxChars) {
      curr += ` ${w}`;
    } else {
      lines.push(curr);
      curr = w;
    }
  }
  if (curr) lines.push(curr);
  return lines;
}

interface RenderLine {
  text: string;
  font: "F1" | "F2"; // F1 = Helvetica, F2 = Helvetica-Bold
  size: number;
  spaceBefore?: number;
  lineHeight?: number;
  indent?: number;
  ruleBelow?: boolean;
}

function buildOrderedLines(doc: ResumeDocument): RenderLine[] {
  const lines: RenderLine[] = [];

  // Header
  lines.push({
    text: doc.header.fullName || "Candidate Resume",
    font: "F2",
    size: 16,
    lineHeight: 20,
  });

  const contacts = [
    doc.header.email,
    doc.header.phoneNumber,
    doc.header.location,
  ].filter(Boolean);
  if (contacts.length > 0) {
    lines.push({
      text: contacts.join("  |  "),
      font: "F1",
      size: 9.5,
      lineHeight: 13,
    });
  }

  const links = [
    doc.header.linkedinUrl,
    doc.header.githubUrl,
    doc.header.portfolioUrl || doc.header.websiteUrl,
  ].filter(Boolean);
  if (links.length > 0) {
    wrapText(links.join("  |  "), 92).forEach((l) =>
      lines.push({ text: l, font: "F1", size: 9, lineHeight: 12 })
    );
  }

  const enabled = new Set<ResumeSectionKey>(doc.enabledSections);

  const pushHeading = (title: string) => {
    lines.push({
      text: title.toUpperCase(),
      font: "F2",
      size: 10.5,
      spaceBefore: 10,
      lineHeight: 14,
      ruleBelow: true,
    });
  };

  for (const section of doc.sectionOrder) {
    if (!enabled.has(section)) continue;

    if (section === "summary" && doc.summary.trim()) {
      pushHeading("Professional Summary");
      wrapText(doc.summary, 94).forEach((l) =>
        lines.push({ text: l, font: "F1", size: 9.5, lineHeight: 13 })
      );
    }

    if (section === "skills" && (doc.technicalSkills.length > 0 || doc.softSkills.length > 0)) {
      pushHeading("Skills");
      const byCat = new Map<string, string[]>();
      doc.technicalSkills.forEach((s) => {
        const cat = s.category || "Technical";
        if (!byCat.has(cat)) byCat.set(cat, []);
        byCat.get(cat)!.push(s.skillName);
      });
      for (const [cat, list] of byCat.entries()) {
        wrapText(`${cat}: ${list.join(", ")}`, 94).forEach((l) =>
          lines.push({ text: l, font: "F1", size: 9.5, lineHeight: 13 })
        );
      }
      if (doc.softSkills.length > 0) {
        wrapText(`Soft Skills: ${doc.softSkills.join(", ")}`, 94).forEach((l) =>
          lines.push({ text: l, font: "F1", size: 9.5, lineHeight: 13 })
        );
      }
    }

    if (section === "experience" && doc.experience.length > 0) {
      pushHeading("Experience");
      doc.experience.forEach((exp) => {
        const dateSpan = [exp.startDate, exp.currentRoleStatus ? "Present" : exp.endDate]
          .filter(Boolean)
          .join(" - ");
        const titleLine = `${exp.jobTitle} - ${exp.organization}${dateSpan ? ` (${dateSpan})` : ""}`;
        wrapText(titleLine, 86).forEach((l) =>
          lines.push({ text: l, font: "F2", size: 10, spaceBefore: 4, lineHeight: 13 })
        );
        exp.bullets.forEach((b) => {
          wrapText(`- ${b}`, 88).forEach((wl, idx) =>
            lines.push({ text: wl, font: "F1", size: 9.5, lineHeight: 13, indent: idx === 0 ? 8 : 14 })
          );
        });
        if ((exp.technologiesUsed || []).length > 0) {
          wrapText(`Technologies: ${exp.technologiesUsed!.join(", ")}`, 90).forEach((l) =>
            lines.push({ text: l, font: "F1", size: 9, lineHeight: 12, indent: 8 })
          );
        }
      });
    }

    if (section === "projects" && doc.projects.length > 0) {
      pushHeading("Projects");
      doc.projects.forEach((proj) => {
        const titleLine = `${proj.projectTitle}${proj.role ? ` (${proj.role})` : ""}${proj.duration ? ` | ${proj.duration}` : ""}`;
        wrapText(titleLine, 86).forEach((l) =>
          lines.push({ text: l, font: "F2", size: 10, spaceBefore: 4, lineHeight: 13 })
        );
        proj.bullets.forEach((b) => {
          wrapText(`- ${b}`, 88).forEach((wl, idx) =>
            lines.push({ text: wl, font: "F1", size: 9.5, lineHeight: 13, indent: idx === 0 ? 8 : 14 })
          );
        });
        if ((proj.technologies || []).length > 0) {
          wrapText(`Stack: ${proj.technologies!.join(", ")}`, 90).forEach((l) =>
            lines.push({ text: l, font: "F1", size: 9, lineHeight: 12, indent: 8 })
          );
        }
        const urls = [proj.repositoryUrl, proj.projectUrl].filter(Boolean);
        if (urls.length > 0) {
          wrapText(`Links: ${urls.join(" | ")}`, 90).forEach((l) =>
            lines.push({ text: l, font: "F1", size: 8.8, lineHeight: 12, indent: 8 })
          );
        }
      });
    }

    if (section === "education" && doc.education.length > 0) {
      pushHeading("Education");
      doc.education.forEach((edu) => {
        const yr = [edu.startYear, edu.currentStudyStatus ? "Present" : edu.graduationYear].filter(Boolean).join(" - ");
        const headerLine = `${edu.degreeOrQualification}${edu.branchOrSpecialization ? ` (${edu.branchOrSpecialization})` : ""} - ${edu.institutionName}`;
        wrapText(headerLine, 88).forEach((l) =>
          lines.push({ text: l, font: "F2", size: 9.8, spaceBefore: 3, lineHeight: 13 })
        );
        const subLine = [yr ? `Duration: ${yr}` : "", edu.gradeOrPercentage ? `Grade: ${edu.gradeOrPercentage}` : ""]
          .filter(Boolean)
          .join("  |  ");
        if (subLine) {
          lines.push({ text: subLine, font: "F1", size: 9.2, lineHeight: 12.5, indent: 8 });
        }
        if ((edu.relevantCoursework || []).length > 0) {
          wrapText(`Coursework: ${edu.relevantCoursework!.join(", ")}`, 90).forEach((l) =>
            lines.push({ text: l, font: "F1", size: 9, lineHeight: 12, indent: 8 })
          );
        }
      });
    }

    if (section === "certifications" && doc.certifications.length > 0) {
      pushHeading("Certifications");
      doc.certifications.forEach((c) => {
        const line = `- ${c.certificationName} - ${c.issuingOrganization}${c.issueDate ? ` (${c.issueDate})` : ""}${c.credentialId ? ` [ID: ${c.credentialId}]` : ""}`;
        wrapText(line, 90).forEach((l) =>
          lines.push({ text: l, font: "F1", size: 9.5, lineHeight: 13, indent: 8 })
        );
      });
    }

    if (section === "achievements" && doc.achievements.length > 0) {
      pushHeading("Achievements & Awards");
      doc.achievements.forEach((a) => {
        const line = `- ${a.title}${a.description ? `: ${a.description}` : ""}`;
        wrapText(line, 90).forEach((l) =>
          lines.push({ text: l, font: "F1", size: 9.5, lineHeight: 13, indent: 8 })
        );
      });
    }

    if (section === "optional") {
      const groups: { label: string; items: { title: string; organizationOrVenue?: string; description?: string }[] }[] = [
        { label: "Leadership", items: doc.optionalSections.leadership || [] },
        { label: "Volunteering", items: doc.optionalSections.volunteering || [] },
        { label: "Extracurriculars", items: doc.optionalSections.extracurriculars || [] },
        { label: "Publications", items: doc.optionalSections.publications || [] },
      ];
      groups.forEach((g) => {
        if (g.items.length === 0) return;
        pushHeading(g.label);
        g.items.forEach((it) => {
          const line = `- ${it.title}${it.organizationOrVenue ? ` (${it.organizationOrVenue})` : ""}${it.description ? `: ${it.description}` : ""}`;
          wrapText(line, 90).forEach((l) =>
            lines.push({ text: l, font: "F1", size: 9.5, lineHeight: 13, indent: 8 })
          );
        });
      });
    }
  }

  return lines;
}

/**
 * Generates a real, multi-page %PDF-1.4 vector text PDF document (searchable, selectable, non-image).
 * Automatically paginates long content across multiple pages without truncation or overflow.
 */
export function exportResumeToPdfBytes(doc: ResumeDocument): Uint8Array {
  const lines = buildOrderedLines(doc);
  const pageWidth = 612;
  const pageHeight = 792;
  const marginX = 48;
  const startY = 748;
  const bottomMargin = 48;

  const pageStreams: string[] = [];
  let ops: string[] = [];
  let y = startY;

  const flushPage = () => {
    if (ops.length > 0) {
      pageStreams.push(ops.join("\n"));
      ops = [];
    }
    y = startY;
  };

  for (const line of lines) {
    const stepBefore = line.spaceBefore || 0;
    const stepLine = line.lineHeight || 13;
    if (y - stepBefore - stepLine < bottomMargin) {
      flushPage();
    }
    y -= stepBefore;
    const x = marginX + (line.indent || 0);
    ops.push(`BT /${line.font} ${line.size} Tf 1 0 0 1 ${x} ${y.toFixed(1)} Tm (${escapePdfLiteral(line.text)}) Tj ET`);
    if (line.ruleBelow) {
      const ruleY = (y - 3).toFixed(1);
      ops.push(`0.6 w 0.8 0.85 0.82 RG ${marginX} ${ruleY} m ${pageWidth - marginX} ${ruleY} l S 0 0 0 RG`);
      y -= 5;
    }
    y -= stepLine;
  }
  flushPage();
  if (pageStreams.length === 0) {
    pageStreams.push(`BT /F2 14 Tf 1 0 0 1 48 740 Tm (${escapePdfLiteral(doc.header.fullName || "Resume")}) Tj ET`);
  }

  // Build PDF objects: 1=Catalog, 2=Pages, 3=Font F1, 4=Font F2, 5..=Page+Content pairs
  const objects: string[] = [];
  const pageObjectIds: number[] = [];
  let nextObjId = 5;

  const pagePairs: { pageId: number; contentId: number; stream: string }[] = pageStreams.map((stream) => {
    const pageId = nextObjId++;
    const contentId = nextObjId++;
    pageObjectIds.push(pageId);
    return { pageId, contentId, stream };
  });

  objects[1] = "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n";
  objects[2] = `2 0 obj\n<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageObjectIds.length} >>\nendobj\n`;
  objects[3] = "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n";
  objects[4] = "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n";

  for (const p of pagePairs) {
    objects[p.pageId] =
      `${p.pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${p.contentId} 0 R >>\nendobj\n`;
    objects[p.contentId] =
      `${p.contentId} 0 obj\n<< /Length ${p.stream.length} >>\nstream\n${p.stream}\nendstream\nendobj\n`;
  }

  let pdfStr = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (let id = 1; id < objects.length; id++) {
    offsets[id] = pdfStr.length;
    pdfStr += objects[id];
  }

  const xrefOffset = pdfStr.length;
  pdfStr += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id++) {
    pdfStr += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  }
  pdfStr += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return new TextEncoder().encode(pdfStr);
}

function escapeXml(str: string): string {
  return (str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c ^= bytes[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function writeU16(buf: Uint8Array, off: number, val: number) {
  buf[off] = val & 0xff;
  buf[off + 1] = (val >>> 8) & 0xff;
}

function writeU32(buf: Uint8Array, off: number, val: number) {
  buf[off] = val & 0xff;
  buf[off + 1] = (val >>> 8) & 0xff;
  buf[off + 2] = (val >>> 16) & 0xff;
  buf[off + 3] = (val >>> 24) & 0xff;
}

function createStoredZip(files: { name: string; data: Uint8Array }[]): Uint8Array {
  const enc = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const cdParts: Uint8Array[] = [];
  let offset = 0;

  for (const f of files) {
    const nameBytes = enc.encode(f.name);
    const crc = crc32(f.data);
    const localHeader = new Uint8Array(30 + nameBytes.length);
    writeU32(localHeader, 0, 0x04034b50);
    writeU16(localHeader, 4, 20);
    writeU16(localHeader, 6, 0);
    writeU16(localHeader, 8, 0); // stored
    writeU16(localHeader, 10, 0);
    writeU16(localHeader, 12, 0);
    writeU32(localHeader, 14, crc);
    writeU32(localHeader, 18, f.data.length);
    writeU32(localHeader, 22, f.data.length);
    writeU16(localHeader, 26, nameBytes.length);
    writeU16(localHeader, 28, 0);
    localHeader.set(nameBytes, 30);

    const cd = new Uint8Array(46 + nameBytes.length);
    writeU32(cd, 0, 0x02014b50);
    writeU16(cd, 4, 20);
    writeU16(cd, 6, 20);
    writeU16(cd, 8, 0);
    writeU16(cd, 10, 0);
    writeU16(cd, 12, 0);
    writeU16(cd, 14, 0);
    writeU32(cd, 16, crc);
    writeU32(cd, 20, f.data.length);
    writeU32(cd, 24, f.data.length);
    writeU16(cd, 28, nameBytes.length);
    writeU16(cd, 30, 0);
    writeU16(cd, 32, 0);
    writeU16(cd, 34, 0);
    writeU16(cd, 36, 0);
    writeU32(cd, 38, 0);
    writeU32(cd, 42, offset);
    cd.set(nameBytes, 46);

    localParts.push(localHeader, f.data);
    cdParts.push(cd);
    offset += localHeader.length + f.data.length;
  }

  const cdSize = cdParts.reduce((a, b) => a + b.length, 0);
  const eocd = new Uint8Array(22);
  writeU32(eocd, 0, 0x06054b50);
  writeU16(eocd, 4, 0);
  writeU16(eocd, 6, 0);
  writeU16(eocd, 8, files.length);
  writeU16(eocd, 10, files.length);
  writeU32(eocd, 12, cdSize);
  writeU32(eocd, 16, offset);
  writeU16(eocd, 20, 0);

  const totalLen = offset + cdSize + eocd.length;
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const p of localParts) {
    out.set(p, pos);
    pos += p.length;
  }
  for (const c of cdParts) {
    out.set(c, pos);
    pos += c.length;
  }
  out.set(eocd, pos);
  return out;
}

/**
 * Generates a valid OOXML (.docx ZIP) resume file without external libraries.
 */
export function exportResumeToDocxBytes(doc: ResumeDocument): Uint8Array {
  const lines = buildOrderedLines(doc);
  const paragraphsXml = lines
    .map((line) => {
      const boldXml = line.font === "F2" ? "<w:b/>" : "";
      const szHalfPt = Math.round(line.size * 2);
      const before = line.spaceBefore ? `<w:spacing w:before="${line.spaceBefore * 20}" w:after="40"/>` : '<w:spacing w:after="40"/>';
      const indent = line.indent ? `<w:ind w:left="${line.indent * 20}"/>` : "";
      return `<w:p><w:pPr>${before}${indent}</w:pPr><w:r><w:rPr>${boldXml}<w:sz w:val="${szHalfPt}"/></w:rPr><w:t xml:space="preserve">${escapeXml(line.text)}</w:t></w:r></w:p>`;
    })
    .join("");

  const documentXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">` +
    `<w:body>${paragraphsXml}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/></w:sectPr></w:body></w:document>`;

  const contentTypesXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>` +
    `</Types>`;

  const relsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>` +
    `</Relationships>`;

  const enc = new TextEncoder();
  return createStoredZip([
    { name: "[Content_Types].xml", data: enc.encode(contentTypesXml) },
    { name: "_rels/.rels", data: enc.encode(relsXml) },
    { name: "word/document.xml", data: enc.encode(documentXml) },
  ]);
}
