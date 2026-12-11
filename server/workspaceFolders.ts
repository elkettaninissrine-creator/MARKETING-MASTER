import fs from 'fs';
import path from 'path';

export type WorkspaceFolderKey =
  | '01_images'
  | '02_videos'
  | '03_scripts'
  | '04_prompts'
  | '05_audio'
  | '06_exports'
  | '07_workflows'
  | '08_projets'
  | '09_voix_clones'
  | '10_campagnes'
  | '11_templates'
  | '12_imports_pc';

export interface WorkspaceFolderMeta {
  key: WorkspaceFolderKey;
  order: number;
  label: string;
  description: string;
  relativePath: string;
  absolutePath: string;
  fileCount: number;
  totalBytes: number;
}

export interface WorkspaceFileEntry {
  folder: WorkspaceFolderKey;
  name: string;
  sizeBytes: number;
  updatedAt: string;
  url: string;
  isText: boolean;
}

export const APP_BRAND_NAME = 'HEYDERN';
export const APP_TAGLINE = 'AI Video, Streaming & Business Studio';
export const WORKSPACE_ROOT = path.resolve(
  process.env.HEYDERN_WORKSPACE_DIR?.trim() ||
    process.env.BOSS4LIFE_WORKSPACE_DIR?.trim() ||
    path.join(process.cwd(), 'studio-workspace')
);

export const FOLDER_DEFS: Array<{
  key: WorkspaceFolderKey;
  order: number;
  label: string;
  description: string;
}> = [
  {
    key: '01_images',
    order: 1,
    label: '01. Images & Visuels',
    description: 'Photos produit, variantes, logos PNG, miniatures et visuels IA',
  },
  {
    key: '02_videos',
    order: 2,
    label: '02. Vidéos & Rushs',
    description: 'Rushs importés, clips sources, B-rolls et vidéos générées sans limite',
  },
  {
    key: '03_scripts',
    order: 3,
    label: '03. Scripts & Sous-titres',
    description: 'Scripts pub FR/Darija/EN, storyboards, découpages Shorts et fichiers .SRT',
  },
  {
    key: '04_prompts',
    order: 4,
    label: '04. Prompts IA',
    description: 'Prompts Free LLM sauvegardés, réponses créatives et briefs',
  },
  {
    key: '05_audio',
    order: 5,
    label: '05. Voix & Audio',
    description: 'Voix-off ElevenLabs & Google AI Studio, musiques de fond et effets sonores',
  },
  {
    key: '06_exports',
    order: 6,
    label: '06. Exports Finaux',
    description: 'Vidéos finales rendues (HD/4K), packs prêts à publier et sorties n8n',
  },
  {
    key: '07_workflows',
    order: 7,
    label: '07. Workflows (n8n)',
    description: 'Scénarios d’automatisation nodale, graphes JSON et pipelines exportables',
  },
  {
    key: '08_projets',
    order: 8,
    label: '08. Projets Complets',
    description: 'Sauvegardes complètes de projets HEYDERN & timelines Éditeur Pro',
  },
  {
    key: '09_voix_clones',
    order: 9,
    label: '09. Voix Clonées',
    description: 'Échantillons vocaux, profils clones ElevenLabs & empreintes vocales IA',
  },
  {
    key: '10_campagnes',
    order: 10,
    label: '10. Campagnes & Pubs',
    description: 'Calendriers 10 réseaux sociaux, stratégies auto-planifiées et rapports',
  },
  {
    key: '11_templates',
    order: 11,
    label: '11. Templates & Presets',
    description: 'Modèles vidéo réutilisables, hooks gagnants, styles et thèmes marque',
  },
  {
    key: '12_imports_pc',
    order: 12,
    label: '12. Imports / Exports PC',
    description: 'Zone d’échange rapide PC, archives JSON et sauvegardes portables',
  },
];

export function isValidFolderKey(key: string): key is WorkspaceFolderKey {
  return FOLDER_DEFS.some((f) => f.key === key);
}

/** Strict path containment guard against traversal */
function resolveSafeFilePath(folder: WorkspaceFolderKey, filename: string): {
  safeName: string;
  fullPath: string;
} {
  const safeName = sanitizeFilename(filename);
  const folderDir = path.resolve(WORKSPACE_ROOT, folder);
  if (!folderDir.startsWith(WORKSPACE_ROOT + path.sep)) {
    throw new Error('Chemin de dossier non autorisé.');
  }
  const fullPath = path.resolve(folderDir, safeName);
  if (!fullPath.startsWith(folderDir + path.sep)) {
    throw new Error('Chemin de fichier non autorisé.');
  }
  return { safeName, fullPath };
}

