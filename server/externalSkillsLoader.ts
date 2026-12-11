import fs from 'fs';
import os from 'os';
import path from 'path';

export interface ExternalSkillEntry {
  id: string;
  name: string;
  category: string;
  description: string;
  promptSnippet: string;
  system_instructions: string;
  trigger_keywords: string[];
  source_file: string;
  script_path?: string;
  source: 'reels_factory_skillls';
  active: boolean;
  updatedAt: string;
}

export const DEFAULT_EXTERNAL_SKILLS_DIR =
  process.env.REELS_FACTORY_SKILLS_DIR?.trim() ||
  path.join(os.homedir(), 'Desktop', 'REELS FACTORY', 'SKILLS');

const REGISTRY_DIR = path.resolve(process.cwd(), 'modules', 'skills-registry');
const REGISTRY_FILE = path.join(REGISTRY_DIR, 'custom_reels_factory_skills.json');

/**
 * Case-insensitive and typo-resilient resolver for local Windows/Linux skill folders.
 * Handles SKILLS / SKILLLS / skills variants without failing on casing or triple-L typos.
 */
export function resolveExternalSkillsDir(requestedPath?: string): {
  resolvedPath: string;
  exists: boolean;
  checkedPaths: string[];
} {
  const home = os.homedir();
  const candidates: string[] = [];
  const addCandidate = (p?: string) => {
    const trimmed = String(p || '').trim();
    if (trimmed && !candidates.includes(trimmed)) candidates.push(trimmed);
  };

  addCandidate(requestedPath);
  addCandidate(process.env.REELS_FACTORY_SKILLS_DIR);

  // Common Windows desktop & E:\MARKETING-MASTER locations (both SKILLS and SKILLLS)
  const baseParents = [
    path.join(home, 'Desktop', 'REELS FACTORY'),
    'C:\\Users\\jjqlql\\Desktop\\REELS FACTORY',
    'E:\\MARKETING-MASTER\\REELS FACTORY',
    'E:\\MARKETING-MASTER\\modules',
    'E:\\MARKETING-MASTER',
    path.resolve(process.cwd(), 'modules'),
  ];

  for (const parent of baseParents) {
    // Direct case-insensitive scan inside existing parent directory (matches SKILLS, SKILLLS, skills, skills-registry)
    try {
      if (fs.existsSync(parent) && fs.statSync(parent).isDirectory()) {
        const entries = fs.readdirSync(parent, { withFileTypes: true });
        for (const entry of entries) {
          if (entry.isDirectory() && /^skil+s?(-registry)?$/i.test(entry.name)) {
            addCandidate(path.join(parent, entry.name));
          }
        }
      }
    } catch {
      // ignore inaccessible parent
    }
    addCandidate(path.join(parent, 'SKILLS'));
    addCandidate(path.join(parent, 'SKILLLS'));
    addCandidate(path.join(parent, 'skills'));
  }

  addCandidate(REGISTRY_DIR);

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
        return { resolvedPath: candidate, exists: true, checkedPaths: candidates };
      }
    } catch {
      // ignore
    }
  }

  return {
    resolvedPath: (requestedPath || DEFAULT_EXTERNAL_SKILLS_DIR).trim(),
    exists: false,
    checkedPaths: candidates,
  };
}

const SUPPORTED_TEXT_EXTS = new Set([
  '.md',
  '.txt',
  '.json',
  '.yaml',
  '.yml',
  '.py',
  '.ts',
  '.js',
  '.mjs',
  '.cjs',
  '.prompt',
]);

function ensureRegistryDir(): void {
  if (!fs.existsSync(REGISTRY_DIR)) {
    fs.mkdirSync(REGISTRY_DIR, { recursive: true });
  }
}

