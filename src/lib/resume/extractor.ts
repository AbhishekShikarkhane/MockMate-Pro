import {
  AchievementItem,
  CertificationItem,
  EducationItem,
  ExperienceItem,
  ProjectItem,
  ResumeExtractedData,
} from "@/types";

const KNOWN_SKILLS_DICTIONARY: string[] = [
  "TypeScript", "JavaScript", "Python", "Java", "Go", "Golang", "C++", "C#", "Rust", "Kotlin", "Swift", "SQL", "NoSQL",
  "React", "Next.js", "Angular", "Vue", "Node.js", "Express", "Django", "Flask", "FastAPI", "Spring Boot", "GraphQL",
  "REST API", "gRPC", "PostgreSQL", "MySQL", "MongoDB", "Redis", "DynamoDB", "Kafka", "RabbitMQ", "Elasticsearch",
  "Docker", "Kubernetes", "AWS", "GCP", "Azure", "Terraform", "CI/CD", "Git", "GitHub Actions", "Linux",
  "HTML", "CSS", "Tailwind CSS", "Redux", "Data Structures", "Algorithms", "System Design", "Microservices",
  "Distributed Systems", "Machine Learning", "PyTorch", "TensorFlow", "Pandas", "Scikit-Learn", "Jest", "Vitest", "Playwright",
];

async function decompressBytes(compressed: Uint8Array, format: "deflate-raw" | "deflate"): Promise<Uint8Array | null> {
  if (typeof globalThis.DecompressionStream === "undefined") {
    return null;
  }
  try {
    const ds = new globalThis.DecompressionStream(format);
    const writer = ds.writable.getWriter();
    const copy = new Uint8Array(compressed.byteLength);
    copy.set(compressed);
    await writer.write(copy);
    await writer.close();
    const out = await new Response(ds.readable).arrayBuffer();
    return new Uint8Array(out);
  } catch {
    return null;
  }
}

function readUint16LE(bytes: Uint8Array, offset: number): number {
  return bytes[offset] | (bytes[offset + 1] << 8);
}

function readUint32LE(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset] |
      (bytes[offset + 1] << 8) |
      (bytes[offset + 2] << 16) |
      (bytes[offset + 3] << 24)) >>>
    0
  );
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

/**
 * Extracts readable text from a DOCX ZIP archive (word/document.xml) supporting both
 * stored (method 0) and deflate (method 8) entries without external dependencies.
 */