export function ensureWorkspaceFolders(): { rootPath: string; createdCount: number; folders: WorkspaceFolderKey[] } {
  fs.mkdirSync(WORKSPACE_ROOT, { recursive: true });
  let createdCount = 0;

  for (const def of FOLDER_DEFS) {
    const dir = path.resolve(WORKSPACE_ROOT, def.key);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      createdCount += 1;
    }
    const gitkeep = path.join(dir, '.gitkeep');
    if (!fs.existsSync(gitkeep)) {
      fs.writeFileSync(gitkeep, '', 'utf-8');
    }
  }

  // Create a helpful README index inside the root workspace on first install
  const readmePath = path.join(WORKSPACE_ROOT, 'README_HEYDERN_DOSSIERS.txt');
  if (!fs.existsSync(readmePath)) {
    const lines = [
      `====================================================================`,
      `${APP_BRAND_NAME} — ${APP_TAGLINE} — ARBORESCENCE AUTOMATIQUE DES DOSSIERS`,
      `====================================================================`,
      `Créé automatiquement à l'installation / démarrage.`,
      ``,
      ...FOLDER_DEFS.map((d) => `- ${d.key}/  ->  ${d.label} : ${d.description}`),
      ``,
      `Déposez librement vos fichiers dans ces dossiers pour un import/export instantané.`,
    ];
    fs.writeFileSync(readmePath, lines.join('\n'), 'utf-8');
  }

  return {
    rootPath: WORKSPACE_ROOT,
    createdCount,
    folders: FOLDER_DEFS.map((d) => d.key),
  };
}

function sanitizeFilename(name: string): string {
  const cleaned = path
    .basename(name)
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_{2,}/g, '_')
    .slice(0, 110);
  if (!cleaned || cleaned === '.' || cleaned === '..' || cleaned.startsWith('.')) {
    return `fichier_${Date.now()}.txt`;
  }
  return cleaned;
}

export function listWorkspaceFolders(): WorkspaceFolderMeta[] {
  ensureWorkspaceFolders();
  return FOLDER_DEFS.map((def) => {
    const dir = path.resolve(WORKSPACE_ROOT, def.key);
    const entries = fs.readdirSync(dir).filter((f) => !f.startsWith('.'));
    let totalBytes = 0;
    for (const name of entries) {
      try {
        const st = fs.statSync(path.join(dir, name));
        if (st.isFile()) totalBytes += st.size;
      } catch {
        // skip transient file
      }
    }
    return {
      ...def,
      relativePath: `studio-workspace/${def.key}`,
      absolutePath: dir,
      fileCount: entries.length,
      totalBytes,
    };
  });
}

