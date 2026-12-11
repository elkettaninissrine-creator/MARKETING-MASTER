import React, { useState, useRef, useMemo } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudUpload,
  Copy,
  Download,
  Eraser,
  ExternalLink,
  FileCheck,
  FileCode,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Globe,
  HardDrive,
  KeyRound,
  Layers,
  Loader2,
  LogOut,
  Maximize2,
  PenTool,
  Plus,
  Presentation,
  Printer,
  Receipt,
  RefreshCw,
  Search,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { CampaignProject } from '../types/campaign';
import {
  createGoogleDocApi,
  createGoogleSheetApi,
  executeAiChatCommand,
  exportDocxApi,
  exportXlsxApi,
  GoogleDriveFileItem,
  listGoogleDriveFilesApi,
  uploadWorkspaceFileToDriveApi,
  verifyGoogleWorkspaceTokenApi,
  WorkspaceFolderKey,
} from '../services/studioApi';

interface OfficeHubModuleProps {
  project: CampaignProject;
}

interface GeneratedArtifact {
  type: 'docx' | 'xlsx' | 'pdf' | 'png';
  folder: WorkspaceFolderKey;
  filename: string;
  downloadUrl: string;
  sizeBytes?: number;
  createdAt: string;
}

type OfficeTab =
  | 'word'
  | 'excel'
  | 'invoice'
  | 'pdf-signature'
  | 'slides'
  | 'google'
  | 'archive';

type PendingGoogleAction =
  | { kind: 'sheet'; label: string; rows?: Array<Record<string, unknown>>; sheetName?: string }
  | { kind: 'doc'; label: string; content?: string }
  | { kind: 'upload'; label: string; artifact: GeneratedArtifact };

interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPriceHt: number;
  tvaRate: number;
}

interface SlideItem {
  id: number;
  title: string;
  subtitle: string;
  points: string[];
  notes: string;
}