export async function extractTextFromDocxBuffer(buffer: ArrayBuffer): Promise<{
  text: string;
  warnings: string[];
}> {
  const bytes = new Uint8Array(buffer);
  const warnings: string[] = [];
  const decoder = new TextDecoder("utf-8", { fatal: false });

  // Scan ZIP Central Directory first (End of Central Directory PK\x05\x06) so data-descriptor entries also resolve cleanly
  let eocdOffset = -1;
  const minScan = Math.max(0, bytes.length - 65557);
  for (let i = bytes.length - 22; i >= minScan; i--) {
    if (bytes[i] === 0x50 && bytes[i + 1] === 0x4b && bytes[i + 2] === 0x05 && bytes[i + 3] === 0x06) {
      eocdOffset = i;
      break;
    }
  }

  let docXmlBytes: Uint8Array | null = null;

  if (eocdOffset >= 0) {
    const cdOffset = readUint32LE(bytes, eocdOffset + 16);
    const totalEntries = readUint16LE(bytes, eocdOffset + 10);
    let ptr = cdOffset;

    for (let idx = 0; idx < totalEntries && ptr + 46 <= bytes.length; idx++) {
      if (bytes[ptr] !== 0x50 || bytes[ptr + 1] !== 0x4b || bytes[ptr + 2] !== 0x01 || bytes[ptr + 3] !== 0x02) {
        break;
      }
      const method = readUint16LE(bytes, ptr + 10);
      const compSize = readUint32LE(bytes, ptr + 20);
      const nameLen = readUint16LE(bytes, ptr + 28);
      const extraLen = readUint16LE(bytes, ptr + 30);
      const commentLen = readUint16LE(bytes, ptr + 32);
      const localHeaderOffset = readUint32LE(bytes, ptr + 42);
      const entryName = decoder.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));

      if (entryName === "word/document.xml" && localHeaderOffset + 30 <= bytes.length) {
        const lNameLen = readUint16LE(bytes, localHeaderOffset + 26);
        const lExtraLen = readUint16LE(bytes, localHeaderOffset + 28);
        const dataStart = localHeaderOffset + 30 + lNameLen + lExtraLen;
        const compressed = bytes.subarray(dataStart, dataStart + compSize);
        if (method === 0) {
          docXmlBytes = compressed;
        } else if (method === 8) {
          docXmlBytes = await decompressBytes(compressed, "deflate-raw");
        } else {
          warnings.push(`Unsupported ZIP compression method (${method}) for DOCX content.`);
        }
        break;
      }

      ptr += 46 + nameLen + extraLen + commentLen;
    }
  }

  // Fallback local header walk if EOCD absent/truncated
  if (!docXmlBytes) {
    let offset = 0;
    while (offset + 30 <= bytes.length) {
      if (bytes[offset] === 0x50 && bytes[offset + 1] === 0x4b && bytes[offset + 2] === 0x03 && bytes[offset + 3] === 0x04) {
        const method = readUint16LE(bytes, offset + 8);
        const compSize = readUint32LE(bytes, offset + 18);
        const nameLen = readUint16LE(bytes, offset + 26);
        const extraLen = readUint16LE(bytes, offset + 28);
        const nameStart = offset + 30;
        const entryName = decoder.decode(bytes.subarray(nameStart, nameStart + nameLen));
        const dataStart = nameStart + nameLen + extraLen;
        if (entryName === "word/document.xml" && compSize > 0 && dataStart + compSize <= bytes.length) {
          const slice = bytes.subarray(dataStart, dataStart + compSize);
          docXmlBytes = method === 0 ? slice : method === 8 ? await decompressBytes(slice, "deflate-raw") : null;
          break;
        }
        if (compSize === 0) break;
        offset = dataStart + compSize;
      } else {
        offset++;
      }
    }
  }

  if (!docXmlBytes) {
    warnings.push("Could not locate readable word/document.xml inside DOCX archive.");
    return { text: "", warnings };
  }

  const xml = decoder.decode(docXmlBytes);
  const paragraphs = xml.split(/<\/w:p>/g);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const texts = Array.from(para.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)).map((m) =>
      decodeXmlEntities(m[1])
    );
    const joined = texts.join("").replace(/\s+/g, " ").trim();
    if (joined) lines.push(joined);
  }

  const text = lines.join("\n").trim();
  if (!text) {
    warnings.push("DOCX archive opened cleanly, but contained no extractable paragraph text.");
  }
  return { text, warnings };
}

function unescapePdfString(raw: string): string {
  return raw
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\n")
    .replace(/\\t/g, " ")
    .replace(/\\\(/g, "(")
    .replace(/\\\)/g, ")")
    .replace(/\\\\/g, "\\")
    .replace(/\\([0-7]{1,3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)));
}