export function readExternalSkillsRegistry(): ExternalSkillEntry[] {
  try {
    ensureRegistryDir();
    if (!fs.existsSync(REGISTRY_FILE)) {
      return [];
    }
    const raw = fs.readFileSync(REGISTRY_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as ExternalSkillEntry[];
    if (parsed && Array.isArray(parsed.skills)) return parsed.skills as ExternalSkillEntry[];
    return [];
  } catch {
    return [];
  }
}

export function writeExternalSkillsRegistry(skills: ExternalSkillEntry[]): void {
  ensureRegistryDir();
  fs.writeFileSync(
    REGISTRY_FILE,
    JSON.stringify(
      {
        updatedAt: new Date().toISOString(),
        defaultSourceDir: DEFAULT_EXTERNAL_SKILLS_DIR,
        count: skills.length,
        skills,
      },
      null,
      2
    ),
    'utf-8'
  );
}

function inferCategory(filePath: string, content: string): string {
  const hay = `${filePath} ${content.slice(0, 600)}`.toLowerCase();
  if (/video|veo|seedance|wan2|comfy|remotion|montage|reel|short|clip|ffmpeg|shotcraft/.test(hay)) {
    return 'Montage';
  }
  if (/hook|viral|copy|script|story|ugc|caption|headline/.test(hay)) {
    return 'Copywriting';
  }
  if (/ads|meta|tiktok|roas|media buy|cro|seo|funnel|marketing|growth|pricing/.test(hay)) {
    return 'Marketing';
  }
  if (/voice|tts|elevenlabs|audio|clone|podcast|speech/.test(hay)) {
    return 'Voix IA';
  }
  if (/obs|stream|live|twitch|gaming|kick/.test(hay)) {
    return 'Streaming';
  }
  if (/crm|whatsapp|lead|prospect|sales|closer|email/.test(hay)) {
    return 'CRM';
  }
  if (/n8n|workflow|auto|bot|python|typescript|code|agent|mcp|api/.test(hay)) {
    return 'Custom';
  }
  return 'Custom';
}

function extractKeywords(name: string, category: string, description: string, content: string): string[] {
  const stopWords = new Set([
    'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'you', 'are', 'will',
    'pour', 'avec', 'dans', 'les', 'des', 'une', 'sur', 'par', 'plus', 'tout', 'tous',
    'skill', 'prompt', 'file', 'json', 'yaml', 'markdown', 'instructions', 'system',
  ]);
  const tokens = `${name} ${category} ${description} ${content.slice(0, 500)}`
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w));
  return Array.from(new Set(tokens)).slice(0, 14);
}

function slugId(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 52);
  return `rf-skill-${base || Date.now()}`;
}