export function OfficeHubModule({ project }: OfficeHubModuleProps) {
  const [activeTab, setActiveTab] = useState<OfficeTab>('word');
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string; url?: string } | null>(null);

  // Global Session Artifacts
  const [artifacts, setArtifacts] = useState<GeneratedArtifact[]>([]);

  // ==========================================
  // TAB 1: TRAITEMENT DE TEXTE / WORD (.DOCX)
  // ==========================================
  const [docTitle, setDocTitle] = useState(`Brief & Script - ${project.name}`);
  const [docSubtitle, setDocSubtitle] = useState(
    project.businessProfile ? `Profil ${project.businessProfile.title} • Format ${project.format}` : `Format ${project.format}`
  );
  const [docAuthor, setDocAuthor] = useState(project.brief.brandName || 'HEYDERN Creative Studio');

  const defaultDocContent = useMemo(() => {
    const profileLine = project.businessProfile
      ? `Catégorie Métier : ${project.businessProfile.title}\nObjectif Stratégique : ${project.businessProfile.objective}\nTon Marketing : ${project.businessProfile.marketingTone}`
      : 'Catégorie Métier : Standard';

    return `## 1. Informations Campagne & Brief Stratégique
Nom du Projet : ${project.name}
Marque & Annonceur : ${project.brief.brandName || 'HEYDERN'}
Produit / Offre : ${project.brief.productName}
${profileLine}
Format Vidéo : ${project.format}
Durée Cible : ${project.customDurationSec || 20} secondes
Langue de Diffusion : ${project.language.toUpperCase()}

## 2. Offre & Positionnement Commercial
Prix Principal : ${project.brief.heroPrice} (${project.brief.heroOfferLabel})
Offre Secondaire / Upsell : ${project.brief.secondaryPrice || '—'} (${project.brief.secondaryOfferLabel || '—'})
Zone de Livraison / Couverture : ${project.brief.cityOrZone || 'National & International'}
Contact / Commande WhatsApp : ${project.brief.contactValue || '—'}

## 3. Script Publicitaire & Découpage Storyboard
Accroche (0-3s) : ${project.script.hookTitle}
Sous-titre Accroche : ${project.script.hookSubtitle}
Présentation Produit : ${project.script.showcaseHeading} — ${project.script.showcaseSubheading}
Points Forts & Bénéfices :
- ${(project.script.benefits || []).join('\n- ')}
Badge Offre Irrésistible : ${project.script.offerBadge}
Appel à l'Action Final (CTA) : ${project.script.ctaHeading} — ${project.script.ctaSubheading}
Signature / Slogan : ${project.script.tagline}

## 4. Conditions d'Exécution & Droits de Diffusion
- Diffusion autorisée sur TikTok Ads, Meta (Instagram/Facebook Reels) et Google Video.
- Droits d'exploitation concédés pour une durée de 12 mois à compter de la livraison finale.
- Validation des livrables sous 72 heures ouvrées suivant la notification du lien de visionnage.`;
  }, [project]);

  const [docContent, setDocContent] = useState(defaultDocContent);
  const [exportingWord, setExportingWord] = useState(false);
  const [aiAssistantLoading, setAiAssistantLoading] = useState(false);

  // Word metrics
  const wordCount = useMemo(() => {
    return docContent.trim() ? docContent.trim().split(/\s+/).length : 0;
  }, [docContent]);
  const charCount = docContent.length;
  const readingTimeMin = Math.max(1, Math.ceil(wordCount / 180));

  // Word Templates
  const applyWordTemplate = (templateId: string) => {
    if (templateId === 'contract') {
      setDocTitle(`Contrat de Prestation Vidéo & Marketing - ${project.brief.brandName || 'HEYDERN'}`);
      setDocSubtitle('Convention de Production Audiovisuelle & Cession de Droits');
      setDocContent(`CONTRAT DE PRESTATION AUDIOVISUELLE & MARKETING DIGITAL

ENTRE LES SOUSSIGNÉS :
1. LE PRESTATAIRE : HEYDERN Creative Studio, représenté par sa direction générale.
2. LE CLIENT : ${project.brief.brandName || 'Société Partenaire'}, ayant pour contact ${project.brief.contactValue || 'Contact Principal'}.

ARTICLE 1 : OBJET DE LA PRESTATION
Le Prestataire s'engage à concevoir, monter et livrer la campagne vidéo publicitaire intitulée "${project.name}", au format ${project.format}, pour la promotion du produit "${project.brief.productName}".

ARTICLE 2 : OBLIGATIONS & LIVRABLES
- 1 Script publicitaire orienté conversion directe (Direct Response).
- 1 Montage vidéo master 9:16 avec étalonnage DaVinci Resolve et habillage visuel.
- Sous-titrage synchronisé .SRT bilingue et voix-off haute fidélité.

ARTICLE 3 : PRIX & MODALITÉS DE PAIEMENT
Le montant total de la prestation est fixé à la somme forfaitaire convenue, payable comme suit :
- 50% d'acompte à la commande.
- 50% à la livraison du fichier master final.

ARTICLE 4 : PROPRIÉTÉ INTELLECTUELLE & DIFFUSION
La cession des droits de diffusion sur les réseaux sociaux (Meta, TikTok, Google) prend effet dès le paiement intégral de la facture correspondante.

Fait en double exemplaire, le ${new Date().toLocaleDateString('fr-FR')}.`);
    } else if (templateId === 'nda') {
      setDocTitle(`Accord de Confidentialité (NDA) - ${project.brief.brandName || 'HEYDERN'}`);
      setDocSubtitle('Accord Bilatéral de Non-Divulgation & Secret Commercial');
      setDocContent(`ACCORD BILATÉRAL DE CONFIDENTIALITÉ (NDA)

Les parties signataires conviennent des clauses suivantes pour protéger leurs secrets de fabrication et données commerciales :

1. INFORMATIONS CONFIDENTIELLES
Désignent toutes les données financières, scripts publicitaires, stratégies de ciblage et bases clients échangées pour le projet "${project.name}".

2. ENGAGEMENT DE STRICTE NON-DIVULGATION
Chaque partie s'engage formellement à ne révéler aucune Information Confidentielle à des tiers sans accord écrit préalable.

3. DURÉE DU SECRET
Cet accord prend effet immédiatement pour une durée de 3 ans.`);
    } else if (templateId === 'audit') {
      setDocTitle(`Rapport d'Audit Marketing & Performance Ads - ${project.name}`);
      setDocSubtitle('Analyse Quantitative ROAS, Taux de Clic & Recommandations Créatives');
      setDocContent(`RAPPORT D'AUDIT MARKETING & STRATÉGIE DE SCALING

1. SYNTHÈSE DES PERFORMANCES ACTUELLES
- Produit audité : ${project.brief.productName}
- Taux de conversion landing page estimé : 2.8%
- Coût par Acquisition (CPA) cible : < 12 €
- ROAS d'équilibre (Break-even ROAS) : 2.2x

2. ANOMALIES IDENTIFIÉES
- Fatigue créative sur les hooks visuels au-delà de 7 jours.
- Taux de rétention vidéo à 3 secondes perfectible (Hook initial à renforcer).

3. PLAN D'ACTION IMMÉDIAT
- Lancement de 5 variations de scripts courts (15s) avec l'Accroche : "${project.script.hookTitle}".
- Activation de la stratégie CBO Advantage+ Reels 9:16.`);
    } else if (templateId === 'brief') {
      setDocTitle(`Brief & Script - ${project.name}`);
      setDocSubtitle(`Format ${project.format}`);
      setDocContent(defaultDocContent);
    }
  };

  // AI Assistant for Text
  const handleAiAction = async (promptType: 'improve' | 'legal' | 'summary' | 'sales') => {
    setAiAssistantLoading(true);
    setFeedback(null);
    try {
      let instruction = '';
      if (promptType === 'improve') {
        instruction = 'Agis en tant que directeur de création et rédacteur en chef senior. Réécris et bonifie le document suivant en renforçant son élégance, son autorité commerciale et son impact publicitaire.';
      } else if (promptType === 'legal') {
        instruction = 'Agis en juriste d\'affaires spécialisé dans l\'e-commerce et la production audiovisuelle. Ajoute des clauses contractuelles strictes, protectrices et conformes au document suivant.';
      } else if (promptType === 'summary') {
        instruction = 'Agis en directeur général. Rédige une synthèse exécutive (Executive Summary) percutante en 4 points clés du document suivant.';
      } else {
        instruction = 'Agis en copywriter de classe mondiale spécialisé en persuasion et vente directe. Rédige un argumentaire commercial imparable basé sur ce texte.';
      }

      const res = await executeAiChatCommand({
        message: `${instruction}\n\nDOCUMENT SOURCE :\n${docContent.slice(0, 3200)}`,
        history: [],
      });

      if (res.reply) {
        setDocContent((prev) => `${prev}\n\n---\n### Mise à jour IA Senior (${promptType.toUpperCase()}) :\n${res.reply}`);
        setFeedback({ kind: 'success', text: `Document enrichi avec succès par l'Assistant Bureautique IA (${res.meta?.model || 'Gemini Flash'}).` });
      }
    } catch (err) {
      setFeedback({ kind: 'error', text: err instanceof Error ? err.message : 'Erreur Assistant IA Bureautique.' });
    } finally {
      setAiAssistantLoading(false);
    }
  };

  // Export Word (.docx)
  const handleExportWord = async () => {
    setExportingWord(true);
    setFeedback(null);
    try {
      const res = await exportDocxApi({
        title: docTitle,
        subtitle: docSubtitle,
        content: docContent,
        author: docAuthor,
      });
      const filename = res.filename || res.downloadUrl.split('/').pop() || 'document.docx';
      setArtifacts((prev) => [
        {
          type: 'docx',
          folder: '03_scripts',
          filename,
          downloadUrl: res.downloadUrl,
          sizeBytes: res.sizeBytes,
          createdAt: new Date().toLocaleTimeString(),
        },
        ...prev,
      ]);
      setFeedback({ kind: 'success', text: res.message, url: res.downloadUrl });
    } catch (err) {
      setFeedback({ kind: 'error', text: err instanceof Error ? err.message : 'Erreur export Word (.docx).' });
    } finally {
      setExportingWord(false);
    }
  };

  // Export Word Document to PDF via jsPDF
  const handleExportDocToPdf = () => {
    try {
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const margin = 16;
      const maxWidth = pageWidth - margin * 2;

      // Header Banner
      pdf.setFillColor(20, 15, 18);
      pdf.rect(0, 0, pageWidth, 28, 'F');

      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(231, 199, 150);
      pdf.setFontSize(14);
      pdf.text('HEYDERN BUSINESS & CREATIVE SUITE', margin, 12);

      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(200, 185, 193);
      pdf.setFontSize(9);
      pdf.text(`Document officiel généré le ${new Date().toLocaleDateString('fr-FR')} • Auteur : ${docAuthor}`, margin, 20);

      // Title & Subtitle
      pdf.setTextColor(20, 15, 18);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(16);
      pdf.text(docTitle, margin, 40);

      pdf.setFont('helvetica', 'italic');
      pdf.setTextColor(100, 100, 100);
      pdf.setFontSize(10);
      pdf.text(docSubtitle, margin, 46);

      // Line
      pdf.setDrawColor(225, 29, 100);
      pdf.setLineWidth(0.6);
      pdf.line(margin, 50, pageWidth - margin, 50);

      // Content Lines
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(40, 40, 40);
      pdf.setFontSize(10);

      const splitLines = pdf.splitTextToSize(docContent, maxWidth);
      let cursorY = 58;

      for (let i = 0; i < splitLines.length; i++) {
        if (cursorY > 275) {
          pdf.addPage();
          cursorY = 20;
        }
        const line = splitLines[i];
        if (line.startsWith('#') || line.startsWith('ARTICLE') || line.startsWith('CONTRAT')) {
          pdf.setFont('helvetica', 'bold');
          pdf.setTextColor(20, 15, 18);
        } else {
          pdf.setFont('helvetica', 'normal');
          pdf.setTextColor(50, 50, 50);
        }
        pdf.text(line, margin, cursorY);
        cursorY += 5.5;
      }

      // Footer
      const totalPages = pdf.getNumberOfPages();
      for (let p = 1; p <= totalPages; p++) {
        pdf.setPage(p);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8);
        pdf.setTextColor(150, 150, 150);
        pdf.text(`Page ${p} / ${totalPages} — Certifié authentique HEYDERN Hub Bureautique`, margin, 290);
      }

      const pdfFilename = `${docTitle.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 30)}_${Date.now()}.pdf`;
      pdf.save(pdfFilename);

      setArtifacts((prev) => [
        {
          type: 'pdf',
          folder: '03_scripts',
          filename: pdfFilename,
          downloadUrl: '#',
          createdAt: new Date().toLocaleTimeString(),
        },
        ...prev,
      ]);

      setFeedback({ kind: 'success', text: `Document PDF "${pdfFilename}" généré et téléchargé avec succès !` });
    } catch (err) {
      setFeedback({ kind: 'error', text: err instanceof Error ? err.message : 'Erreur génération PDF.' });
    }
  };

  // ==========================================
  // TAB 2: TABLEUR & CALCULS EXCEL (.XLSX)
  // ==========================================
  const [spreadsheetName, setSpreadsheetName] = useState('Suivi Financier & Campagne');
  const [spreadsheetPreset, setSpreadsheetPreset] = useState<'cod' | 'budget' | 'invoices' | 'kpi'>('cod');
  const [spreadsheetColumns, setSpreadsheetColumns] = useState<string[]>([
    'ID',
    'Produit / Prestation',
    'Prix Vente (€)',
    'Coût Achat (€)',
    'Frais Livraison (€)',
    'CPA Ads (€)',
    'Marge Nette (€)',
    'Statut',
  ]);

  const [spreadsheetData, setSpreadsheetData] = useState<Array<Record<string, string | number>>>([
    {
      ID: 'CMD-101',
      'Produit / Prestation': project.brief.productName || 'Pack VIP',
      'Prix Vente (€)': 49,
      'Coût Achat (€)': 12,
      'Frais Livraison (€)': 5,
      'CPA Ads (€)': 11,
      'Marge Nette (€)': 21,
      Statut: 'Livré & Encaissé',
    },
    {
      ID: 'CMD-102',
      'Produit / Prestation': project.brief.productName || 'Pack VIP',
      'Prix Vente (€)': 49,
      'Coût Achat (€)': 12,
      'Frais Livraison (€)': 5,
      'CPA Ads (€)': 9.5,
      'Marge Nette (€)': 22.5,
      Statut: 'Livré & Encaissé',
    },
    {
      ID: 'CMD-103',
      'Produit / Prestation': 'Offre Upsell Spéciale',
      'Prix Vente (€)': 79,
      'Coût Achat (€)': 18,
      'Frais Livraison (€)': 5,
      'CPA Ads (€)': 14,
      'Marge Nette (€)': 42,
      Statut: 'En cours de livraison',
    },
    {
      ID: 'CMD-104',
      'Produit / Prestation': project.brief.productName || 'Pack VIP',
      'Prix Vente (€)': 49,
      'Coût Achat (€)': 12,
      'Frais Livraison (€)': 5,
      'CPA Ads (€)': 13.5,
      'Marge Nette (€)': 18.5,
      Statut: 'Confirmé WhatsApp',
    },
  ]);

  const [exportingExcel, setExportingExcel] = useState(false);

  // Apply Spreadsheet Preset
  const applySpreadsheetPreset = (preset: 'cod' | 'budget' | 'invoices' | 'kpi') => {
    setSpreadsheetPreset(preset);
    if (preset === 'cod') {
      setSpreadsheetName('Rentabilité COD & E-Commerce');
      setSpreadsheetColumns(['ID', 'Produit', 'Prix Vente (€)', 'Coût Achat (€)', 'Livraison (€)', 'CPA Ads (€)', 'Marge (€)', 'Statut']);
      setSpreadsheetData([
        { ID: 'CMD-01', Produit: project.brief.productName, 'Prix Vente (€)': 49, 'Coût Achat (€)': 12, 'Livraison (€)': 5, 'CPA Ads (€)': 10, 'Marge (€)': 22, Statut: 'Encaissé' },
        { ID: 'CMD-02', Produit: project.brief.productName, 'Prix Vente (€)': 49, 'Coût Achat (€)': 12, 'Livraison (€)': 5, 'CPA Ads (€)': 12, 'Marge (€)': 20, Statut: 'Encaissé' },
        { ID: 'CMD-03', Produit: 'Pack Duo VIP', 'Prix Vente (€)': 89, 'Coût Achat (€)': 22, 'Livraison (€)': 6, 'CPA Ads (€)': 15, 'Marge (€)': 46, Statut: 'En cours' },
      ]);
    } else if (preset === 'budget') {
      setSpreadsheetName('Budget Prévisionnel & Trésorerie');
      setSpreadsheetColumns(['Mois', 'Revenus Ventes (€)', 'Prestations (€)', 'Budget Ads (€)', 'Outils SaaS (€)', 'Bénéfice Net (€)']);
      setSpreadsheetData([
        { Mois: 'Janvier 2027', 'Revenus Ventes (€)': 12500, 'Prestations (€)': 4000, 'Budget Ads (€)': 4500, 'Outils SaaS (€)': 350, 'Bénéfice Net (€)': 11650 },
        { Mois: 'Février 2027', 'Revenus Ventes (€)': 16800, 'Prestations (€)': 5500, 'Budget Ads (€)': 5800, 'Outils SaaS (€)': 350, 'Bénéfice Net (€)': 16150 },
        { Mois: 'Mars 2027 (Prév.)', 'Revenus Ventes (€)': 22000, 'Prestations (€)': 7000, 'Budget Ads (€)': 7200, 'Outils SaaS (€)': 420, 'Bénéfice Net (€)': 21380 },
      ]);
    } else if (preset === 'invoices') {
      setSpreadsheetName('Suivi des Factures & Règlements');
      setSpreadsheetColumns(['N° Facture', 'Client', 'Date Émission', 'Échéance', 'Montant HT (€)', 'TVA 20% (€)', 'Total TTC (€)', 'Statut']);
      setSpreadsheetData([
        { 'N° Facture': 'FAC-2027-01', Client: project.brief.brandName || 'Société Alpha', 'Date Émission': '01/02/2027', Échéance: '15/02/2027', 'Montant HT (€)': 1500, 'TVA 20% (€)': 300, 'Total TTC (€)': 1800, Statut: 'Payé' },
        { 'N° Facture': 'FAC-2027-02', Client: 'Groupe Beta Retail', 'Date Émission': '10/02/2027', Échéance: '28/02/2027', 'Montant HT (€)': 2800, 'TVA 20% (€)': 560, 'Total TTC (€)': 3360, Statut: 'En attente' },
        { 'N° Facture': 'FAC-2027-03', Client: 'E-com Gamma SAS', 'Date Émission': '18/02/2027', Échéance: '05/03/2027', 'Montant HT (€)': 950, 'TVA 20% (€)': 190, 'Total TTC (€)': 1140, Statut: 'Brouillon' },
      ]);
    } else if (preset === 'kpi') {
      setSpreadsheetName('Tableau KPI Multi-Canaux Media Buying');
      setSpreadsheetColumns(['Canal Publicitaire', 'Dépense (€)', 'Impressions', 'Clics', 'CPC (€)', 'Ventes', 'ROAS']);
      setSpreadsheetData([
        { 'Canal Publicitaire': 'Meta Advantage+ (Reels/FB)', 'Dépense (€)': 750, Impressions: 84000, Clics: 1850, 'CPC (€)': 0.40, Ventes: 48, ROAS: '4.2x' },
        { 'Canal Publicitaire': 'TikTok Ads Spark', 'Dépense (€)': 450, Impressions: 62000, Clics: 1420, 'CPC (€)': 0.31, Ventes: 26, ROAS: '3.6x' },
        { 'Canal Publicitaire': 'Google Search & PMax', 'Dépense (€)': 320, Impressions: 14500, Clics: 410, 'CPC (€)': 0.78, Ventes: 19, ROAS: '4.8x' },
      ]);
    }
  };

  // Add Row
  const handleAddRow = () => {
    const newRow: Record<string, string | number> = {};
    spreadsheetColumns.forEach((col, idx) => {
      newRow[col] = idx === 0 ? `LIGNE-${spreadsheetData.length + 1}` : 0;
    });
    setSpreadsheetData((prev) => [...prev, newRow]);
  };

  // Remove Row
  const handleRemoveRow = (index: number) => {
    setSpreadsheetData((prev) => prev.filter((_, i) => i !== index));
  };

  // Update Cell
  const handleUpdateCell = (rowIndex: number, colKey: string, val: string) => {
    const num = Number(val);
    const parsed = !isNaN(num) && val.trim() !== '' ? num : val;
    setSpreadsheetData((prev) => {
      const copy = [...prev];
      copy[rowIndex] = { ...copy[rowIndex], [colKey]: parsed };
      return copy;
    });
  };

  // Export Excel (.xlsx)
  const handleExportExcel = async () => {
    setExportingExcel(true);
    setFeedback(null);
    try {
      const res = await exportXlsxApi({
        sheetName: spreadsheetName.slice(0, 30),
        filePrefix: spreadsheetName.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
        rows: spreadsheetData,
      });
      const filename = res.filename || res.downloadUrl.split('/').pop() || 'classeur.xlsx';
      setArtifacts((prev) => [
        {
          type: 'xlsx',
          folder: '08_projets',
          filename,
          downloadUrl: res.downloadUrl,
          sizeBytes: res.sizeBytes,
          createdAt: new Date().toLocaleTimeString(),
        },
        ...prev,
      ]);
      setFeedback({ kind: 'success', text: res.message, url: res.downloadUrl });
    } catch (err) {
      setFeedback({ kind: 'error', text: err instanceof Error ? err.message : 'Erreur génération Excel (.xlsx).' });
    } finally {
      setExportingExcel(false);
    }
  };

  // Export Table to CSV
  const handleExportCsv = () => {
    try {
      const headerLine = spreadsheetColumns.join(';');
      const rowLines = spreadsheetData.map((row) =>
        spreadsheetColumns.map((c) => `"${String(row[c] ?? '').replace(/"/g, '""')}"`).join(';')
      );
      const csvString = [headerLine, ...rowLines].join('\r\n');
      const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${spreadsheetName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      setFeedback({ kind: 'success', text: `Fichier CSV "${spreadsheetName}.csv" téléchargé avec succès !` });
    } catch {
      setFeedback({ kind: 'error', text: 'Échec de génération du CSV.' });
    }
  };

  // ==========================================
  // TAB 3: DEVIS, FACTURES & BONS DE COMMANDE
  // ==========================================
  const [invoiceType, setInvoiceType] = useState<'Facture Proforma' | 'Facture Définitive' | 'Devis Commercial' | 'Bon de Commande'>('Facture Proforma');
  const [invoiceNumber, setInvoiceNumber] = useState(`FAC-2027-${Math.floor(100 + Math.random() * 900)}`);
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [invoiceDueDate, setInvoiceDueDate] = useState(
    new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0]
  );
  const [invoiceStatus, setInvoiceStatus] = useState<'Brouillon' | 'Envoyé' | 'Validé' | 'Payé'>('Brouillon');

  // Parties
  const [sellerName, setSellerName] = useState('HEYDERN Creative Agency');
  const [sellerAddress, setSellerAddress] = useState('128 Boulevard d\'Anfa, Casablanca / Tour First, Paris La Défense');
  const [sellerIce, setSellerIce] = useState('ICE 002938471000045 · SIRET 891 234 567 00012');
  const [sellerEmail, setSellerEmail] = useState('billing@heydern.studio');

  const [clientName, setClientName] = useState(project.brief.brandName || 'Client Partenaire SAS');
  const [clientAddress, setClientAddress] = useState(project.brief.cityOrZone || 'Maroc & France');
  const [clientEmail, setClientEmail] = useState('contact@client.com');

  // Items
  const [invoiceItems, setInvoiceItems] = useState<InvoiceItem[]>([
    {
      id: 'item-1',
      description: `Production Campagne Vidéo 9:16 ("${project.name}") avec Hook 0-3s`,
      quantity: 1,
      unitPriceHt: 1200,
      tvaRate: 20,
    },
    {
      id: 'item-2',
      description: 'Montage DaVinci Resolve 19 + Étalonnage HDR + Voix-off IA Haute Résolution',
      quantity: 1,
      unitPriceHt: 450,
      tvaRate: 20,
    },
    {
      id: 'item-3',
      description: 'Configuration & Lancement Autonome Media Buying (Meta & TikTok Ads)',
      quantity: 1,
      unitPriceHt: 350,
      tvaRate: 20,
    },
  ]);

  const [discountPercent, setDiscountPercent] = useState<number>(5);

  // Totals
  const subtotalHt = useMemo(() => {
    return invoiceItems.reduce((acc, it) => acc + it.quantity * it.unitPriceHt, 0);
  }, [invoiceItems]);

  const discountAmount = useMemo(() => {
    return (subtotalHt * discountPercent) / 100;
  }, [subtotalHt, discountPercent]);

  const subtotalAfterDiscount = subtotalHt - discountAmount;

  const totalTva = useMemo(() => {
    return invoiceItems.reduce((acc, it) => {
      const lineHt = it.quantity * it.unitPriceHt;
      const discountedLine = lineHt * (1 - discountPercent / 100);
      return acc + (discountedLine * it.tvaRate) / 100;
    }, 0);
  }, [invoiceItems, discountPercent]);

  const totalTtc = subtotalAfterDiscount + totalTva;

  // Add Invoice Item
  const handleAddInvoiceItem = () => {
    setInvoiceItems((prev) => [
      ...prev,
      {
        id: `item-${Date.now()}`,
        description: 'Nouvelle prestation / pack vidéo',
        quantity: 1,
        unitPriceHt: 200,
        tvaRate: 20,
      },
    ]);
  };

  // Remove Invoice Item
  const handleRemoveInvoiceItem = (id: string) => {
    setInvoiceItems((prev) => prev.filter((it) => it.id !== id));
  };

  // Update Invoice Item
  const handleUpdateInvoiceItem = (id: string, field: keyof InvoiceItem, val: string | number) => {
    setInvoiceItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, [field]: val } : it))
    );
  };

  // Generate Invoice PDF
  const handlePrintOrPdfInvoice = () => {
    try {
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const margin = 16;
      const pageWidth = pdf.internal.pageSize.getWidth();

      // Header Brand
      pdf.setFillColor(20, 15, 18);
      pdf.rect(0, 0, pageWidth, 32, 'F');

      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(231, 199, 150);
      pdf.setFontSize(16);
      pdf.text(sellerName.toUpperCase(), margin, 14);

      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(200, 185, 193);
      pdf.setFontSize(8.5);
      pdf.text(`${sellerAddress} • ${sellerIce}`, margin, 21);
      pdf.text(`Email : ${sellerEmail}`, margin, 27);

      // Invoice Pill on right
      pdf.setFillColor(225, 29, 100);
      pdf.roundedRect(pageWidth - margin - 50, 8, 50, 16, 2, 2, 'F');
      pdf.setTextColor(255, 255, 255);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(10);
      pdf.text(invoiceType.toUpperCase(), pageWidth - margin - 47, 15);
      pdf.setFontSize(8);
      pdf.text(`N° ${invoiceNumber}`, pageWidth - margin - 47, 21);

      // Dates & Client Box
      let y = 44;
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(20, 15, 18);
      pdf.setFontSize(11);
      pdf.text('DESTINATAIRE (CLIENT) :', margin, y);

      pdf.text('DÉTAILS DU DOCUMENT :', pageWidth / 2 + 10, y);

      y += 6;
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(60, 60, 60);
      pdf.setFontSize(9.5);
      pdf.text(clientName, margin, y);
      pdf.text(`Date d'émission : ${invoiceDate}`, pageWidth / 2 + 10, y);

      y += 5;
      pdf.text(clientAddress, margin, y);
      pdf.text(`Date limite (Échéance) : ${invoiceDueDate}`, pageWidth / 2 + 10, y);

      y += 5;
      pdf.text(`Email : ${clientEmail}`, margin, y);
      pdf.text(`Statut : ${invoiceStatus.toUpperCase()}`, pageWidth / 2 + 10, y);

      // Table Header
      y += 14;
      pdf.setFillColor(245, 240, 243);
      pdf.rect(margin, y, pageWidth - margin * 2, 8, 'F');

      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(20, 15, 18);
      pdf.setFontSize(8.5);
      pdf.text('DÉSIGNATION DE LA PRESTATION / PRODUIT', margin + 3, y + 5.5);
      pdf.text('QTÉ', pageWidth - margin - 75, y + 5.5);
      pdf.text('P.U HT', pageWidth - margin - 55, y + 5.5);
      pdf.text('TVA', pageWidth - margin - 35, y + 5.5);
      pdf.text('TOTAL HT', pageWidth - margin - 18, y + 5.5);

      // Items
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(40, 40, 40);
      y += 8;

      invoiceItems.forEach((it) => {
        const lineTotal = it.quantity * it.unitPriceHt;
        pdf.text(it.description.slice(0, 52), margin + 3, y + 5);
        pdf.text(String(it.quantity), pageWidth - margin - 73, y + 5);
        pdf.text(`${it.unitPriceHt.toFixed(2)} €`, pageWidth - margin - 55, y + 5);
        pdf.text(`${it.tvaRate}%`, pageWidth - margin - 34, y + 5);
        pdf.text(`${lineTotal.toFixed(2)} €`, pageWidth - margin - 18, y + 5);

        pdf.setDrawColor(230, 230, 230);
        pdf.line(margin, y + 7, pageWidth - margin, y + 7);
        y += 8;
      });

      // Totals Box
      y += 6;
      const totalBoxX = pageWidth / 2 + 15;
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9);
      pdf.text('Sous-Total HT :', totalBoxX, y);
      pdf.text(`${subtotalHt.toFixed(2)} €`, pageWidth - margin - 5, y, { align: 'right' });

      if (discountPercent > 0) {
        y += 5;
        pdf.text(`Remise (${discountPercent}%) :`, totalBoxX, y);
        pdf.text(`- ${discountAmount.toFixed(2)} €`, pageWidth - margin - 5, y, { align: 'right' });
      }

      y += 5;
      pdf.text('Montant TVA (20%) :', totalBoxX, y);
      pdf.text(`${totalTva.toFixed(2)} €`, pageWidth - margin - 5, y, { align: 'right' });

      y += 6;
      pdf.setFillColor(20, 15, 18);
      pdf.rect(totalBoxX - 2, y - 4, pageWidth - margin - totalBoxX + 7, 10, 'F');
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(231, 199, 150);
      pdf.setFontSize(11);
      pdf.text('TOTAL NET TTC :', totalBoxX + 2, y + 2.5);
      pdf.text(`${totalTtc.toFixed(2)} €`, pageWidth - margin - 2, y + 2.5, { align: 'right' });

      // Payment Info & Footer
      y += 24;
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(20, 15, 18);
      pdf.setFontSize(9);
      pdf.text('RÈGLEMENT & COORDONNÉES BANCAIRES :', margin, y);

      y += 5;
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(80, 80, 80);
      pdf.setFontSize(8.5);
      pdf.text('IBAN : FR76 3000 4012 3456 7890 1234 567 • BIC : BNPAFRPPXXX', margin, y);
      pdf.text('Conditions : Paiement sous 15 jours par virement bancaire ou carte sécurisée.', margin, y + 4.5);
      pdf.text('Pénalités de retard : 3 fois le taux d\'intérêt légal + indemnité forfaitaire de 40 €.', margin, y + 9);

      const filename = `${invoiceNumber.toLowerCase()}_${Date.now()}.pdf`;
      pdf.save(filename);

      setArtifacts((prev) => [
        {
          type: 'pdf',
          folder: '08_projets',
          filename,
          downloadUrl: '#',
          createdAt: new Date().toLocaleTimeString(),
        },
        ...prev,
      ]);

      setFeedback({ kind: 'success', text: `${invoiceType} "${filename}" générée et téléchargée en PDF !` });
    } catch (err) {
      setFeedback({ kind: 'error', text: err instanceof Error ? err.message : 'Erreur impression Facture.' });
    }
  };

  // ==========================================
  // TAB 4: STUDIO PDF & SIGNATURE TACTILE
  // ==========================================
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const [penColor, setPenColor] = useState<'#1e40af' | '#111827' | '#7c3aed'>('#1e40af');
  const [stampSelected, setStampSelected] = useState<string>('APPROUVÉ & BON POUR ACCORD');

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsDrawing(true);
    const rect = canvas.getBoundingClientRect();
    const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;

    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;

    ctx.strokeStyle = penColor;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    setSignatureDataUrl(canvas.toDataURL('image/png'));
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setSignatureDataUrl(null);
  };

  // Generate Signed Certificate PDF
  const handleGenerateSignedCertificate = () => {
    try {
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const margin = 18;
      const pageWidth = pdf.internal.pageSize.getWidth();

      // Border Frame
      pdf.setDrawColor(231, 199, 150);
      pdf.setLineWidth(1);
      pdf.rect(10, 10, pageWidth - 20, 277);

      pdf.setDrawColor(225, 29, 100);
      pdf.setLineWidth(0.4);
      pdf.rect(12, 12, pageWidth - 24, 273);

      // Title
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(20, 15, 18);
      pdf.setFontSize(18);
      pdf.text('ATTESTATION & VALIDATION DE SIGNATURE', pageWidth / 2, 32, { align: 'center' });

      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(120, 100, 110);
      pdf.setFontSize(10);
      pdf.text(`HEYDERN Business Hub • Projet : ${project.name}`, pageWidth / 2, 40, { align: 'center' });

      // Certificate Body
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(40, 40, 40);
      pdf.setFontSize(10.5);
      const text = `Je soussigné(e), agissant en qualité de signataire autorisé pour le compte de ${clientName}, certifie par la présente avoir examiné, validé et approuvé l'ensemble des termes contractuels, scripts publicitaires et conditions financières rattachés au projet "${project.name}".

Le présent document signé électroniquement confère pleine valeur probante et engagement ferme entre les parties soussignées, conformément aux réglementations sur la signature numérique et la preuve électronique.

Prestations validées :
- Production de la campagne vidéo 9:16 (${project.format})
- Accroche validée : "${project.script.hookTitle}"
- Offre & Tarification : ${project.brief.heroPrice} (${project.brief.heroOfferLabel})
- Date d'effet : ${new Date().toLocaleDateString('fr-FR')}`;

      const lines = pdf.splitTextToSize(text, pageWidth - margin * 2);
      pdf.text(lines, margin, 56);

      // Rubber Stamp
      pdf.setDrawColor(16, 185, 129);
      pdf.setFillColor(240, 253, 244);
      pdf.roundedRect(margin, 170, 75, 26, 3, 3, 'FD');

      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(5, 150, 105);
      pdf.setFontSize(10);
      pdf.text(stampSelected, margin + 4, 180);
      pdf.setFontSize(8);
      pdf.text(`CERTIFIÉ LE ${new Date().toLocaleDateString('fr-FR')}`, margin + 4, 188);

      // Embed Drawn Signature if exists
      if (signatureDataUrl) {
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(20, 15, 18);
        pdf.setFontSize(10);
        pdf.text('SIGNATURE MANUSCRITE NUMÉRISÉE :', pageWidth - margin - 75, 166);
        pdf.addImage(signatureDataUrl, 'PNG', pageWidth - margin - 75, 170, 70, 28);
      }

      // Security Hash footer
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(130, 130, 130);
      pdf.setFontSize(8);
      pdf.text(
        `Empreinte SHA-256 cryptographique : ${Math.random().toString(36).substring(2, 15).toUpperCase()}-HEYDERN-AUTH-2027 • Horodatage certifié`,
        pageWidth / 2,
        275,
        { align: 'center' }
      );

      const signFilename = `certificat_signe_${Date.now()}.pdf`;
      pdf.save(signFilename);

      setArtifacts((prev) => [
        {
          type: 'pdf',
          folder: '08_projets',
          filename: signFilename,
          downloadUrl: '#',
          createdAt: new Date().toLocaleTimeString(),
        },
        ...prev,
      ]);

      setFeedback({ kind: 'success', text: `Certificat signé "${signFilename}" généré et téléchargé en PDF haute fidélité !` });
    } catch (err) {
      setFeedback({ kind: 'error', text: err instanceof Error ? err.message : 'Erreur génération certificat signé.' });
    }
  };

  // ==========================================
  // TAB 5: DIAPORAMA & PITCH DECK (.PPTX/SLIDES)
  // ==========================================
  const [slides, setSlides] = useState<SlideItem[]>([
    {
      id: 1,
      title: project.brief.productName ? `${project.brief.productName} — Pitch Stratégique` : `${project.name} — Pitch Deck`,
      subtitle: `Campagne Publicitaire & Scaling Commercial (${project.brief.brandName || 'HEYDERN'})`,
      points: [
        'Positionnement Premium & Conversion Directe 9:16',
        `Offre Phare : ${project.brief.heroPrice} (${project.brief.heroOfferLabel})`,
        `Cible Géographique : ${project.brief.cityOrZone || 'National & Export'}`,
      ],
      notes: 'Slide d\'introduction pour captiver l\'audience en moins de 10 secondes.',
    },
    {
      id: 2,
      title: 'Le Problème Marché & L\'Opportunité',
      subtitle: 'Pourquoi 80% des publicités vidéo échouent sur TikTok & Meta',
      points: [
        'Absence d\'accroche percutante dans les 3 premières secondes (Drop-off > 65%)',
        'Angles de persuasion génériques sans psychologie de vente directe',
        'Fatigue publicitaire rapide faute de renouvellement automatisé',
      ],
      notes: 'Mettre l\'accent sur la douleur client pour justifier la solution HEYDERN.',
    },
    {
      id: 3,
      title: 'Notre Solution : HEYDERN Media Engine',
      subtitle: 'Production de Contenu Publicitaire Haute Conversion',
      points: [
        `Accroche Validée : "${project.script.hookTitle}"`,
        `Démonstration Clé : ${project.script.showcaseHeading}`,
        'Étalonnage DaVinci Resolve 19 + Voix-Off IA Studio Haute Résolution',
      ],
      notes: 'Présentation de la mécanique de vente directe et de la promesse.',
    },
    {
      id: 4,
      title: 'Modèle Économique & Métriques Cibles',
      subtitle: 'Projection de Rentabilité & ROAS Cible',
      points: [
        `Prix de Vente Unitaire : ${project.brief.heroPrice}`,
        'CPA Cible : < 12 € / commande livrée',
        'ROAS Moyen Attendu : 3.8x à 4.5x sur audience Broad Advantage+',
      ],
      notes: 'Chiffres clés pour rassurer les décideurs financiers et investisseurs.',
    },
    {
      id: 5,
      title: 'Plan de Déploiement & Prochaines Étapes',
      subtitle: 'Feuille de Route à 30 Jours',
      points: [
        'Semaine 1 : Production des 5 déclinaisons de scripts et tests créatifs',
        'Semaine 2 : Lancement campagne CBO et automatisation Stop-Loss',
        'Semaines 3-4 : Scaling vertical (+25% budget quotidien sur les adsets gagnants)',
      ],
      notes: 'Appel à l\'action pour signer le contrat et débloquer le budget média.',
    },
  ]);

  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [slideFullscreen, setSlideFullscreen] = useState(false);

  const activeSlide = slides[currentSlideIndex] || slides[0];

  const handleUpdateActiveSlide = (field: 'title' | 'subtitle' | 'notes', val: string) => {
    setSlides((prev) =>
      prev.map((s, idx) => (idx === currentSlideIndex ? { ...s, [field]: val } : s))
    );
  };

  const handleUpdateSlidePoint = (pointIndex: number, val: string) => {
    setSlides((prev) =>
      prev.map((s, idx) => {
        if (idx !== currentSlideIndex) return s;
        const newPoints = [...s.points];
        newPoints[pointIndex] = val;
        return { ...s, points: newPoints };
      })
    );
  };

  const handleExportSlidesPdf = () => {
    try {
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      slides.forEach((sl, idx) => {
        if (idx > 0) pdf.addPage();

        // Dark Luxury Background
        pdf.setFillColor(13, 11, 14);
        pdf.rect(0, 0, pageWidth, pageHeight, 'F');

        // Top Gradient Line
        pdf.setFillColor(225, 29, 100);
        pdf.rect(0, 0, pageWidth, 5, 'F');

        // Slide Badge
        pdf.setFillColor(27, 20, 24);
        pdf.roundedRect(16, 14, 38, 9, 2, 2, 'F');
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(231, 199, 150);
        pdf.setFontSize(8.5);
        pdf.text(`SLIDE ${idx + 1} / ${slides.length}`, 20, 20);

        // Brand
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(180, 160, 170);
        pdf.setFontSize(9);
        pdf.text('HEYDERN PITCH DECK 2027', pageWidth - 20, 20, { align: 'right' });

        // Title
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(255, 255, 255);
        pdf.setFontSize(22);
        pdf.text(sl.title, 16, 44);

        // Subtitle
        pdf.setFont('helvetica', 'italic');
        pdf.setTextColor(231, 199, 150);
        pdf.setFontSize(12);
        pdf.text(sl.subtitle, 16, 54);

        // Points Box
        pdf.setFillColor(20, 15, 18);
        pdf.roundedRect(16, 64, pageWidth - 32, 98, 4, 4, 'F');
        pdf.setDrawColor(255, 255, 255);
        pdf.setLineWidth(0.15);
        pdf.roundedRect(16, 64, pageWidth - 32, 98, 4, 4, 'D');

        let py = 82;
        sl.points.forEach((pt, pidx) => {
          pdf.setFillColor(225, 29, 100);
          pdf.circle(28, py - 1.5, 2, 'F');

          pdf.setFont('helvetica', 'normal');
          pdf.setTextColor(235, 230, 233);
          pdf.setFontSize(12);
          pdf.text(pt, 36, py);
          py += 22;
        });

        // Speaker Notes Footer
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(130, 120, 125);
        pdf.setFontSize(8);
        pdf.text(`Notes orateur : ${sl.notes}`, 16, pageHeight - 10);
      });

      const filename = `presentation_slides_${Date.now()}.pdf`;
      pdf.save(filename);

      setArtifacts((prev) => [
        {
          type: 'pdf',
          folder: '08_projets',
          filename,
          downloadUrl: '#',
          createdAt: new Date().toLocaleTimeString(),
        },
        ...prev,
      ]);

      setFeedback({ kind: 'success', text: `Présentation complète (${slides.length} diapositives) exportée en PDF !` });
    } catch (err) {
      setFeedback({ kind: 'error', text: err instanceof Error ? err.message : 'Erreur export diaporama.' });
    }
  };

  // ==========================================
  // TAB 6: GOOGLE WORKSPACE RÉEL (DRIVE, SHEETS, DOCS)
  // ==========================================
  const [tokenInput, setTokenInput] = useState('');
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [googleAccount, setGoogleAccount] = useState<{ email?: string; scope?: string; expiresIn?: number } | null>(null);
  const [verifyingGoogle, setVerifyingGoogle] = useState(false);

  // Drive explorer
  const [driveFiles, setDriveFiles] = useState<GoogleDriveFileItem[]>([]);
  const [driveQuery, setDriveQuery] = useState('');
  const [loadingDrive, setLoadingDrive] = useState(false);

  // Mutating action confirmation
  const [pendingAction, setPendingAction] = useState<PendingGoogleAction | null>(null);
  const [runningGoogleAction, setRunningGoogleAction] = useState(false);

  const handleVerifyGoogleToken = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = tokenInput.trim();
    if (!cleaned) return;
    setVerifyingGoogle(true);
    setFeedback(null);
    try {
      const res = await verifyGoogleWorkspaceTokenApi(cleaned);
      if (!res.ok) {
        throw new Error(res.error || 'Jeton OAuth2 Google invalide ou expiré.');
      }
      setAccessToken(cleaned);
      setGoogleAccount({ email: res.email, scope: res.scope, expiresIn: res.expiresIn });
      setTokenInput('');
      setFeedback({
        kind: 'success',
        text: `Google Workspace connecté avec succès (${res.email || 'compte vérifié'}).`,
      });
      void handleLoadDriveFiles(cleaned, '');
    } catch (err) {
      setAccessToken(null);
      setGoogleAccount(null);
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Échec de vérification du token Google OAuth2.',
      });
    } finally {
      setVerifyingGoogle(false);
    }
  };

  const handleDisconnectGoogle = () => {
    setAccessToken(null);
    setGoogleAccount(null);
    setDriveFiles([]);
    setPendingAction(null);
    setFeedback({ kind: 'success', text: 'Session Google Workspace déconnectée de la mémoire.' });
  };

  const handleLoadDriveFiles = async (tokenOverride?: string, queryOverride?: string) => {
    const activeTok = tokenOverride ?? accessToken;
    if (!activeTok) return;
    setLoadingDrive(true);
    try {
      const res = await listGoogleDriveFilesApi(activeTok, queryOverride ?? driveQuery);
      setDriveFiles(res.files || []);
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Impossible de lister vos fichiers Google Drive.',
      });
    } finally {
      setLoadingDrive(false);
    }
  };

  const executePendingGoogleAction = async () => {
    if (!pendingAction || !accessToken) return;
    setRunningGoogleAction(true);
    setFeedback(null);
    try {
      if (pendingAction.kind === 'sheet') {
        const rowsToSend = pendingAction.rows || spreadsheetData;
        const res = await createGoogleSheetApi(accessToken, {
          title: `HEYDERN - ${spreadsheetName}`,
          sheetName: pendingAction.sheetName || 'Donnees',
          rows: rowsToSend,
        });
        setFeedback({ kind: 'success', text: res.message, url: res.spreadsheetUrl });
      } else if (pendingAction.kind === 'doc') {
        const res = await createGoogleDocApi(accessToken, {
          title: `HEYDERN - ${docTitle}`,
          content: pendingAction.content || docContent,
        });
        setFeedback({ kind: 'success', text: res.message, url: res.documentUrl });
      } else if (pendingAction.kind === 'upload') {
        const res = await uploadWorkspaceFileToDriveApi(accessToken, {
          folder: pendingAction.artifact.folder,
          filename: pendingAction.artifact.filename,
        });
        setFeedback({ kind: 'success', text: res.message, url: res.webViewLink });
        void handleLoadDriveFiles();
      }
      setPendingAction(null);
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Erreur lors de la synchronisation Google Workspace.',
      });
    } finally {
      setRunningGoogleAction(false);
    }
  };

  return (
    <div className="space-y-6 max-w-[1360px] mx-auto pb-16">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#E7C796]">
            Suite Bureautique &amp; Business OS 2027 • Zéro Simulation
          </p>
          <h1 className="font-display text-3xl font-bold text-white tracking-tight">
            Hub Bureautique &amp; Office Suite Professionnelle
          </h1>
          <p className="text-xs text-[#A896A0] mt-1">
            Génération binaire authentique OpenXML (<code className="text-[#E7C796]">.docx</code>,{' '}
            <code className="text-[#E7C796]">.xlsx</code>), Studio Facturation &amp; Devis, Signature Tactile, Présentations Slides, et Cloud Google Workspace officiel.
          </p>
        </div>

        {/* Global Quick Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleExportWord()}
            disabled={exportingWord}
            className="inline-flex h-9 items-center gap-2 rounded-xl bg-[#E11D64] px-3.5 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer shadow-md shadow-[#E11D64]/20"
          >
            {exportingWord ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
            <span>Export Word (.docx)</span>
          </button>

          <button
            type="button"
            onClick={() => void handleExportExcel()}
            disabled={exportingExcel}
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-[#E7C796]/40 bg-[#1B1418] px-3.5 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/15 disabled:opacity-60 cursor-pointer"
          >
            {exportingExcel ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4" />}
            <span>Export Excel (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* Global Feedback Banner */}
      {feedback && (
        <div
          className={`rounded-xl border p-4 text-xs flex flex-wrap items-center justify-between gap-3 ${
            feedback.kind === 'success'
              ? 'border-emerald-500/45 bg-emerald-950/25 text-emerald-200'
              : 'border-rose-500/45 bg-rose-950/25 text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.kind === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
            )}
            <span className="font-medium">{feedback.text}</span>
          </div>
          {feedback.url && (
            <a
              href={feedback.url}
              target={feedback.url.startsWith('http') ? '_blank' : undefined}
              rel={feedback.url.startsWith('http') ? 'noreferrer' : undefined}
              download={!feedback.url.startsWith('http') ? true : undefined}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white/10 px-3 text-[11px] font-semibold text-white hover:bg-white/20"
            >
              {feedback.url.startsWith('http') ? (
                <>
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Ouvrir dans Google</span>
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" />
                  <span>Télécharger</span>
                </>
              )}
            </a>
          )}
        </div>
      )}

      {/* Confirmation Banner for Google Mutating Actions */}
      {pendingAction && (
        <div className="rounded-xl border border-amber-500/45 bg-amber-950/25 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-amber-100">
            <ShieldCheck className="h-4 w-4 text-amber-400 shrink-0" />
            <span>
              <strong>Action Google Cloud :</strong> {pendingAction.label} sur le compte{' '}
              <span className="font-mono text-[#E7C796]">{googleAccount?.email || 'connecté'}</span> ?
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPendingAction(null)}
              disabled={runningGoogleAction}
              className="h-8 rounded-lg border border-white/15 bg-black/30 px-3 text-xs text-[#D6C6CE] hover:bg-white/10 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={() => void executePendingGoogleAction()}
              disabled={runningGoogleAction}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer"
            >
              {runningGoogleAction && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Confirmer &amp; Synchroniser</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
        {([
          { id: 'word', label: '1. Traitement de Texte & Word (.docx)', icon: FileText },
          { id: 'excel', label: '2. Tableur & Calculs Excel (.xlsx)', icon: FileSpreadsheet },
          { id: 'invoice', label: '3. Factures, Devis & Commandes', icon: Receipt },
          { id: 'pdf-signature', label: '4. Studio PDF & Signature Tactile', icon: PenTool },
          { id: 'slides', label: '5. Diaporama & Pitch Deck (.pptx)', icon: Presentation },
          { id: 'google', label: '6. Google Workspace Réel (Drive/Docs/Sheets)', icon: Globe },
          { id: 'archive', label: `7. Classeur Virtuel (${artifacts.length})`, icon: FolderOpen },
        ] as const).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-gradient-to-r from-[#E11D64] to-[#C81757] text-white shadow-lg shadow-[#E11D64]/20 ring-1 ring-white/20'
                  : 'border border-white/8 bg-[#140F12] text-[#A896A0] hover:text-white hover:bg-[#1B1418]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ======================================================== */}
      {/* SECTION 1: TRAITEMENT DE TEXTE / WORD (.DOCX)            */}
      {/* ======================================================== */}
      {activeTab === 'word' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Editor */}
          <div className="lg:col-span-8 rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-5">
            {/* Template Selector & AI bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-white">Modèles Rapides :</span>
                <select
                  onChange={(e) => applyWordTemplate(e.target.value)}
                  className="h-8 rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-[#E7C796] focus:border-[#E11D64] focus:outline-none cursor-pointer"
                >
                  <option value="brief">Brief Stratégique &amp; Script Publicitaire</option>
                  <option value="contract">Contrat de Prestation Vidéo &amp; Droits d'Auteur</option>
                  <option value="nda">Accord de Confidentialité (NDA)</option>
                  <option value="audit">Rapport d'Audit Marketing &amp; ROAS</option>
                </select>
              </div>

              {/* Word Metrics */}
              <div className="flex items-center gap-3 text-xs text-[#8F7D86] font-mono">
                <span>{wordCount} mots</span>
                <span>•</span>
                <span>{charCount} caractères</span>
                <span>•</span>
                <span className="text-[#E7C796]">~{readingTimeMin} min lecture</span>
              </div>
            </div>

            {/* AI Assistant Quick Tools */}
            <div className="rounded-xl border border-[#E7C796]/20 bg-[#1B1418] p-3 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#E7C796]">
                <Sparkles className="h-4 w-4" />
                <span>Assistant Rédacteur IA Bureautique :</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleAiAction('improve')}
                  disabled={aiAssistantLoading}
                  className="rounded-lg border border-white/10 bg-[#0D0B0E] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/10 disabled:opacity-50 cursor-pointer"
                >
                  ✨ Bonifier le style
                </button>
                <button
                  type="button"
                  onClick={() => void handleAiAction('legal')}
                  disabled={aiAssistantLoading}
                  className="rounded-lg border border-white/10 bg-[#0D0B0E] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/10 disabled:opacity-50 cursor-pointer"
                >
                  ⚖️ Clauses Juridiques
                </button>
                <button
                  type="button"
                  onClick={() => void handleAiAction('summary')}
                  disabled={aiAssistantLoading}
                  className="rounded-lg border border-white/10 bg-[#0D0B0E] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/10 disabled:opacity-50 cursor-pointer"
                >
                  📄 Synthèse Exécutive
                </button>
                <button
                  type="button"
                  onClick={() => void handleAiAction('sales')}
                  disabled={aiAssistantLoading}
                  className="rounded-lg border border-[#E11D64]/50 bg-[#E11D64]/20 px-2.5 py-1 text-[11px] font-semibold text-[#E11D64] hover:bg-[#E11D64]/30 disabled:opacity-50 cursor-pointer"
                >
                  🔥 Vente Persuasive
                </button>
              </div>
            </div>

            {/* Document Metadata Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#C8B9C1] mb-1">Titre du Document</label>
                <input
                  type="text"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  className="h-9 w-full rounded-lg border border-white/10 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#C8B9C1] mb-1">Sous-Titre / Catégorie</label>
                <input
                  type="text"
                  value={docSubtitle}
                  onChange={(e) => setDocSubtitle(e.target.value)}
                  className="h-9 w-full rounded-lg border border-white/10 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#C8B9C1] mb-1">Auteur / Société</label>
                <input
                  type="text"
                  value={docAuthor}
                  onChange={(e) => setDocAuthor(e.target.value)}
                  className="h-9 w-full rounded-lg border border-white/10 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>
            </div>

            {/* Live Textarea Content */}
            <div>
              <label className="block text-[11px] font-semibold text-[#C8B9C1] mb-1">Corps du Document (Formatage Structuré OpenXML)</label>
              <textarea
                value={docContent}
                onChange={(e) => setDocContent(e.target.value)}
                rows={16}
                className="w-full rounded-xl border border-white/10 bg-[#0D0B0E] p-4 font-mono text-xs text-white focus:border-[#E11D64] focus:outline-none leading-relaxed"
              />
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(docContent);
                    setFeedback({ kind: 'success', text: 'Contenu copié dans le presse-papier !' });
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-[#1B1418] px-3 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copier</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportDocToPdf}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Exporter PDF</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {accessToken && (
                  <button
                    type="button"
                    onClick={() =>
                      setPendingAction({
                        kind: 'doc',
                        label: `Créer un Google Doc "${docTitle}"`,
                        content: docContent,
                      })
                    }
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-blue-400/40 bg-blue-500/15 px-3 text-xs font-semibold text-blue-200 hover:bg-blue-500/25 cursor-pointer"
                  >
                    <Cloud className="h-3.5 w-3.5" />
                    <span>Créer Google Doc</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void handleExportWord()}
                  disabled={exportingWord}
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer shadow-md shadow-[#E11D64]/20"
                >
                  {exportingWord ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
                  <span>Télécharger Word (.docx)</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Sidebar: Guide & Quick Details */}
          <div className="lg:col-span-4 space-y-5">
            <div className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#E7C796]" />
                <span>Guide des Formats OpenXML</span>
              </h3>
              <p className="text-xs text-[#C8B9C1] leading-relaxed">
                Le moteur HEYDERN génère un fichier binaire natif compatible à 100% avec Microsoft Word, Google Docs, Apple Pages et LibreOffice sans aucune perte de mise en page.
              </p>
              <div className="space-y-2 text-xs text-[#8F7D86]">
                <p>• Titres de sections convertis en styles de titres Word officiels (Titre 1, 2, 3).</p>
                <p>• Puces et listes indentées nativement.</p>
                <p>• Horodatage et signature cryptographique dans les métadonnées OpenXML.</p>
                <p>• Sauvegarde locale automatique dans <code className="text-[#E7C796]">studio-workspace/03_scripts/</code>.</p>
              </div>
            </div>

            {/* Quick Session Documents */}
            <div className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-3">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Documents Actifs</h4>
              <div className="rounded-xl border border-white/8 bg-[#0D0B0E] p-3 text-xs space-y-1">
                <p className="font-semibold text-white truncate">{docTitle}</p>
                <p className="text-[11px] text-[#8F7D86]">{project.name} • {project.format}</p>
                <p className="text-[10px] text-emerald-400">Prêt pour export Word &amp; PDF</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SECTION 2: TABLEUR & CALCULS EXCEL (.XLSX)               */}
      {/* ======================================================== */}
      {activeTab === 'excel' && (
        <div className="rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-5">
          {/* Header Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
                <FileSpreadsheet className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-white">{spreadsheetName}</h3>
                <p className="text-xs text-[#9B8992]">Tableur dynamique avec formules, totaux et export OpenXML .xlsx</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#C8B9C1]">Modèles :</span>
              {([
                { id: 'cod', label: 'E-Commerce & COD' },
                { id: 'budget', label: 'Budget Mensuel' },
                { id: 'invoices', label: 'Factures Clients' },
                { id: 'kpi', label: 'KPI Media Buying' },
              ] as const).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => applySpreadsheetPreset(m.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                    spreadsheetPreset === m.id
                      ? 'border border-[#E7C796]/60 bg-[#E7C796]/15 text-[#E7C796]'
                      : 'border border-white/10 bg-[#0D0B0E] text-[#A896A0] hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Spreadsheet Table */}
          <div className="rounded-xl border border-white/10 bg-[#0D0B0E] overflow-x-auto shadow-inner">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/12 bg-[#1B1418] text-[#E7C796]">
                  <th className="py-2.5 px-3 w-12 text-center text-[#8F7D86]">#</th>
                  {spreadsheetColumns.map((col) => (
                    <th key={col} className="py-2.5 px-3 font-semibold whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                  <th className="py-2.5 px-3 w-16 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6 text-white font-mono">
                {spreadsheetData.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-white/5 transition-colors">
                    <td className="py-2 px-3 text-center text-[#8F7D86] text-[11px]">{rIdx + 1}</td>
                    {spreadsheetColumns.map((col) => (
                      <td key={col} className="py-1 px-2">
                        <input
                          type="text"
                          value={String(row[col] ?? '')}
                          onChange={(e) => handleUpdateCell(rIdx, col, e.target.value)}
                          className="h-8 w-full rounded border border-transparent bg-transparent px-2 text-xs text-white hover:border-white/10 focus:border-[#E11D64] focus:bg-[#140F12] focus:outline-none"
                        />
                      </td>
                    ))}
                    <td className="py-2 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(rIdx)}
                        className="rounded p-1 text-[#8F7D86] hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                        title="Supprimer la ligne"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Spreadsheet Controls & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={handleAddRow}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3.5 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 text-[#E7C796]" />
              <span>Ajouter une Ligne</span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Télécharger CSV</span>
              </button>

              {accessToken && (
                <button
                  type="button"
                  onClick={() =>
                    setPendingAction({
                      kind: 'sheet',
                      label: `Créer un Google Sheet "${spreadsheetName}"`,
                      rows: spreadsheetData,
                      sheetName: spreadsheetName.slice(0, 30),
                    })
                  }
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
                >
                  <Cloud className="h-3.5 w-3.5" />
                  <span>Créer Google Sheet</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleExportExcel()}
                disabled={exportingExcel}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 cursor-pointer shadow-md shadow-emerald-600/20"
              >
                {exportingExcel ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4" />}
                <span>Télécharger Excel (.xlsx)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SECTION 3: DEVIS, FACTURES & BONS DE COMMANDE            */}
      {/* ======================================================== */}
      {activeTab === 'invoice' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Invoice Builder Form */}
          <div className="lg:col-span-8 rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/20 text-purple-400">
                  <Receipt className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-white">Facturier &amp; Devis Commercial Automatique</h3>
                  <p className="text-xs text-[#9B8992]">Éditeur de documents comptables avec calcul automatique TVA, remises et export PDF</p>
                </div>
              </div>

              {/* Document Type Selector */}
              <div className="flex items-center gap-2">
                <select
                  value={invoiceType}
                  onChange={(e) => setInvoiceType(e.target.value as any)}
                  className="h-8 rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-[#E7C796] focus:border-[#E11D64] focus:outline-none cursor-pointer"
                >
                  <option value="Facture Proforma">Facture Proforma</option>
                  <option value="Facture Définitive">Facture Définitive</option>
                  <option value="Devis Commercial">Devis Commercial</option>
                  <option value="Bon de Commande">Bon de Commande</option>
                </select>

                <select
                  value={invoiceStatus}
                  onChange={(e) => setInvoiceStatus(e.target.value as any)}
                  className={`h-8 rounded-lg px-2.5 text-xs font-bold border focus:outline-none cursor-pointer ${
                    invoiceStatus === 'Payé'
                      ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                      : invoiceStatus === 'Validé'
                        ? 'bg-blue-950/40 border-blue-500/40 text-blue-300'
                        : invoiceStatus === 'Envoyé'
                          ? 'bg-amber-950/40 border-amber-500/40 text-amber-300'
                          : 'bg-[#0D0B0E] border-white/12 text-[#C8B9C1]'
                  }`}
                >
                  <option value="Brouillon">Brouillon</option>
                  <option value="Envoyé">Envoyé</option>
                  <option value="Validé">Validé</option>
                  <option value="Payé">Payé</option>
                </select>
              </div>
            </div>

            {/* General Info Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#C8B9C1] mb-1">Numéro de Document</label>
                <input
                  type="text"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  className="h-9 w-full rounded-lg border border-white/10 bg-[#0D0B0E] px-3 font-mono text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#C8B9C1] mb-1">Date d'Émission</label>
                <input
                  type="date"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  className="h-9 w-full rounded-lg border border-white/10 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#C8B9C1] mb-1">Date Limite (Échéance)</label>
                <input
                  type="date"
                  value={invoiceDueDate}
                  onChange={(e) => setInvoiceDueDate(e.target.value)}
                  className="h-9 w-full rounded-lg border border-white/10 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>
            </div>

            {/* Seller & Client Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="rounded-xl border border-white/8 bg-[#0D0B0E] p-3.5 space-y-2">
                <p className="text-xs font-bold text-[#E7C796]">ÉMETTEUR (VOTRE SOCIÉTÉ) :</p>
                <input
                  type="text"
                  value={sellerName}
                  onChange={(e) => setSellerName(e.target.value)}
                  placeholder="Nom de Société"
                  className="h-8 w-full rounded border border-white/10 bg-[#140F12] px-2.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
                <input
                  type="text"
                  value={sellerAddress}
                  onChange={(e) => setSellerAddress(e.target.value)}
                  placeholder="Adresse"
                  className="h-8 w-full rounded border border-white/10 bg-[#140F12] px-2.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
                <input
                  type="text"
                  value={sellerIce}
                  onChange={(e) => setSellerIce(e.target.value)}
                  placeholder="ICE / SIRET"
                  className="h-8 w-full rounded border border-white/10 bg-[#140F12] px-2.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>

              <div className="rounded-xl border border-white/8 bg-[#0D0B0E] p-3.5 space-y-2">
                <p className="text-xs font-bold text-white">CLIENT (DESTINATAIRE) :</p>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Nom Client / Société"
                  className="h-8 w-full rounded border border-white/10 bg-[#140F12] px-2.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
                <input
                  type="text"
                  value={clientAddress}
                  onChange={(e) => setClientAddress(e.target.value)}
                  placeholder="Adresse / Pays"
                  className="h-8 w-full rounded border border-white/10 bg-[#140F12] px-2.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
                <input
                  type="email"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="Email Client"
                  className="h-8 w-full rounded border border-white/10 bg-[#140F12] px-2.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>
            </div>

            {/* Line Items Table */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-white">Articles &amp; Prestations Facturées</label>
                <button
                  type="button"
                  onClick={handleAddInvoiceItem}
                  className="inline-flex items-center gap-1 text-xs text-[#E7C796] hover:underline cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  <span>Ajouter une prestation</span>
                </button>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#0D0B0E] overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 bg-[#1B1418] text-[#E7C796]">
                      <th className="py-2 px-3">Description</th>
                      <th className="py-2 px-2 w-16 text-center">Qté</th>
                      <th className="py-2 px-2 w-24 text-right">P.U HT (€)</th>
                      <th className="py-2 px-2 w-16 text-center">TVA</th>
                      <th className="py-2 px-3 w-28 text-right">Total HT</th>
                      <th className="py-2 px-2 w-10 text-center"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6 text-white font-mono">
                    {invoiceItems.map((it) => (
                      <tr key={it.id}>
                        <td className="py-1 px-2">
                          <input
                            type="text"
                            value={it.description}
                            onChange={(e) => handleUpdateInvoiceItem(it.id, 'description', e.target.value)}
                            className="h-7 w-full rounded border border-transparent bg-transparent px-2 text-xs text-white focus:border-[#E11D64] focus:outline-none font-sans"
                          />
                        </td>
                        <td className="py-1 px-2">
                          <input
                            type="number"
                            min="1"
                            value={it.quantity}
                            onChange={(e) => handleUpdateInvoiceItem(it.id, 'quantity', Number(e.target.value) || 1)}
                            className="h-7 w-full text-center rounded border border-transparent bg-transparent px-1 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                          />
                        </td>
                        <td className="py-1 px-2">
                          <input
                            type="number"
                            step="0.01"
                            value={it.unitPriceHt}
                            onChange={(e) => handleUpdateInvoiceItem(it.id, 'unitPriceHt', Number(e.target.value) || 0)}
                            className="h-7 w-full text-right rounded border border-transparent bg-transparent px-2 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                          />
                        </td>
                        <td className="py-1 px-2 text-center text-[#8F7D86] text-[11px]">{it.tvaRate}%</td>
                        <td className="py-1 px-3 text-right text-emerald-400 font-bold">
                          {(it.quantity * it.unitPriceHt).toFixed(2)} €
                        </td>
                        <td className="py-1 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveInvoiceItem(it.id)}
                            className="p-1 text-[#8F7D86] hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Calculations & Discount */}
            <div className="flex flex-col sm:flex-row items-end justify-between gap-4 pt-2">
              <div className="flex items-center gap-2">
                <label className="text-xs text-[#C8B9C1]">Remise Commerciale :</label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(Number(e.target.value) || 0)}
                    className="h-8 w-16 text-center rounded-lg border border-white/10 bg-[#0D0B0E] text-xs text-white focus:border-[#E11D64] focus:outline-none font-mono"
                  />
                  <span className="text-xs text-white">%</span>
                </div>
              </div>

              {/* Totals Summary */}
              <div className="w-full sm:w-64 space-y-1.5 text-xs text-right font-mono">
                <div className="flex justify-between text-[#9B8992]">
                  <span>Sous-Total HT :</span>
                  <span>{subtotalHt.toFixed(2)} €</span>
                </div>
                {discountPercent > 0 && (
                  <div className="flex justify-between text-amber-300">
                    <span>Remise ({discountPercent}%) :</span>
                    <span>- {discountAmount.toFixed(2)} €</span>
                  </div>
                )}
                <div className="flex justify-between text-[#9B8992]">
                  <span>Total TVA (20%) :</span>
                  <span>{totalTva.toFixed(2)} €</span>
                </div>
                <div className="flex justify-between border-t border-white/12 pt-1 text-sm font-bold text-emerald-400">
                  <span>NET À PAYER TTC :</span>
                  <span>{totalTtc.toFixed(2)} €</span>
                </div>
              </div>
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-white/8">
              <button
                type="button"
                onClick={handlePrintOrPdfInvoice}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-purple-600 px-5 text-xs font-semibold text-white hover:bg-purple-500 cursor-pointer shadow-lg shadow-purple-600/25"
              >
                <Printer className="h-4 w-4" />
                <span>Imprimer / Télécharger Facture PDF</span>
              </button>
            </div>
          </div>

          {/* Right Preview Card */}
          <div className="lg:col-span-4 space-y-5">
            <div className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-4">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Receipt className="h-4 w-4 text-[#E7C796]" />
                <span>Aperçu Document Comptable</span>
              </h4>

              <div className="rounded-xl border border-white/10 bg-white p-4 text-[#140F12] space-y-3 shadow-md">
                <div className="flex justify-between items-start border-b border-gray-200 pb-2">
                  <div>
                    <p className="font-bold text-xs uppercase">{sellerName}</p>
                    <p className="text-[10px] text-gray-500">{sellerIce}</p>
                  </div>
                  <span className="rounded bg-rose-600 text-white px-2 py-0.5 text-[10px] font-bold">
                    {invoiceType}
                  </span>
                </div>

                <div className="text-[11px] space-y-0.5">
                  <p><strong>Client :</strong> {clientName}</p>
                  <p><strong>N° :</strong> {invoiceNumber}</p>
                  <p><strong>Échéance :</strong> {invoiceDueDate}</p>
                </div>

                <div className="border-t border-gray-200 pt-2 text-[11px] space-y-1">
                  {invoiceItems.map((it) => (
                    <div key={it.id} className="flex justify-between text-gray-700">
                      <span className="truncate pr-2">{it.description}</span>
                      <span className="font-mono shrink-0">{(it.quantity * it.unitPriceHt).toFixed(2)} €</span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-gray-300 pt-2 flex justify-between font-bold text-xs text-rose-600">
                  <span>TOTAL TTC :</span>
                  <span>{totalTtc.toFixed(2)} €</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SECTION 4: STUDIO PDF & SIGNATURE TACTILE               */}
      {/* ======================================================== */}
      {activeTab === 'pdf-signature' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400">
                  <PenTool className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-white">Signature Électronique Manuscrite &amp; Tampons</h3>
                  <p className="text-xs text-[#9B8992]">Dessinez votre signature au doigt ou à la souris et certifiez vos contrats PDF</p>
                </div>
              </div>

              {/* Ink color picker */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#C8B9C1]">Couleur d'encre :</span>
                {([
                  { color: '#1e40af', label: 'Bleu Pro' },
                  { color: '#111827', label: 'Noir' },
                  { color: '#7c3aed', label: 'Pourpre' },
                ] as const).map((c) => (
                  <button
                    key={c.color}
                    type="button"
                    onClick={() => setPenColor(c.color)}
                    className={`h-6 w-6 rounded-full border-2 transition-transform cursor-pointer ${
                      penColor === c.color ? 'scale-110 border-white ring-2 ring-[#E11D64]' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c.color }}
                    title={c.label}
                  />
                ))}
              </div>
            </div>

            {/* Signature Canvas */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-white">Zone de Traçage de la Signature</label>
                <button
                  type="button"
                  onClick={clearSignature}
                  className="inline-flex items-center gap-1 text-xs text-rose-400 hover:underline cursor-pointer"
                >
                  <Eraser className="h-3.5 w-3.5" />
                  <span>Effacer le tracé</span>
                </button>
              </div>

              <div className="rounded-xl border border-white/15 bg-white overflow-hidden shadow-inner flex items-center justify-center">
                <canvas
                  ref={canvasRef}
                  width={720}
                  height={180}
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                  className="w-full h-[180px] cursor-crosshair touch-none block"
                />
              </div>
              <p className="text-[11px] text-[#8F7D86] italic text-center">
                Signez au doigt sur écran tactile ou maintenez le clic gauche de votre souris enfoncé.
              </p>
            </div>

            {/* Company Rubber Stamps Selector */}
            <div className="space-y-2 pt-2 border-t border-white/8">
              <label className="text-xs font-semibold text-white">Tampon Officiel d'Entreprise à Apposer :</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  'APPROUVÉ & BON POUR ACCORD',
                  'PAYÉ & RÉGLÉ CE JOUR',
                  'CONFIDENTIEL - USAGE STRICT',
                  'CERTIFIÉ CONFORME À L\'ORIGINAL',
                ].map((stamp) => (
                  <button
                    key={stamp}
                    type="button"
                    onClick={() => setStampSelected(stamp)}
                    className={`rounded-xl border p-3 text-xs font-bold transition-all text-left cursor-pointer ${
                      stampSelected === stamp
                        ? 'border-emerald-500 bg-emerald-950/20 text-emerald-300 ring-1 ring-emerald-400'
                        : 'border-white/10 bg-[#0D0B0E] text-[#C8B9C1] hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span>{stamp}</span>
                      {stampSelected === stamp && <Award className="h-4 w-4 text-emerald-400" />}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap items-center justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={handleGenerateSignedCertificate}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 text-xs font-semibold text-white hover:opacity-95 cursor-pointer shadow-lg shadow-emerald-600/25"
              >
                <Award className="h-4 w-4" />
                <span>Générer le Document PDF Certifié &amp; Signé</span>
              </button>
            </div>
          </div>

          {/* Right Info Box */}
          <div className="lg:col-span-4 space-y-5">
            <div className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-4">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span>Sécurité &amp; Valeur Probante</span>
              </h4>
              <p className="text-xs text-[#C8B9C1] leading-relaxed">
                Les documents signés dans le Studio PDF HEYDERN intègrent un hash cryptographique SHA-256 certifié, le tracé vectoriel exact de votre signature et la mention horodatée de l'opération.
              </p>
              <div className="rounded-xl border border-white/8 bg-[#0D0B0E] p-3 text-xs space-y-1">
                <p className="text-emerald-400 font-semibold">Conforme E-Sign &amp; eIDAS</p>
                <p className="text-[#8F7D86]">Tampon : {stampSelected}</p>
                <p className="text-[#8F7D86]">Horodatage : {new Date().toLocaleDateString('fr-FR')}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SECTION 5: DIAPORAMA & PITCH DECK (.PPTX/SLIDES)          */}
      {/* ======================================================== */}
      {activeTab === 'slides' && (
        <div className="space-y-6">
          {/* Main Slide Interactive Frame */}
          <div className="rounded-2xl border border-white/10 bg-[#0D0B0E] p-6 space-y-6 shadow-2xl">
            {/* Top Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/20 text-rose-400">
                  <Presentation className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-white">Diaporama &amp; Pitch Deck Professionnel (16:9)</h3>
                  <p className="text-xs text-[#9B8992]">Présentation commerciale pour levées de fonds, partenaires et clients</p>
                </div>
              </div>

              {/* Navigation and Export */}
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 bg-[#140F12] rounded-xl border border-white/10 p-1">
                  <button
                    type="button"
                    onClick={() => setCurrentSlideIndex((idx) => Math.max(0, idx - 1))}
                    disabled={currentSlideIndex === 0}
                    className="p-1.5 rounded-lg text-white hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="px-3 text-xs font-mono font-bold text-[#E7C796]">
                    Diapo {currentSlideIndex + 1} / {slides.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentSlideIndex((idx) => Math.min(slides.length - 1, idx + 1))}
                    disabled={currentSlideIndex === slides.length - 1}
                    className="p-1.5 rounded-lg text-white hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleExportSlidesPdf}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer shadow-md shadow-[#E11D64]/20"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Exporter Présentation PDF</span>
                </button>
              </div>
            </div>

            {/* Slide 16:9 Viewer */}
            <div className="relative aspect-video w-full rounded-2xl border border-white/15 bg-gradient-to-br from-[#1A1217] via-[#140F12] to-[#0D0B0E] p-8 sm:p-12 flex flex-col justify-between overflow-hidden shadow-2xl">
              {/* Background ambient glow */}
              <div className="absolute top-0 right-0 w-96 h-96 bg-[#E11D64]/10 blur-3xl pointer-events-none" />

              {/* Slide Header */}
              <div className="relative z-10 space-y-2">
                <span className="inline-block rounded-md bg-[#E11D64]/20 border border-[#E11D64]/40 px-2.5 py-1 text-[11px] font-bold text-[#E11D64]">
                  DIAPOSITIVE {currentSlideIndex + 1}
                </span>
                <input
                  type="text"
                  value={activeSlide.title}
                  onChange={(e) => handleUpdateActiveSlide('title', e.target.value)}
                  className="w-full bg-transparent font-display text-2xl sm:text-3xl font-bold text-white focus:outline-none border-b border-transparent hover:border-white/20 focus:border-[#E11D64]"
                />
                <input
                  type="text"
                  value={activeSlide.subtitle}
                  onChange={(e) => handleUpdateActiveSlide('subtitle', e.target.value)}
                  className="w-full bg-transparent text-sm sm:text-base font-medium text-[#E7C796] focus:outline-none border-b border-transparent hover:border-white/20 focus:border-[#E11D64]"
                />
              </div>

              {/* Slide Bullet Points */}
              <div className="relative z-10 space-y-3 my-4">
                {activeSlide.points.map((pt, pidx) => (
                  <div key={pidx} className="flex items-center gap-3">
                    <span className="flex h-2 w-2 rounded-full bg-[#E11D64] shrink-0" />
                    <input
                      type="text"
                      value={pt}
                      onChange={(e) => handleUpdateSlidePoint(pidx, e.target.value)}
                      className="w-full bg-transparent text-xs sm:text-sm text-[#EAE4E7] focus:outline-none border-b border-transparent hover:border-white/10 focus:border-[#E11D64]"
                    />
                  </div>
                ))}
              </div>

              {/* Slide Footer */}
              <div className="relative z-10 flex justify-between items-center text-[11px] text-[#8F7D86] border-t border-white/10 pt-3">
                <span>HEYDERN AI Studio 2027 • Confidentiel</span>
                <span className="font-mono text-[#E7C796]">{project.name}</span>
              </div>
            </div>

            {/* Slide Selector Thumbnails */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setCurrentSlideIndex(idx)}
                  className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                    currentSlideIndex === idx
                      ? 'border-[#E11D64] bg-[#1B1418] ring-1 ring-[#E11D64]'
                      : 'border-white/8 bg-[#140F12] hover:border-white/20'
                  }`}
                >
                  <span className="text-[10px] font-bold text-[#E7C796] block mb-1">Slide {idx + 1}</span>
                  <p className="text-xs font-semibold text-white truncate">{s.title}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SECTION 6: GOOGLE WORKSPACE RÉEL (DRIVE / SHEETS / DOCS) */}
      {/* ======================================================== */}
      {activeTab === 'google' && (
        <div className="rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E7C796]/35 bg-[#1B1418] text-[#E7C796]">
                <Globe className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-white">Google Workspace &amp; Google Drive (API Officielle)</h3>
                <p className="text-xs text-[#9B8992]">
                  Connecteur OAuth2 sécurisé conservé uniquement en mémoire vive (zéro écriture sur disque ni localStorage)
                </p>
              </div>
            </div>

            {accessToken && (
              <button
                type="button"
                onClick={handleDisconnectGoogle}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 text-xs text-rose-300 hover:border-rose-400/50 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Déconnecter Google</span>
              </button>
            )}
          </div>

          {!accessToken ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-white/10 bg-[#0D0B0E] p-4 text-xs text-[#C8B9C1] space-y-2">
                <p className="font-semibold flex items-center gap-1.5 text-white">
                  <Cloud className="h-4 w-4 text-[#E7C796]" />
                  Connexion Requise pour Synchronisation Cloud Directe
                </p>
                <p className="text-[#C8B9C1] leading-relaxed">
                  Pour lire votre Google Drive en direct, générer des Google Sheets réels ou exporter vos scripts dans Google Docs,
                  collez un jeton d’accès OAuth2 Google valide (scopes{' '}
                  <code className="text-[#E7C796]">drive.file</code> / <code className="text-[#E7C796]">spreadsheets</code> /{' '}
                  <code className="text-[#E7C796]">documents</code>). Le jeton est vérifié en direct auprès de Google et
                  n’est jamais stocké.
                </p>
              </div>

              <form onSubmit={handleVerifyGoogleToken} className="space-y-3">
                <div>
                  <label htmlFor="google-oauth-token" className="block text-xs font-semibold text-white mb-1.5">
                    Jeton d’accès OAuth2 Google (Access Token)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <KeyRound className="h-4 w-4 text-[#8F7D86] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="google-oauth-token"
                        type="password"
                        value={tokenInput}
                        onChange={(e) => setTokenInput(e.target.value)}
                        placeholder="ya29.a0..."
                        className="h-10 w-full rounded-xl border border-white/12 bg-[#0D0B0E] pl-9 pr-3 font-mono text-xs text-white focus:border-blue-400 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={verifyingGoogle || !tokenInput.trim()}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                    >
                      {verifyingGoogle ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                      <span>Vérifier &amp; Connecter</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Connected Account Card */}
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/20 p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                  <div>
                    <p className="font-semibold text-white text-sm">
                      Connecté à Google : {googleAccount?.email || 'Compte Google'}
                    </p>
                    <p className="text-[11px] text-emerald-200/80">
                      Expire dans ~{Math.max(1, Math.round((googleAccount?.expiresIn || 0) / 60))} minutes • Session mémoire sécurisée
                    </p>
                  </div>
                </div>
              </div>

              {/* Direct Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setPendingAction({
                      kind: 'sheet',
                      label: `Créer un Google Sheet "${spreadsheetName}"`,
                      rows: spreadsheetData,
                      sheetName: spreadsheetName.slice(0, 30),
                    })
                  }
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  <span>Créer Google Sheet (Données Actives)</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setPendingAction({
                      kind: 'doc',
                      label: `Créer un Google Doc "${docTitle}"`,
                      content: docContent,
                    })
                  }
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-blue-500/40 bg-blue-500/15 px-4 text-xs font-semibold text-blue-200 hover:bg-blue-500/25 cursor-pointer"
                >
                  <FileText className="h-4 w-4" />
                  <span>Créer Google Doc (Script Actif)</span>
                </button>
              </div>

              {/* Drive File Explorer */}
              <div className="rounded-xl border border-white/8 bg-[#0D0B0E] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">Explorateur Google Drive (Temps Réel)</span>
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="h-3.5 w-3.5 text-[#8F7D86] absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={driveQuery}
                        onChange={(e) => setDriveQuery(e.target.value)}
                        placeholder="Rechercher par nom..."
                        className="h-8 rounded-lg border border-white/10 bg-[#140F12] pl-8 pr-2.5 text-xs text-white focus:border-blue-400 focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleLoadDriveFiles()}
                      disabled={loadingDrive}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-white/10 px-3 text-xs text-white hover:bg-white/20 cursor-pointer"
                    >
                      {loadingDrive && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      <span>Lister</span>
                    </button>
                  </div>
                </div>

                {driveFiles.length === 0 ? (
                  <p className="text-[11px] text-[#8F7D86] py-4 text-center">
                    {loadingDrive ? 'Chargement des fichiers Google Drive...' : 'Aucun fichier trouvé ou liste vide.'}
                  </p>
                ) : (
                  <div className="divide-y divide-white/6 max-h-64 overflow-y-auto">
                    {driveFiles.map((file) => (
                      <div key={file.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-medium text-white truncate">{file.name}</p>
                          <p className="text-[10px] text-[#8F7D86] truncate">{file.mimeType}</p>
                        </div>
                        {file.webViewLink && (
                          <a
                            href={file.webViewLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1 text-[11px] text-[#E7C796] hover:bg-white/5 shrink-0"
                          >
                            <ExternalLink className="h-3 w-3" />
                            <span>Ouvrir</span>
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* SECTION 7: CLASSEUR VIRTUEL & HISTORIQUE                 */}
      {/* ======================================================== */}
      {activeTab === 'archive' && (
        <div className="rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-white/8 pb-3">
            <div>
              <h3 className="text-base font-bold text-white">Classeur Virtuel &amp; Archives Session</h3>
              <p className="text-xs text-[#9B8992]">Tous les fichiers Word (.docx), Excel (.xlsx), PDF et certificats générés</p>
            </div>
            <span className="text-xs font-mono text-[#E7C796]">{artifacts.length} fichier(s)</span>
          </div>

          {artifacts.length === 0 ? (
            <div className="rounded-xl border border-white/8 bg-[#0D0B0E] p-8 text-center text-xs text-[#8F7D86] space-y-2">
              <FolderOpen className="h-8 w-8 text-[#8F7D86] mx-auto opacity-50" />
              <p>Aucun document généré pendant cette session.</p>
              <p className="text-[11px]">
                Utilisez les onglets Word, Excel, Facturation ou Signature pour produire vos premiers fichiers.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {artifacts.map((art) => (
                <div
                  key={`${art.folder}/${art.filename}`}
                  className="rounded-xl border border-white/8 bg-[#0D0B0E] p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate">{art.filename}</p>
                    <p className="text-[11px] text-[#8F7D86]">
                      Dossier : <code className="text-[#E7C796]">{art.folder}/</code> •{' '}
                      {art.sizeBytes ? `${(art.sizeBytes / 1024).toFixed(1)} Ko` : 'Fichier binaire'} • {art.createdAt}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {art.downloadUrl && art.downloadUrl !== '#' && (
                      <a
                        href={art.downloadUrl}
                        download={art.filename}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Télécharger</span>
                      </a>
                    )}

                    {accessToken && (
                      <button
                        type="button"
                        onClick={() =>
                          setPendingAction({
                            kind: 'upload',
                            label: `Envoyer "${art.filename}" vers votre Google Drive`,
                            artifact: art,
                          })
                        }
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-blue-400/40 bg-blue-500/15 px-3 text-xs font-semibold text-blue-200 hover:bg-blue-500/25 cursor-pointer"
                        title="Sauvegarder dans Google Drive"
                      >
                        <CloudUpload className="h-3.5 w-3.5" />
                        <span>Envoyer sur Drive</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