function extractTextOperatorsFromPdfContent(content: string): string[] {
  const chunks: string[] = [];

  // Extract URIs from link annotations if present
  for (const uriMatch of content.matchAll(/\/URI\s*\(([^)]{4,200})\)/g)) {
    chunks.push(unescapePdfString(uriMatch[1]));
  }

  // Extract strings inside BT ... ET blocks or standalone TJ / Tj operators
  const arrayMatches = content.matchAll(/\[([^\]]+)\]\s*TJ/g);
  for (const am of arrayMatches) {
    const inner = am[1];
    const parts = Array.from(inner.matchAll(/\((?:\\.|[^\\)])*\)/g)).map((m) =>
      unescapePdfString(m[0].slice(1, -1))
    );
    if (parts.length > 0) chunks.push(parts.join(""));
  }

  const singleMatches = content.matchAll(/\((?:\\.|[^\\)])*\)\s*Tj/g);
  for (const sm of singleMatches) {
    const matchParen = sm[0].match(/^\(([\s\S]*)\)\s*Tj$/);
    if (matchParen) chunks.push(unescapePdfString(matchParen[1]));
  }

  // Quoted lines emitted with ' or " text operators
  const quoteMatches = content.matchAll(/\((?:\\.|[^\\)])*\)\s*['"]/g);
  for (const qm of quoteMatches) {
    const matchParen = qm[0].match(/^\(([\s\S]*)\)\s*['"]$/);
    if (matchParen) chunks.push(unescapePdfString(matchParen[1]));
  }

  return chunks
    .map((c) => c.replace(/[^\x20-\x7E\n\r]/g, " ").trim())
    .filter((c) => c.length > 0);
}

/**
 * Extracts text from uncompressed and FlateDecode-compressed PDF streams cleanly.
 * Flags low/empty extraction honestly when scanned or custom-encoded fonts prevent text recovery.
 */
export async function extractTextFromPdfBuffer(buffer: ArrayBuffer): Promise<{
  text: string;
  warnings: string[];
}> {
  const bytes = new Uint8Array(buffer);
  const warnings: string[] = [];
  const latin1 = new TextDecoder("latin1");
  const rawPdf = latin1.decode(bytes);

  if (!rawPdf.startsWith("%PDF-")) {
    warnings.push("File does not start with a valid %PDF- header.");
    return { text: "", warnings };
  }

  const extractedLines: string[] = [];

  // Pull URI metadata even when page stream is compressed
  for (const uriMatch of rawPdf.matchAll(/\/URI\s*\(([^)]{4,200})\)/g)) {
    extractedLines.push(unescapePdfString(uriMatch[1]));
  }

  // Locate stream ... endstream sections
  const streamRegex = /<<([\s\S]*?)>>\s*stream\r?\n/g;
  let match: RegExpExecArray | null;
  while ((match = streamRegex.exec(rawPdf)) !== null) {
    const dict = match[1];
    const startIdx = match.index + match[0].length;
    const endIdx = rawPdf.indexOf("endstream", startIdx);
    if (endIdx < 0) continue;

    let streamEnd = endIdx;
    while (streamEnd > startIdx && (bytes[streamEnd - 1] === 0x0a || bytes[streamEnd - 1] === 0x0d)) {
      streamEnd--;
    }

    const streamBytes = bytes.subarray(startIdx, streamEnd);
    let contentText = "";

    if (/\/FlateDecode/.test(dict)) {
      const inflated =
        (await decompressBytes(streamBytes, "deflate")) ||
        (await decompressBytes(streamBytes, "deflate-raw"));
      if (inflated) {
        contentText = latin1.decode(inflated);
      }
    } else if (!/\/DCTDecode|\/JPXDecode|\/CCITTFaxDecode|\/Image/.test(dict)) {
      contentText = latin1.decode(streamBytes);
    }

    if (contentText && (contentText.includes("BT") || contentText.includes("Tj") || contentText.includes("TJ"))) {
      const ops = extractTextOperatorsFromPdfContent(contentText);
      extractedLines.push(...ops);
    }
  }

  // Fallback scan directly across rawPdf if no stream dictionary matched uncompressed BT..ET
  if (extractedLines.length === 0 && rawPdf.includes("BT") && (rawPdf.includes("Tj") || rawPdf.includes("TJ"))) {
    extractedLines.push(...extractTextOperatorsFromPdfContent(rawPdf));
  }

  const text = extractedLines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  if (text.length < 25) {
    warnings.push(
      "Minimal readable text recovered from PDF. If this resume is an image scan or uses custom font glyph tables, please review and enter missing sections manually."
    );
  }
  return { text, warnings };
}

function escapeReg(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function detectSkillsFromText(rawText: string): string[] {
  const found: string[] = [];
  const lower = rawText.toLowerCase();
  for (const sk of KNOWN_SKILLS_DICTIONARY) {
    const norm = sk.toLowerCase();
    const pattern =
      sk.length <= 3 || /[+#.]/.test(sk)
        ? new RegExp(`(?:^|[^a-z0-9])${escapeReg(norm)}(?:$|[^a-z0-9])`, "i")
        : new RegExp(`\\b${escapeReg(norm)}\\b`, "i");
    if (pattern.test(lower)) {
      found.push(sk);
    }
  }
  return Array.from(new Set(found));
}

export function parseResumeTextToStructured(
  rawText: string,
  fileFormat: "pdf" | "docx" | "text",
  existingWarnings: string[] = []
): ResumeExtractedData {
  const warnings = [...existingWarnings];
  const cleanText = rawText.replace(/\r/g, "").trim();
  const lines = cleanText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0 || cleanText.length < 20) {
    return {
      rawText: cleanText,
      fileFormat,
      extractionStatus: "failed",
      extractionConfidence: 0,
      warnings: warnings.length > 0 ? warnings : ["Unable to recover readable text from uploaded resume."],
      detectedSections: [],
      personal: {},
      skills: [],
      educationLines: [],
      education: [],
      experience: [],
      projects: [],
      certifications: [],
      achievements: [],
    };
  }

  // 1. Contact details grounded strictly in text
  const emailMatch = cleanText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = cleanText.match(/(?:\+\d{1,3}[\s-]?)?(?:\(?\d{3,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,5}/);
  const linkedinMatch = cleanText.match(/https?:\/\/(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+|linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const githubMatch = cleanText.match(/https?:\/\/(?:www\.)?github\.com\/[a-zA-Z0-9_-]+|github\.com\/[a-zA-Z0-9_-]+/i);

  const firstLineCandidate = lines[0] || "";
  const looksLikeName =
    firstLineCandidate.length >= 3 &&
    firstLineCandidate.length <= 50 &&
    !/[@\d]|http|resume|curriculum vitae|summary|education|experience|skills/i.test(firstLineCandidate) &&
    firstLineCandidate.split(/\s+/).length <= 5;

  // 2. Partition into sections by headings
  const headingPatterns: { key: string; rx: RegExp }[] = [
    { key: "summary", rx: /^(?:professional\s+summary|summary|profile|objective|about\s+me)$/i },
    { key: "education", rx: /^(?:education|academic\s+background|academics)$/i },
    { key: "skills", rx: /^(?:skills|technical\s+skills|core\s+competencies|technologies)$/i },
    { key: "experience", rx: /^(?:experience|work\s+experience|internships?|employment|professional\s+experience)$/i },
    { key: "projects", rx: /^(?:projects|academic\s+projects|personal\s+projects|key\s+projects)$/i },
    { key: "certifications", rx: /^(?:certifications?|licenses?\s*&?\s*certifications?)$/i },
    { key: "achievements", rx: /^(?:achievements?|awards?|honors?|accomplishments?)$/i },
  ];

  const sectionBuckets: Record<string, string[]> = { header: [] };
  let activeSection = "header";
  const detectedSections: string[] = [];

  for (const line of lines) {
    const cleanHeading = line.replace(/[:|\-–—]+$/g, "").trim();
    const matched = headingPatterns.find((hp) => hp.rx.test(cleanHeading));
    if (matched) {
      activeSection = matched.key;
      if (!sectionBuckets[activeSection]) sectionBuckets[activeSection] = [];
      if (!detectedSections.includes(activeSection)) detectedSections.push(activeSection);
    } else {
      if (!sectionBuckets[activeSection]) sectionBuckets[activeSection] = [];
      sectionBuckets[activeSection].push(line);
    }
  }

  // 3. Parse Skills strictly from Skills section + dictionary matches
  const skillTokensFromSection: string[] = [];
  for (const sl of sectionBuckets.skills || []) {
    const cleanedLine = sl.replace(/^[a-zA-Z\s&/]+:\s*/, "");
    cleanedLine
      .split(/[,|•·]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2 && s.length <= 40)
      .forEach((s) => skillTokensFromSection.push(s));
  }
  const dictSkills = detectSkillsFromText(cleanText);
  const allSkills = Array.from(new Set([...skillTokensFromSection, ...dictSkills]));

  // 4. Parse Education entries grounded in education lines
  const educationLines = sectionBuckets.education || [];
  const education: EducationItem[] = [];
  if (educationLines.length > 0) {
    const combinedEdu = educationLines.join(" | ");
    const degLine =
      educationLines.find((l) => /\b(b\.?tech|b\.?e\.?|b\.?s\.?|m\.?tech|m\.?s\.?|bachelor|master|university|institute|college)\b/i.test(l)) ||
      educationLines[0];
    const gradYearMatch = combinedEdu.match(/\b(20\d{2}|19\d{2})\b/g);
    const gradeMatch = combinedEdu.match(/(\d+(?:\.\d+)?\s*(?:CGPA|GPA|%)|(?:\d+\.\d+\/10|\d+\.\d+\/4(?:\.0)?))/i);

    education.push({
      institutionName: degLine.slice(0, 100),
      degreeOrQualification:
        educationLines.find((l) => /\b(b\.?tech|b\.?e\.?|b\.?s\.?|m\.?tech|m\.?s\.?|bachelor|master|diploma)\b/i.test(l)) ||
        "Degree / Program (Verify Extracted)",
      startYear: gradYearMatch && gradYearMatch.length >= 2 ? Number(gradYearMatch[0]) : undefined,
      graduationYear: gradYearMatch ? Number(gradYearMatch[gradYearMatch.length - 1]) : undefined,
      gradeOrPercentage: gradeMatch ? gradeMatch[1] : undefined,
    });
  }

  // 5. Parse Experience lines conservatively
  const experience: ExperienceItem[] = [];
  const expLines = sectionBuckets.experience || [];
  if (expLines.length > 0) {
    let currentExp: ExperienceItem | null = null;
    for (const line of expLines) {
      const isBullet = /^[•\-*▪]/.test(line);
      if (!isBullet && line.length <= 100 && (line.includes("|") || line.includes("—") || line.includes(" at ") || /\b(intern|engineer|developer|analyst|research|architect)\b/i.test(line))) {
        if (currentExp) experience.push(currentExp);
        const parts = line.split(/\s*[|—–]\s*|\s+at\s+/i);
        currentExp = {
          jobTitle: (parts[0] || line).trim(),
          organization: (parts[1] || "Verified Organization").trim(),
          employmentType: /\bintern\b/i.test(line) ? "internship" : "full-time",
          description: "",
          responsibilities: [],
        };
      } else if (currentExp) {
        const cleanBullet = line.replace(/^[•\-*▪]\s*/, "").trim();
        currentExp.responsibilities = [...(currentExp.responsibilities || []), cleanBullet];
        currentExp.description = currentExp.responsibilities.join(" ");
      }
    }
    if (currentExp) experience.push(currentExp);
  }

  // 6. Parse Projects conservatively
  const projects: ProjectItem[] = [];
  const projLines = sectionBuckets.projects || [];
  if (projLines.length > 0) {
    let currentProj: ProjectItem | null = null;
    for (const line of projLines) {
      const isBullet = /^[•\-*▪]/.test(line);
      if (!isBullet && line.length <= 85) {
        if (currentProj) projects.push(currentProj);
        const titlePart = line.split(/\s*[|—–]\s*/)[0].trim();
        currentProj = {
          projectTitle: titlePart,
          description: "",
          technologies: detectSkillsFromText(line),
        };
      } else if (currentProj) {
        const cleanBullet = line.replace(/^[•\-*▪]\s*/, "").trim();
        currentProj.description = currentProj.description ? `${currentProj.description} ${cleanBullet}` : cleanBullet;
        currentProj.technologies = Array.from(
          new Set([...(currentProj.technologies || []), ...detectSkillsFromText(cleanBullet)])
        );
      }
    }
    if (currentProj) projects.push(currentProj);
  }

  // 7. Parse Certifications & Achievements conservatively
  const certifications: CertificationItem[] = (sectionBuckets.certifications || [])
    .map((l) => l.replace(/^[•\-*▪]\s*/, "").trim())
    .filter((l) => l.length >= 4)
    .map((l) => {
      const parts = l.split(/\s*[|—–-]\s*/);
      return {
        certificationName: parts[0].trim(),
        issuingOrganization: (parts[1] || "Certifying Body").trim(),
      };
    });

  const achievements: AchievementItem[] = (sectionBuckets.achievements || [])
    .map((l) => l.replace(/^[•\-*▪]\s*/, "").trim())
    .filter((l) => l.length >= 4)
    .map((l) => ({
      title: l.slice(0, 90),
      category: "accomplishment" as const,
      description: l,
    }));

  const summary = (sectionBuckets.summary || []).join(" ").trim() || undefined;

  let confidence = 30;
  if (detectedSections.length >= 3) confidence += 25;
  else if (detectedSections.length >= 1) confidence += 12;
  if (emailMatch) confidence += 12;
  if (allSkills.length >= 3) confidence += 13;
  if (education.length > 0) confidence += 10;
  if (experience.length > 0 || projects.length > 0) confidence += 10;
  confidence = Math.min(100, confidence);

  if (detectedSections.length < 2) {
    warnings.push("Fewer than 2 standard resume section headings detected. Review extracted sections carefully.");
  }

  const extractionStatus: ResumeExtractedData["extractionStatus"] =
    confidence >= 65 && detectedSections.length >= 2 ? "success" : "partial";

  return {
    rawText: cleanText,
    fileFormat,
    extractionStatus,
    extractionConfidence: confidence,
    warnings,
    detectedSections,
    personal: {
      fullName: looksLikeName ? firstLineCandidate : undefined,
      email: emailMatch ? emailMatch[0] : undefined,
      phoneNumber: phoneMatch ? phoneMatch[0].trim() : undefined,
      linkedinUrl: linkedinMatch ? (linkedinMatch[0].startsWith("http") ? linkedinMatch[0] : `https://${linkedinMatch[0]}`) : undefined,
      githubUrl: githubMatch ? (githubMatch[0].startsWith("http") ? githubMatch[0] : `https://${githubMatch[0]}`) : undefined,
    },
    summary,
    skills: allSkills,
    educationLines,
    education,
    experience,
    projects,
    certifications,
    achievements,
  };
}

export async function extractStructuredResumeFromFile(
  fileName: string,
  buffer: ArrayBuffer
): Promise<ResumeExtractedData> {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".docx")) {
    const { text, warnings } = await extractTextFromDocxBuffer(buffer);
    return parseResumeTextToStructured(text, "docx", warnings);
  }
  if (lower.endsWith(".pdf")) {
    const { text, warnings } = await extractTextFromPdfBuffer(buffer);
    return parseResumeTextToStructured(text, "pdf", warnings);
  }
  return {
    rawText: "",
    fileFormat: "pdf",
    extractionStatus: "failed",
    extractionConfidence: 0,
    warnings: ["Unsupported binary format for extraction. Upload a valid .pdf or .docx resume."],
    detectedSections: [],
    personal: {},
    skills: [],
    educationLines: [],
    education: [],
    experience: [],
    projects: [],
    certifications: [],
    achievements: [],
  };
}