export function parseSkillFileContent(
  fileName: string,
  content: string,
  fullPath = fileName
): ExternalSkillEntry[] {
  const trimmed = content.trim();
  if (!trimmed) return [];
  const ext = path.extname(fileName).toLowerCase();
  const baseTitle = path
    .basename(fileName, ext)
    .replace(/^SKILL$/i, path.basename(path.dirname(fullPath)) || 'Custom Skill')
    .replace(/[_-]+/g, ' ')
    .trim();

  const now = new Date().toISOString();

  // JSON array or structured object
  if (ext === '.json') {
    try {
      const parsed = JSON.parse(trimmed);
      const list: unknown[] = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.skills)
        ? parsed.skills
        : [parsed];
      return list
        .filter((item: unknown): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item: Record<string, unknown>, idx: number) => {
          const name = String(item.name || item.title || `${baseTitle} ${idx + 1}`).trim();
          const instructions = String(
            item.system_instructions ||
              item.promptSnippet ||
              item.instructions ||
              item.prompt ||
              item.content ||
              item.description ||
              JSON.stringify(item).slice(0, 1200)
          ).trim();
          const desc = String(item.description || instructions.slice(0, 180)).trim();
          const cat = String(item.category || inferCategory(fullPath, `${name} ${instructions}`)).trim();
          const kws = Array.isArray(item.trigger_keywords)
            ? item.trigger_keywords.map((k: unknown) => String(k).toLowerCase())
            : extractKeywords(name, cat, desc, instructions);
          return {
            id: String(item.id || slugId(`${name}-${idx}`)),
            name,
            category: cat,
            description: desc.slice(0, 260),
            promptSnippet: instructions.slice(0, 1800),
            system_instructions: instructions.slice(0, 4000),
            trigger_keywords: kws,
            source_file: fullPath,
            script_path: typeof item.script_path === 'string' ? item.script_path : undefined,
            source: 'reels_factory_skillls' as const,
            active: item.active !== false,
            updatedAt: now,
          };
        });
    } catch {
      // Fallback to raw text parsing
    }
  }

  // Markdown / YAML frontmatter / TXT / Executable script
  let parsedName = baseTitle || 'Skill Importé';
  let parsedDesc = '';
  let body = trimmed;

  // Frontmatter check (--- name: ... description: ... ---)
  const fmMatch = trimmed.match(/^---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n?([\s\S]*)$/);
  if (fmMatch) {
    const fm = fmMatch[1];
    body = fmMatch[2].trim() || trimmed;
    const nameMatch = fm.match(/^name:\s*["']?(.+?)["']?\s*$/im);
    const descMatch = fm.match(/^description:\s*["']?(.+?)["']?\s*$/im);
    if (nameMatch?.[1]) parsedName = nameMatch[1].trim();
    if (descMatch?.[1]) parsedDesc = descMatch[1].trim();
  } else {
    const h1 = trimmed.match(/^#\s+(.+)$/m);
    if (h1?.[1]) parsedName = h1[1].replace(/[*`]/g, '').trim().slice(0, 90);
  }

  if (!parsedDesc) {
    const firstLine = body
      .split(/\r?\n/)
      .map((l) => l.replace(/^#+\s*/, '').replace(/^\/\/\s*/, '').replace(/^#\s*/, '').trim())
      .find((l) => l.length > 10 && l.toLowerCase() !== parsedName.toLowerCase());
    parsedDesc = (firstLine || `Skill importé depuis ${fileName}`).slice(0, 240);
  }

  const isScript = ['.py', '.ts', '.js', '.mjs', '.cjs'].includes(ext);
  const category = inferCategory(fullPath, `${parsedName} ${parsedDesc} ${body}`);
  const instructions = body.slice(0, 4000);

  return [
    {
      id: slugId(`${parsedName}-${path.basename(fileName)}`),
      name: parsedName,
      category,
      description: parsedDesc,
      promptSnippet: instructions.slice(0, 1800),
      system_instructions: instructions,
      trigger_keywords: extractKeywords(parsedName, category, parsedDesc, instructions),
      source_file: fullPath,
      script_path: isScript ? fullPath : undefined,
      source: 'reels_factory_skillls',
      active: true,
      updatedAt: now,
    },
  ];
}

function walkFilesRecursive(dirPath: string, depth = 0, out: string[] = []): string[] {
  if (depth > 6) return out;
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === '__pycache__') {
        continue;
      }
      const full = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        walkFilesRecursive(full, depth + 1, out);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (SUPPORTED_TEXT_EXTS.has(ext) || ext === '.zip') {
          out.push(full);
        }
      }
    }
  } catch {
    // ignore unreadable subdirs
  }
  return out;
}

export function syncExternalSkillsFromFolder(folderPath?: string): {
  scannedPath: string;
  pathExists: boolean;
  checkedPaths: string[];
  addedCount: number;
  updatedCount: number;
  zipArchivesDetected: string[];
  skills: ExternalSkillEntry[];
} {
  const resolution = resolveExternalSkillsDir(folderPath);
  const targetDir = resolution.resolvedPath;
  const existing = readExternalSkillsRegistry();
  const byId = new Map(existing.map((s) => [s.id, s]));

  if (!resolution.exists) {
    return {
      scannedPath: targetDir,
      pathExists: false,
      checkedPaths: resolution.checkedPaths,
      addedCount: 0,
      updatedCount: 0,
      zipArchivesDetected: [],
      skills: existing,
    };
  }

  const allFiles = walkFilesRecursive(targetDir);
  const zipArchivesDetected: string[] = [];
  let addedCount = 0;
  let updatedCount = 0;

  for (const full of allFiles) {
    const ext = path.extname(full).toLowerCase();
    if (ext === '.zip') {
      zipArchivesDetected.push(path.basename(full));
      continue;
    }
    try {
      const stat = fs.statSync(full);
      if (stat.size > 512 * 1024) continue; // skip huge files > 512KB
      const content = fs.readFileSync(full, 'utf-8');
      const parsedEntries = parseSkillFileContent(path.basename(full), content, full);
      for (const entry of parsedEntries) {
        if (byId.has(entry.id)) {
          updatedCount++;
        } else {
          addedCount++;
        }
        byId.set(entry.id, entry);
      }
    } catch {
      // skip binary or unreadable files
    }
  }

  const merged = Array.from(byId.values());
  writeExternalSkillsRegistry(merged);

  return {
    scannedPath: targetDir,
    pathExists: true,
    checkedPaths: resolution.checkedPaths,
    addedCount,
    updatedCount,
    zipArchivesDetected,
    skills: merged,
  };
}

export function importUploadedExternalSkillFiles(
  files: Array<{ name: string; relativePath?: string; content: string }>
): {
  addedCount: number;
  updatedCount: number;
  skills: ExternalSkillEntry[];
} {
  const existing = readExternalSkillsRegistry();
  const byId = new Map(existing.map((s) => [s.id, s]));
  let addedCount = 0;
  let updatedCount = 0;

  for (const f of files) {
    if (!f?.name || typeof f.content !== 'string') continue;
    const entries = parseSkillFileContent(f.name, f.content, f.relativePath || f.name);
    for (const entry of entries) {
      if (byId.has(entry.id)) {
        updatedCount++;
      } else {
        addedCount++;
      }
      byId.set(entry.id, entry);
    }
  }

  const merged = Array.from(byId.values());
  writeExternalSkillsRegistry(merged);

  return {
    addedCount,
    updatedCount,
    skills: merged,
  };
}

export function toggleOrDeleteExternalSkill(
  id: string,
  action: 'delete' | 'patch',
  patch?: Partial<ExternalSkillEntry>
): boolean {
  const existing = readExternalSkillsRegistry();
  const idx = existing.findIndex((s) => s.id === id);
  if (idx === -1) return false;
  if (action === 'delete') {
    existing.splice(idx, 1);
  } else {
    existing[idx] = { ...existing[idx], ...(patch || {}), id };
  }
  writeExternalSkillsRegistry(existing);
  return true;
}

export interface MatchedSkillContext {
  id: string;
  name: string;
  category: string;
  instructions: string;
}

export function matchRelevantSkillsForPrompt(
  prompt: string,
  extraSkills: Array<{
    id?: string;
    name?: string;
    category?: string;
    description?: string;
    promptSnippet?: string;
    system_instructions?: string;
    trigger_keywords?: string[];
    active?: boolean;
  }> = [],
  maxCount = 3
): MatchedSkillContext[] {
  const query = prompt.toLowerCase();
  if (!query.trim()) return [];

  const external = readExternalSkillsRegistry();
  const combined = [...external, ...extraSkills].filter((s) => s && s.active !== false && s.name);

  const queryWords = Array.from(
    new Set(
      query
        .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 3)
    )
  );

  const scored: Array<{ score: number; item: MatchedSkillContext }> = [];
  const seenIds = new Set<string>();

  for (const s of combined) {
    const id = String(s.id || s.name);
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    const nameLower = String(s.name || '').toLowerCase();
    const catLower = String(s.category || '').toLowerCase();
    const descLower = String(s.description || '').toLowerCase();
    const kws = Array.isArray(s.trigger_keywords) ? s.trigger_keywords : [];
    const instructions = String(s.system_instructions || s.promptSnippet || s.description || '').trim();
    if (!instructions) continue;

    let score = 0;
    if (query.includes(nameLower) && nameLower.length > 3) score += 10;
    for (const kw of kws) {
      if (kw.length >= 3 && query.includes(kw.toLowerCase())) score += 4;
    }
    for (const w of queryWords) {
      if (nameLower.includes(w)) score += 3;
      if (catLower.includes(w)) score += 2;
      if (descLower.includes(w)) score += 1.5;
    }

    if (score >= 3) {
      scored.push({
        score,
        item: {
          id,
          name: String(s.name),
          category: String(s.category || 'Custom'),
          instructions: instructions.slice(0, 900),
        },
      });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, maxCount)
    .map((s) => s.item);
}
