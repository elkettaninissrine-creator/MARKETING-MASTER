import fs from 'node:fs';
import path from 'node:path';
import {
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { jsPDF } from 'jspdf';
import {
  FULL_APP_BOOK_CHAPTERS,
  KEYBOARD_SHORTCUTS_SUMMARY,
  MODULE_MATRIX_SUMMARY,
} from '../src/utils/bookPdfAndVideoGenerator';

async function main() {
  console.log('[HEYDERN] Début de pré-génération des livrables de documentation...');

  const exportsDir = path.join(process.cwd(), 'studio-workspace', '06_exports');
  const videosDir = path.join(process.cwd(), 'studio-workspace', '02_videos');
  fs.mkdirSync(exportsDir, { recursive: true });
  fs.mkdirSync(videosDir, { recursive: true });

  // 1. Build Word (.DOCX) OpenXML Document
  console.log('[HEYDERN] Construction du document Word OpenXML (.docx)...');
  const children: Array<Paragraph | Table> = [
    new Paragraph({
      text: 'HEYDERN — AI Video, Streaming & Business Studio',
      heading: HeadingLevel.TITLE,
      spacing: { after: 120 },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: 'Documentation Officielle Complète & Manuel de Référence (12 Chapitres · 100 % des Options et Modules de la Suite)',
          bold: true,
          color: 'E11D64',
        }),
      ],
      spacing: { after: 200 },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: 'Web App PWA · Windows Desktop (.EXE) · Mobile Android (.APK) · Pont PC 8765 · Ollama qwen3:8b (E:\\) · FilmCraft-Lite · DaVinci Resolve 19 · Studio 3D · WA Sender Pro · Media Buying · Finance SMC · CMC & Crypto Bubbles',
          italics: true,
          color: '444444',
        }),
      ],
      spacing: { after: 300 },
    }),
    new Paragraph({
      text: 'Matrice Exhaustive des 14 Pôles et Modules de la Suite',
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 150, after: 150 },
    }),
  ];

  const tableRows = [
    new TableRow({
      children: ['Module / Pôle Fonctionnel', 'Capacités, Options & Rôle Métier', 'Connecteurs, Formats & Exports'].map(
        (hdr) =>
          new TableCell({
            shading: { fill: '140F12', type: ShadingType.CLEAR },
            width: { size: 33, type: WidthType.PERCENTAGE },
            children: [
              new Paragraph({
                children: [new TextRun({ text: hdr, bold: true, color: 'E7C796' })],
              }),
            ],
          })
      ),
    }),
    ...MODULE_MATRIX_SUMMARY.map(
      (m) =>
        new TableRow({
          children: [m.module, m.role, m.exportsApi].map(
            (cellText) =>
              new TableCell({
                borders: {
                  top: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
                  bottom: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
                  left: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
                  right: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
                },
                children: [new Paragraph({ text: cellText })],
              })
          ),
        })
    ),
  ];

  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: tableRows,
    })
  );

  for (const ch of FULL_APP_BOOK_CHAPTERS) {
    children.push(
      new Paragraph({
        text: ch.title,
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 320, after: 100 },
      }),
      new Paragraph({
        children: [
          new TextRun({
            text: `${ch.subtitle} — [${ch.badge}]`,
            bold: true,
            color: 'E11D64',
          }),
        ],
        spacing: { after: 140 },
      }),
      new Paragraph({
        text: `Écran et Repères : ${ch.screenTitle}`,
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 120, after: 80 },
      })
    );

    for (const c of ch.callouts) {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: `[Repère #${c.num}] ${c.label} : `, bold: true }),
            new TextRun({ text: c.detail }),
          ],
        })
      );
    }

    children.push(
      new Paragraph({
        text: 'Procédure Pas-à-Pas d’Utilisation',
        heading: HeadingLevel.HEADING_3,
        spacing: { before: 140, after: 80 },
      })
    );

    for (const step of ch.howToSteps) {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          text: step,
        })
      );
    }

    if (ch.narrationScript) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: 'Narration Vidéo Démo : ', bold: true, italics: true, color: '666666' }),
            new TextRun({ text: `« ${ch.narrationScript} »`, italics: true, color: '333333' }),
          ],
          spacing: { before: 80, after: 80 },
        })
      );
    }

    if (ch.command) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: 'Commande Terminal / Script : ', bold: true }),
            new TextRun({ text: ch.command, font: 'Courier New', color: '006600', bold: true }),
          ],
          spacing: { before: 60, after: 120 },
        })
      );
    }
  }

  children.push(
    new Paragraph({
      text: 'Raccourcis Clavier & Productivité Studio',
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 300, after: 100 },
    })
  );

  for (const sc of KEYBOARD_SHORTCUTS_SUMMARY) {
    children.push(
      new Paragraph({
        bullet: { level: 0 },
        children: [
          new TextRun({ text: `${sc.keys} : `, bold: true }),
          new TextRun({ text: `${sc.action} (Module : ${sc.module})` }),
        ],
      })
    );
  }

  const doc = new Document({
    creator: 'HEYDERN Studio Engine',
    title: 'HEYDERN — AI Video, Streaming & Business Studio — Manuel Officiel',
    description: 'Documentation exhaustive de 100% des options, modules et outils de la suite HEYDERN.',
    sections: [{ children }],
  });

  const docxBuffer = await Packer.toBuffer(doc);
  const docxPath = path.join(exportsDir, 'HEYDERN_DOCUMENTATION.docx');
  fs.writeFileSync(docxPath, docxBuffer);
  console.log(`[HEYDERN] OK -> Fichier Word sauvegardé : ${docxPath} (${docxBuffer.length} octets)`);

  // 1.b Build Full PDF Manual (HEYDERN_MANUEL_COMPLET.pdf)
  console.log('[HEYDERN] Construction du Manuel PDF vectoriel (14 pages)...');
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();

  // Page 1: Cover
  pdf.setFillColor(13, 11, 14);
  pdf.rect(0, 0, pageW, pageH, 'F');

  pdf.setFillColor(225, 29, 100);
  pdf.rect(0, 0, 10, pageH, 'F');
  pdf.rect(0, 0, pageW, 6, 'F');

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(36);
  pdf.setTextColor(255, 255, 255);
  pdf.text('HEYDERN', 26, 52);

  pdf.setFontSize(14);
  pdf.setTextColor(231, 199, 150);
  pdf.text('AI Video, Streaming & Business Studio', 26, 62);

  pdf.setFillColor(225, 29, 100);
  pdf.rect(26, 68, 60, 2, 'F');

  pdf.setFontSize(22);
  pdf.setTextColor(255, 255, 255);
  pdf.text('LIVRE-MANUEL & DOCUMENTATION', 26, 92);
  pdf.text('OFFICIELLE COMPLETE', 26, 102);

  pdf.setFontSize(11);
  pdf.setTextColor(200, 185, 193);
  pdf.text('Manuel de référence couvrant 100 % des fonctionnalités et options', 26, 115);
  pdf.text('Web App PWA · Windows (.EXE) Electron · Android (.APK) Capacitor', 26, 122);
  pdf.text('Pont PC 8765 · Ollama qwen3:8b (E:\\) · FilmCraft-Lite · DaVinci 19 · Studio 3D', 26, 129);

  // Summary box
  pdf.setFillColor(27, 20, 24);
  pdf.roundedRect(26, 142, pageW - 48, 88, 3, 3, 'F');
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  pdf.setTextColor(231, 199, 150);
  pdf.text('MODULES & POLES COUVERTS DANS CE MANUEL :', 34, 154);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.setTextColor(255, 255, 255);
  let covY = 164;
  const coverPoints = [
    '• 0. Catégories Créateurs & Connexion Comptes Multi-Utilisateurs (Firebase + Local)',
    '• 1-2. Copilote Maître Exécutif, 5 Scripts Viraux Simultanés & Clonage Vocal FR/Darija/EN',
    '• 3-4. Éditeur Rapide (Usine Lot 50x) & Éditeur Pro FilmCraft-Lite (Timeline 4 pistes, AE VFX)',
    '• 4. Blackmagic DaVinci Resolve Studio 19 (.FCPXML 1.10, LUTs) & Studio 3D Three.js PBR',
    '• 5. Studio Live WebRTC (Caméra PiP + Téléprompteur) & Hub Gaming OBS Studio 4455',
    '• 6. Émulateur Android 15 Tactile 9:16 & Pont Smartphone Réel ADB Wi-Fi / Scrcpy 60 FPS',
    '• 7. Hub Bureautique Word (.docx), Excel (.xlsx), Google Workspace & CRM Kanban',
    '• 8. WA Sender Pro (17 Outils WhatsApp) & Prospection Google Maps Places API (New)',
    '• 9. Media Buying Autonome (Meta/TikTok/Google), Trading SMC, CMC & Crypto Bubbles',
    '• 10. ClickUp Hybride, RH Salariés, Call Center ML Darija, Business OS, Sites & Cerveau ML',
    '• 11. Agents IA, marketingskills-main, Workflows n8n-master (5678) & Dev Copilot',
    '• 12. Télécommande Telegram/WA, Pont PC 8765, INSTALL_HEYDERN_PC.bat E:\\ & Build 3 Formats',
  ];
  coverPoints.forEach((pt) => {
    pdf.text(pt, 34, covY);
    covY += 5.8;
  });

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9);
  pdf.setTextColor(155, 137, 146);
  pdf.text('Édition Studio HEYDERN · Tous droits réservés · Production & Distribution 2026', 26, pageH - 18);

  const drawFooter = (pageNum: number) => {
    pdf.setFillColor(20, 15, 18);
    pdf.rect(0, pageH - 13, pageW, 13, 'F');
    pdf.setFillColor(225, 29, 100);
    pdf.rect(0, pageH - 13, pageW, 0.6, 'F');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(7.5);
    pdf.setTextColor(231, 199, 150);
    pdf.text('HEYDERN — AI Video, Streaming & Business Studio · Documentation Officielle', 14, pageH - 5);
    pdf.setTextColor(255, 255, 255);
    pdf.text(`Page ${pageNum}`, pageW - 24, pageH - 5);
  };

  // Page 2: Table of Contents & Matrix
  pdf.addPage();
  pdf.setFillColor(255, 255, 255);
  pdf.rect(0, 0, pageW, pageH, 'F');

  pdf.setFillColor(13, 11, 14);
  pdf.rect(0, 0, pageW, 28, 'F');
  pdf.setFillColor(225, 29, 100);
  pdf.rect(0, 28, pageW, 1.5, 'F');

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(14);
  pdf.setTextColor(255, 255, 255);
  pdf.text('TABLE DES MATIÈRES & RACCOURCIS CLAVIER', 15, 18);

  let py = 38;
  pdf.setFontSize(11);
  pdf.setTextColor(225, 29, 100);
  pdf.text('Sommaire des 12 Chapitres :', 15, py);
  py += 7;

  FULL_APP_BOOK_CHAPTERS.forEach((ch) => {
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.5);
    pdf.setTextColor(20, 15, 18);
    pdf.text(`Chapitre ${ch.number} : ${ch.title.slice(0, 58)}`, 15, py);
    pdf.setFont('helvetica', 'italic');
    pdf.setTextColor(120, 105, 115);
    pdf.text(`[${ch.badge}]`, pageW - 55, py);
    py += 5.2;
  });

  py += 6;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  pdf.setTextColor(225, 29, 100);
  pdf.text('Raccourcis Clavier Principaux :', 15, py);
  py += 7;

  KEYBOARD_SHORTCUTS_SUMMARY.forEach((sc) => {
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.5);
    pdf.setTextColor(225, 29, 100);
    pdf.text(sc.keys, 15, py);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(30, 25, 28);
    pdf.text(`: ${sc.action} (${sc.module})`, 48, py);
    py += 5.2;
  });

  drawFooter(2);

  // Pages 3-14: The 12 Chapters
  let pageNum = 3;
  for (const ch of FULL_APP_BOOK_CHAPTERS) {
    pdf.addPage();
    pdf.setFillColor(255, 255, 255);
    pdf.rect(0, 0, pageW, pageH, 'F');

    // Header band
    pdf.setFillColor(13, 11, 14);
    pdf.rect(0, 0, pageW, 26, 'F');
    pdf.setFillColor(225, 29, 100);
    pdf.rect(0, 26, pageW, 1.2, 'F');

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.5);
    pdf.setTextColor(231, 199, 150);
    pdf.text(`CHAPITRE ${ch.number} / ${FULL_APP_BOOK_CHAPTERS.length} · [${ch.badge}]`, 15, 9);

    pdf.setFontSize(12);
    pdf.setTextColor(255, 255, 255);
    pdf.text(ch.title.slice(0, 68), 15, 19);

    let cy = 34;
    pdf.setFont('helvetica', 'italic');
    pdf.setFontSize(9);
    pdf.setTextColor(90, 80, 88);
    const subL = pdf.splitTextToSize(ch.subtitle, pageW - 30);
    pdf.text(subL, 15, cy);
    cy += subL.length * 4.4 + 4;

    // Callout Box
    pdf.setFillColor(250, 246, 248);
    pdf.roundedRect(15, cy, pageW - 30, 52, 2, 2, 'F');
    pdf.setDrawColor(225, 29, 100);
    pdf.roundedRect(15, cy, pageW - 30, 52, 2, 2, 'S');

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9.5);
    pdf.setTextColor(225, 29, 100);
    pdf.text(`REPÈRES CLÉS ET OPTIONS · ${ch.screenTitle.slice(0, 55)} :`, 19, cy + 8);

    let ry = cy + 16;
    ch.callouts.forEach((c) => {
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(8.3);
      pdf.setTextColor(20, 15, 18);
      pdf.text(`[#${c.num}] ${c.label} :`, 19, ry);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(70, 60, 66);
      const detLines = pdf.splitTextToSize(c.detail, pageW - 100);
      pdf.text(detLines[0] || '', 78, ry);
      ry += 8;
    });
    cy += 58;

    // Steps
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10);
    pdf.setTextColor(20, 15, 18);
    pdf.text('INSTRUCTIONS D’UTILISATION PAS-À-PAS :', 15, cy);
    cy += 6;

    ch.howToSteps.forEach((st, idx) => {
      const lines = pdf.splitTextToSize(`${idx + 1}. ${st}`, pageW - 32);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8.8);
      pdf.setTextColor(35, 30, 34);
      pdf.text(lines, 18, cy);
      cy += lines.length * 4.4 + 2.5;
    });

    if (ch.narrationScript) {
      cy += 3;
      pdf.setFont('helvetica', 'bolditalic');
      pdf.setFontSize(8.2);
      pdf.setTextColor(160, 80, 110);
      const narLines = pdf.splitTextToSize(`Narration Vidéo : « ${ch.narrationScript} »`, pageW - 32);
      pdf.text(narLines, 18, cy);
      cy += narLines.length * 4.2 + 2;
    }

    if (ch.command && cy < pageH - 22) {
      pdf.setFillColor(20, 15, 18);
      pdf.roundedRect(15, cy + 2, pageW - 30, 10, 1.5, 1.5, 'F');
      pdf.setFont('courier', 'bold');
      pdf.setFontSize(8.5);
      pdf.setTextColor(110, 231, 183);
      pdf.text(`$ ${ch.command}`, 19, cy + 8.5);
    }

    drawFooter(pageNum);
    pageNum += 1;
  }

  const pdfBuffer = Buffer.from(pdf.output('arraybuffer'));
  const pdfPath = path.join(exportsDir, 'HEYDERN_MANUEL_COMPLET.pdf');
  fs.writeFileSync(pdfPath, pdfBuffer);
  console.log(`[HEYDERN] OK -> Fichier PDF sauvegardé : ${pdfPath} (${pdfBuffer.length} octets)`);

  // 2. Build Markdown Documentation README_HEYDERN_COMPLET.md
  console.log('[HEYDERN] Construction du fichier Markdown complet...');
  const mdLines: string[] = [
    '# HEYDERN — Manuel Officiel & Documentation Complète de la Suite',
    '',
    '> **Suite Tout-en-Un 100 % opérationnelle : Comptes Multi-Utilisateurs (Firebase + Local), 5 Catégories Métier, Copilote IA Multi-Rôles, 5 Scripts Viraux Simultanés (Hooks 0-3s, Clonage Vocal FR/Darija/EN), Éditeur Rapide Lot Illimité, Éditeur Pro FilmCraft-Lite (`E:\\FilmCraft-Lite`), DaVinci Resolve Studio 19 (Cut, Color, Deliver, FCPXML 1.10, LUTs .cube), Studio 3D Three.js WebGL PBR & Script Blender 4.3 Python, Studio Live Streaming WebRTC PiP & Téléprompteur IA, Hub Gaming 16 Plateformes & obs-studio-master (WebSocket 4455), Émulateur Android 15 Tactile 9:16 & Pont Smartphone sans fil (ADB Wi-Fi, Scrcpy 60 FPS, sync 02_videos/), Hub Bureautique Word (.docx) & Excel (.xlsx) + Google Workspace OAuth2 (Drive, Docs, Sheets), Pipeline CRM Commercial Kanban 5 colonnes & Devis .docx 1-clic, WA Sender Pro (17 outils WhatsApp complets, envoi multimédia vidéo/audio/photos/PDF) + Prospection Google Maps Places API (New), Pilote Publicitaire Media Buying Autonome (Meta Ads CBO/ABO, TikTok Spark Ads, Google Ads 9:16, Auto-Stop Loss CPA), Veille Marché Gemini Google Search Grounding temps réel, Terminal Finance & Trading Quant SMC (Order Blocks, Risk/Reward 1:2.8, journal XLSX, Binance Spot & Futures, MT5, TradingView), CoinMarketCap Pro & Crypto Bubbles 2.5D physiques, ClickUp Clone Hybride Humains + Agents IA, RH Salariés & Contrats, Call Center ML Darija/FR/EN, Business OS Trésorerie & Facturation, Générateur de Landing Pages, Cerveau ML adaptatif (`personal_ml_memory.json`), Super-Agents IA, Bibliothèque de Skills (marketingskills-main 24+ playbooks), Monorepo n8n-master (Port 5678, Custom Node `HeydernMaster.node.ts`), Dev Studio Copilot, Télécommande Vocale Telegram/WhatsApp, Pont PC 8765, Installateur 1-Clic `INSTALL_HEYDERN_PC.bat` sur disque `E:\\` (Ollama qwen3:8b local sans Docker), 16 FreeLLM + API UNI, Audit E2E 7 Missions et Kit de Livraison 3 Plateformes (Web PWA, Windows `.EXE` Electron, Android `.APK` Capacitor).**',
    '',
    '---',
    '',
    '## Sommaire Général',
    '',
    ...FULL_APP_BOOK_CHAPTERS.map((c) => `- **${c.title}** — *[${c.badge}]*`),
    '- **Matrice des 14 Pôles et Modules de la Suite**',
    '- **Raccourcis Clavier & Guide Rapide**',
    '',
    '---',
    '',
    '## Matrice Complète des Modules & API',
    '',
    '| Pôle / Module | Capacités & Rôle Métier | Connecteurs / API / Exports |',
    '|---|---|---|',
    ...MODULE_MATRIX_SUMMARY.map((m) => `| **${m.module}** | ${m.role} | \`${m.exportsApi}\` |`),
    '',
    '---',
    '',
  ];

  for (const ch of FULL_APP_BOOK_CHAPTERS) {
    mdLines.push(`## ${ch.title}`);
    mdLines.push(`> **${ch.subtitle}** (\`${ch.badge}\`)`);
    mdLines.push('');
    mdLines.push(`### Écran & Repères Clés : ${ch.screenTitle}`);
    for (const c of ch.callouts) {
      mdLines.push(`- **[Repère #${c.num}] ${c.label}** : ${c.detail}`);
    }
    mdLines.push('');
    mdLines.push('### Guide d’Utilisation Pas-à-Pas');
    ch.howToSteps.forEach((st, idx) => mdLines.push(`${idx + 1}. ${st}`));
    if (ch.narrationScript) {
      mdLines.push('');
      mdLines.push(`> 🎙️ *Narration Vidéo Démo :* « ${ch.narrationScript} »`);
    }
    if (ch.command) {
      mdLines.push('');
      mdLines.push('```bash');
      mdLines.push(ch.command);
      mdLines.push('```');
    }
    mdLines.push('');
    mdLines.push('---');
    mdLines.push('');
  }

  mdLines.push('## Raccourcis Clavier du Studio');
  mdLines.push('');
  mdLines.push('| Touche | Action Réalisée | Module |');
  mdLines.push('|---|---|---|');
  KEYBOARD_SHORTCUTS_SUMMARY.forEach((sc) =>
    mdLines.push(`| \`${sc.keys}\` | ${sc.action} | ${sc.module} |`)
  );
  mdLines.push('');
  mdLines.push('## Démarrage Rapide & Packaging 3 Plateformes');
  mdLines.push('```bash');
  mdLines.push('# 1. Lancer le serveur local (Port 3000)');
  mdLines.push('npm install && npm run dev');
  mdLines.push('');
  mdLines.push('# 2. Installer les outils PC Windows sur E:\\ (Pont 8765 + Ollama qwen3:8b)');
  mdLines.push('INSTALL_HEYDERN_PC.bat');
  mdLines.push('');
  mdLines.push('# 3. Compiler les 3 versions Web PWA + Windows .EXE + Android .APK');
  mdLines.push('BUILD_ALL_3_PLATFORMS.bat');
  mdLines.push('```');

  const fullMd = mdLines.join('\n');
  const readmeMdPath = path.join(process.cwd(), 'README_HEYDERN_COMPLET.md');
  fs.writeFileSync(readmeMdPath, fullMd, 'utf-8');
  fs.writeFileSync(path.join(exportsDir, 'README_HEYDERN_COMPLET.md'), fullMd, 'utf-8');
  console.log(`[HEYDERN] OK -> Fichier README_HEYDERN_COMPLET.md sauvegardé (${fullMd.length} caractères)`);

  // 3. Write Video Demonstration descriptor in 02_videos/
  const videoGuidePath = path.join(videosDir, 'README_VIDEO_DEMO_1080P.txt');
  const videoGuide = [
    '====================================================================',
    'HEYDERN — AI Video, Streaming & Business Studio',
    'GUIDE DE LA VIDEO DEMO COMPLETE 1080P (12 CHAPITRES · 100% DES OPTIONS)',
    '====================================================================',
    '',
    'La vidéo démonstrative 1080p Full HD (1920x1080) avec animation de chaque',
    'écran, carrousel des 12 chapitres, bande sonore chimes et narration vocale',
    'automatique peut être :',
    '',
    '1. Générée et visionnée en direct dans le lecteur de l’application via le',
    '   bouton « Documentation & Vidéo » > Onglet « Vidéo Démo 1080p ».',
    '2. Téléchargée au format WebM / MP4 directement sous le nom :',
    '   studio-workspace/02_videos/HEYDERN_DEMO_COMPLETE.webm',
    '',
    'Contenu des 12 chapitres présentés dans la vidéo :',
    ...FULL_APP_BOOK_CHAPTERS.map((c) => `  - Chapitre ${c.number} : ${c.title}`),
    '',
    'Fichiers de documentation associés disponibles :',
    '  - studio-workspace/06_exports/HEYDERN_DOCUMENTATION.docx (Word Officiel)',
    '  - studio-workspace/06_exports/HEYDERN_MANUEL_COMPLET.pdf (Manuel Illustré)',
    '  - README_HEYDERN_COMPLET.md (Documentation Markdown Complète)',
  ].join('\r\n');
  fs.writeFileSync(videoGuidePath, videoGuide, 'utf-8');
  console.log(`[HEYDERN] OK -> Guide vidéo sauvegardé : ${videoGuidePath}`);

  console.log('[HEYDERN] Pré-génération terminée avec succès.');
}

void main().catch((err) => {
  console.error('[HEYDERN] Erreur pré-génération:', err);
  process.exit(1);
});