export function listWorkspaceFiles(folder: WorkspaceFolderKey): WorkspaceFileEntry[] {
  ensureWorkspaceFolders();
  const dir = path.resolve(WORKSPACE_ROOT, folder);
  const names = fs.readdirSync(dir).filter((f) => !f.startsWith('.'));
  return names
    .map((name) => {
      const fullPath = path.resolve(dir, name);
      if (!fullPath.startsWith(dir + path.sep)) return null;
      const stat = fs.statSync(fullPath);
      if (!stat.isFile()) return null;
      const ext = path.extname(name).toLowerCase();
      return {
        folder,
        name,
        sizeBytes: stat.size,
        updatedAt: stat.mtime.toISOString(),
        url: `/studio-workspace/${folder}/${encodeURIComponent(name)}`,
        isText: ['.txt', '.md', '.json', '.csv', '.srt', '.vtt'].includes(ext),
      };
    })
    .filter((item): item is WorkspaceFileEntry => item !== null)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function saveTextToWorkspaceFolder(
  folder: WorkspaceFolderKey,
  filename: string,
  content: string
): WorkspaceFileEntry {
  ensureWorkspaceFolders();
  const { safeName, fullPath } = resolveSafeFilePath(folder, filename);
  fs.writeFileSync(fullPath, content, 'utf-8');
  const stat = fs.statSync(fullPath);
  return {
    folder,
    name: safeName,
    sizeBytes: stat.size,
    updatedAt: stat.mtime.toISOString(),
    url: `/studio-workspace/${folder}/${encodeURIComponent(safeName)}`,
    isText: true,
  };
}

export function saveBase64ToWorkspaceFolder(
  folder: WorkspaceFolderKey,
  filename: string,
  base64OrDataUrl: string
): WorkspaceFileEntry {
  ensureWorkspaceFolders();
  const { safeName, fullPath } = resolveSafeFilePath(folder, filename);
  const rawBase64 = base64OrDataUrl.includes(',')
    ? base64OrDataUrl.slice(base64OrDataUrl.indexOf(',') + 1)
    : base64OrDataUrl;
  const buf = Buffer.from(rawBase64, 'base64');
  fs.writeFileSync(fullPath, buf);
  const stat = fs.statSync(fullPath);
  return {
    folder,
    name: safeName,
    sizeBytes: stat.size,
    updatedAt: stat.mtime.toISOString(),
    url: `/studio-workspace/${folder}/${encodeURIComponent(safeName)}`,
    isText: false,
  };
}

export function readTextWorkspaceFile(folder: WorkspaceFolderKey, filename: string): string {
  const safeName = path.basename(filename);
  const folderDir = path.resolve(WORKSPACE_ROOT, folder);
  const fullPath = path.resolve(folderDir, safeName);
  if (!fullPath.startsWith(folderDir + path.sep) || !fs.existsSync(fullPath)) {
    throw new Error('Fichier introuvable.');
  }
  return fs.readFileSync(fullPath, 'utf-8');
}

export function moveOrCopyWorkspaceFile(options: {
  sourceFolder: WorkspaceFolderKey;
  targetFolder: WorkspaceFolderKey;
  filename: string;
  mode: 'move' | 'copy';
}): WorkspaceFileEntry {
  ensureWorkspaceFolders();
  const safeSourceName = path.basename(options.filename);
  const sourceDir = path.resolve(WORKSPACE_ROOT, options.sourceFolder);
  const sourcePath = path.resolve(sourceDir, safeSourceName);
  if (!sourcePath.startsWith(sourceDir + path.sep) || !fs.existsSync(sourcePath)) {
    throw new Error('Fichier source introuvable.');
  }
  const { safeName, fullPath: targetPath } = resolveSafeFilePath(
    options.targetFolder,
    safeSourceName
  );
  fs.copyFileSync(sourcePath, targetPath);
  if (options.mode === 'move' && sourcePath !== targetPath) {
    fs.unlinkSync(sourcePath);
  }
  const stat = fs.statSync(targetPath);
  const ext = path.extname(safeName).toLowerCase();
  return {
    folder: options.targetFolder,
    name: safeName,
    sizeBytes: stat.size,
    updatedAt: stat.mtime.toISOString(),
    url: `/studio-workspace/${options.targetFolder}/${encodeURIComponent(safeName)}`,
    isText: ['.txt', '.md', '.json', '.csv', '.srt', '.vtt'].includes(ext),
  };
}

export function deleteWorkspaceFile(folder: WorkspaceFolderKey, filename: string): boolean {
  const safeName = path.basename(filename);
  if (safeName.startsWith('.')) return false;
  const folderDir = path.resolve(WORKSPACE_ROOT, folder);
  const fullPath = path.resolve(folderDir, safeName);
  if (!fullPath.startsWith(folderDir + path.sep) || !fs.existsSync(fullPath)) return false;
  fs.unlinkSync(fullPath);
  return true;
}

export function buildWorkspaceExportBundle(targetFolder?: WorkspaceFolderKey): {
  app: string;
  exportedAt: string;
  rootPath: string;
  folders: Array<{
    key: WorkspaceFolderKey;
    label: string;
    fileCount: number;
    files: Array<{
      name: string;
      sizeBytes: number;
      updatedAt: string;
      url: string;
      isText: boolean;
      textContent?: string;
    }>;
  }>;
} {
  ensureWorkspaceFolders();
  const defs = targetFolder
    ? FOLDER_DEFS.filter((d) => d.key === targetFolder)
    : FOLDER_DEFS;

  return {
    app: APP_BRAND_NAME,
    exportedAt: new Date().toISOString(),
    rootPath: WORKSPACE_ROOT,
    folders: defs.map((def) => {
      const files = listWorkspaceFiles(def.key);
      return {
        key: def.key,
        label: def.label,
        fileCount: files.length,
        files: files.map((f) => {
          let textContent: string | undefined;
          if (f.isText && f.sizeBytes < 2 * 1024 * 1024) {
            try {
              textContent = readTextWorkspaceFile(def.key, f.name);
            } catch {
              // ignore
            }
          }
          return {
            name: f.name,
            sizeBytes: f.sizeBytes,
            updatedAt: f.updatedAt,
            url: f.url,
            isText: f.isText,
            ...(textContent !== undefined ? { textContent } : {}),
          };
        }),
      };
    }),
  };
}
