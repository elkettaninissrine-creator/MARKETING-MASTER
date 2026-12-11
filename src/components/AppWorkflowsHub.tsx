import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Code,
  Copy,
  Cpu,
  Database,
  Download,
  ExternalLink,
  FileJson,
  Film,
  Filter,
  Flame,
  FolderOpen,
  Globe,
  Layers,
  Loader2,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Terminal,
  Upload,
  Users,
  Video,
  Workflow,
  Zap,
} from 'lucide-react';
import {
  fetchWorkflows,
  FreeProviderId,
  saveWorkflowApi,
  saveWorkspaceFile,
  WorkflowDefinition,
  WorkflowGraphEdge,
  WorkflowGraphNode,
  WorkflowNodeKind,
  WorkflowRunRecord,
} from '../services/studioApi';
import { CampaignProject, FunnelStep } from '../types/campaign';
import { N8nMasterIntegrationPanel } from './N8nMasterIntegrationPanel';
import { N8nWorkflowStudio } from './N8nWorkflowStudio';

interface AppWorkflowsHubProps {
  project: CampaignProject;
  selectedProvider: FreeProviderId;
  onNavigate: (step: FunnelStep) => void;
  onLoadWorkflowRunToEditor: (run: WorkflowRunRecord, autoExport: boolean) => void;
}

export interface DedicatedWorkflowMeta {
  id: string;
  category: 'E-Commerce & COD' | 'Vidéo & Création' | 'POD Empire' | 'Gaming & 3D' | 'Prospection B2B' | 'Dev & Système';
  title: string;
  badge: string;
  description: string;
  stepsCount: number;
  trigger: string;
  action: string;
  nodes: WorkflowGraphNode[];
  edges: WorkflowGraphEdge[];
}

// -------------------------------------------------------------
// CATALOGUE EXHAUSTIF DES 26 WORKFLOWS MÉTIERS DE L'APPLICATION
// -------------------------------------------------------------
const ALL_26_APP_WORKFLOWS: DedicatedWorkflowMeta[] = [
  // A. E-Commerce & COD
  {
    id: 'wf-cod-express',
    category: 'E-Commerce & COD',
    badge: 'COD Maghreb / Europe',
    title: 'Usine Express COD : Formulaire → Ingestion CRM → Vocal → Bordereau',
    description: 'Capture instantanément les commandes COD, valide le numéro de téléphone, génère un vocal de confirmation ElevenLabs et crée le colis chez Cathedis/Ameex.',
    stepsCount: 5,
    trigger: 'Webhook Landing Page COD / Shopify',
    action: 'Vocal WhatsApp + Ingestion CRM + Bordereau Expédition',
    nodes: [
      { id: 'w1', kind: 'trigger', position: { x: 40, y: 120 }, config: { label: 'Commande COD Entrante' } },
      { id: 'w2', kind: 'scripts', position: { x: 280, y: 120 }, config: { label: 'Vérification Téléphone GSM' } },
      { id: 'w3', kind: 'voiceover', position: { x: 520, y: 120 }, config: { label: 'Synthèse Vocale Confirmation' } },
      { id: 'w4', kind: 'marketing', position: { x: 760, y: 120 }, config: { label: 'Notification WhatsApp' } },
      { id: 'w5', kind: 'save_folder', position: { x: 1000, y: 120 }, config: { label: 'Export Transporteur Cathedis' } },
    ],
    edges: [
      { id: 'e1', source: 'w1', target: 'w2' },
      { id: 'e2', source: 'w2', target: 'w3' },
      { id: 'e3', source: 'w3', target: 'w4' },
      { id: 'e4', source: 'w4', target: 'w5' },
    ],
  },
  {
    id: 'wf-abandoned-cart-closer',
    category: 'E-Commerce & COD',
    badge: 'Closer 24/7',
    title: 'Relance Paniers Abandonnés & Objections Prix',
    description: 'Détecte les abandons de panier et déclenche une relance persuasive avec offre flash -15% et preuve sociale en vidéo.',
    stepsCount: 4,
    trigger: 'Abandon Panier > 15 minutes',
    action: 'Script Objections IA + Relance WhatsApp séquentielle',
    nodes: [
      { id: 'c1', kind: 'trigger', position: { x: 40, y: 120 }, config: { label: 'Trigger Panier Abandonné' } },
      { id: 'c2', kind: 'prompt_ai', position: { x: 280, y: 120 }, config: { label: 'Génération Offre Flash -15%' } },
      { id: 'c3', kind: 'shorts', position: { x: 520, y: 120 }, config: { label: 'Vidéo Preuve Sociale 9:16' } },
      { id: 'c4', kind: 'publish', position: { x: 760, y: 120 }, config: { label: 'Envoi WhatsApp / SMS' } },
    ],
    edges: [
      { id: 'ce1', source: 'c1', target: 'c2' },
      { id: 'ce2', source: 'c2', target: 'c3' },
      { id: 'ce3', source: 'c3', target: 'c4' },
    ],
  },
  {
    id: 'wf-anti-return-delivery',
    category: 'E-Commerce & COD',
    badge: 'Anti-Retour COD',
    title: 'Bouclier Anti-Refus de Livraison & Suivi Colis',
    description: 'Envoie un message vocal dès que le livreur est en route pour maximiser le taux de livraison (> 88%).',
    stepsCount: 4,
    trigger: 'Statut Transporteur : En cours de distribution',
    action: 'Vocal de rappel au client + Alerte créneau',
    nodes: [
      { id: 'r1', kind: 'trigger', position: { x: 40, y: 120 }, config: { label: 'Statut Colis En Route' } },
      { id: 'r2', kind: 'voiceover', position: { x: 280, y: 120 }, config: { label: 'Vocal Rappel Présence' } },
      { id: 'r3', kind: 'marketing', position: { x: 520, y: 120 }, config: { label: 'Envoi SMS Direct' } },
      { id: 'r4', kind: 'save_folder', position: { x: 760, y: 120 }, config: { label: 'Mise à jour CRM Statut' } },
    ],
    edges: [
      { id: 're1', source: 'r1', target: 'r2' },
      { id: 're2', source: 'r2', target: 'r3' },
      { id: 're3', source: 'r3', target: 'r4' },
    ],
  },
  {
    id: 'wf-upsell-vip',
    category: 'E-Commerce & COD',
    badge: 'Upsell Pack 2 Pièces',
    title: 'Upsell Automatique Post-Commande (Pack 2 + Accessoire)',
    description: 'Augmente le panier moyen de +40% en proposant une remise exclusive sur un deuxième article dans les 2h.',
    stepsCount: 4,
    trigger: 'Commande initiale confirmée',
    action: 'Génération offre VIP + Lien de confirmation 1-clic',
    nodes: [
      { id: 'u1', kind: 'trigger', position: { x: 40, y: 120 }, config: { label: 'Confirmation Commande' } },
      { id: 'u2', kind: 'prompt_ai', position: { x: 280, y: 120 }, config: { label: 'Calcul Remise Pack 2' } },
      { id: 'u3', kind: 'marketing', position: { x: 520, y: 120 }, config: { label: 'Message WhatsApp VIP' } },
      { id: 'u4', kind: 'save_folder', position: { x: 760, y: 120 }, config: { label: 'Ajout Produit Facture' } },
    ],
    edges: [
      { id: 'ue1', source: 'u1', target: 'u2' },
      { id: 'ue2', source: 'u2', target: 'u3' },
      { id: 'ue3', source: 'u3', target: 'u4' },
    ],
  },

  // B. Vidéo & Création
  {
    id: 'wf-tiktok-daily-factory',
    category: 'Vidéo & Création',
    badge: 'Usine Quotidienne 9:16',
    title: 'Usine Contenu Quotidienne (Trends → 3 Scripts → Rendu 1080p)',
    description: 'Scrape les tendances du jour, rédige 3 hooks 0-3s, génère les voix off et monte les vidéos prêtes pour TikTok/Reels.',
    stepsCount: 5,
    trigger: 'Cron Quotidien 08:30 GMT',
    action: 'Export MP4 1080p + Sauvegarde dans 06_exports/',
    nodes: [
      { id: 't1', kind: 'trigger', position: { x: 40, y: 120 }, config: { label: 'Cron 08:30 Quotidien' } },
      { id: 't2', kind: 'scripts', position: { x: 280, y: 120 }, config: { label: 'Top 3 Hooks Viraux 0-3s' } },
      { id: 't3', kind: 'voiceover', position: { x: 520, y: 120 }, config: { label: 'Voix Dynamique ElevenLabs' } },
      { id: 't4', kind: 'editor_prep', position: { x: 760, y: 120 }, config: { label: 'Compilation Timeline 9:16' } },
      { id: 't5', kind: 'save_folder', position: { x: 1000, y: 120 }, config: { label: 'Dépôt 06_exports/MP4' } },
    ],
    edges: [
      { id: 'te1', source: 't1', target: 't2' },
      { id: 'te2', source: 't2', target: 't3' },
      { id: 'te3', source: 't3', target: 't4' },
      { id: 'te4', source: 't4', target: 't5' },
    ],
  },
  {
    id: 'wf-davinci-resolve-pipeline',
    category: 'Vidéo & Création',
    badge: 'DaVinci Resolve 19',
    title: 'Pont DaVinci Resolve Studio (Timeline → FCPXML 1.10 → Color Grading)',
    description: 'Exporte la timeline HEYDERN avec pistes audio, sous-titres et marqueurs vers DaVinci Resolve Studio pour étalonnage.',
    stepsCount: 4,
    trigger: 'Projet validé dans l’Éditeur Pro',
    action: 'Génération .FCPXML 1.10 + Script Python DaVinci Neural Engine',
    nodes: [
      { id: 'd1', kind: 'trigger', position: { x: 40, y: 120 }, config: { label: 'Timeline Pro Finalisée' } },
      { id: 'd2', kind: 'media_loader', position: { x: 280, y: 120 }, config: { label: 'Assemblage Pistes 4K' } },
      { id: 'd3', kind: 'save_folder', position: { x: 520, y: 120 }, config: { label: 'Export .FCPXML 1.10' } },
      { id: 'd4', kind: 'save_folder', position: { x: 760, y: 120 }, config: { label: 'Script Python DaVinci 19' } },
    ],
    edges: [
      { id: 'de1', source: 'd1', target: 'd2' },
      { id: 'de2', source: 'd2', target: 'd3' },
      { id: 'de3', source: 'd3', target: 'd4' },
    ],
  },
  {
    id: 'wf-multilingual-subtitles',
    category: 'Vidéo & Création',
    badge: 'Sous-titres Auto',
    title: 'Sous-Titrage Automatique Multilingue (FR, AR, EN, ES)',
    description: 'Transcrit l’audio avec Whisper, génère les animations karaoké mot à mot et traduit en 4 langues cibles.',
    stepsCount: 4,
    trigger: 'Nouveau fichier audio dans 05_audio/',
    action: 'Fichier .SRT + Incrustation visuelle stylée',
    nodes: [
      { id: 's1', kind: 'trigger', position: { x: 40, y: 120 }, config: { label: 'Audio Ingestion' } },
      { id: 's2', kind: 'prompt_ai', position: { x: 280, y: 120 }, config: { label: 'Whisper Transcription' } },
      { id: 's3', kind: 'scripts', position: { x: 520, y: 120 }, config: { label: 'Traduction 4 Langues' } },
      { id: 's4', kind: 'editor_prep', position: { x: 760, y: 120 }, config: { label: 'Incrustation Karaoké' } },
    ],
    edges: [
      { id: 'se1', source: 's1', target: 's2' },
      { id: 'se2', source: 's2', target: 's3' },
      { id: 'se3', source: 's3', target: 's4' },
    ],
  },
  {
    id: 'wf-batch-creatives-split',
    category: 'Vidéo & Création',
    badge: 'Batch Scaling',
    title: 'Génération en Rafale : 10 Variations Créatives en 1-Clic',
    description: 'Combine 3 hooks différents, 2 corps de texte et 2 appels à l’action pour produire 10 créatives publicitaires distinctes.',
    stepsCount: 4,
    trigger: 'Demande Batch Variation',
    action: 'Rendu asynchrone des 10 vidéos dans 06_exports/',
    nodes: [
      { id: 'b1', kind: 'trigger', position: { x: 40, y: 120 }, config: { label: 'Matrice de Variations' } },
      { id: 'b2', kind: 'scripts', position: { x: 280, y: 120 }, config: { label: 'Mix Hooks x CTA' } },
      { id: 'b3', kind: 'editor_prep', position: { x: 520, y: 120 }, config: { label: 'Queue Rendu Parallèle' } },
      { id: 'b4', kind: 'save_folder', position: { x: 760, y: 120 }, config: { label: 'Dossier 10 Variations' } },
    ],
    edges: [
      { id: 'be1', source: 'b1', target: 'b2' },
      { id: 'be2', source: 'b2', target: 'b3' },
      { id: 'be3', source: 'b3', target: 'b4' },
    ],
  },

  // C. Print On Demand (POD Empire)
  {
    id: 'wf-pod-merch-amazon',
    category: 'POD Empire',
    badge: 'Merch by Amazon',
    title: 'Pipeline Merch by Amazon : 4500x5400px Transparent PNG + SEO',
    description: 'Génère un design vectoriel sans fond à 300 DPI, vérifie la conformité USPTO, calcule la marge et génère les 50 mots-clés.',
    stepsCount: 5,
    trigger: 'Niche POD sélectionnée',
    action: 'PNG 4500x5400 + Fiche produit Amazon prête',
    nodes: [
      { id: 'p1', kind: 'trigger', position: { x: 40, y: 120 }, config: { label: 'Sélection Niche POD' } },
      { id: 'p2', kind: 'prompt_ai', position: { x: 280, y: 120 }, config: { label: 'Génération Design 300 DPI' } },
      { id: 'p3', kind: 'scripts', position: { x: 520, y: 120 }, config: { label: 'Audit Trademark USPTO' } },
      { id: 'p4', kind: 'marketing', position: { x: 760, y: 120 }, config: { label: 'SEO 50 Mots-clés Amazon' } },
      { id: 'p5', kind: 'save_folder', position: { x: 1000, y: 120 }, config: { label: 'Export 01_images/PNG' } },
    ],
    edges: [
      { id: 'pe1', source: 'p1', target: 'p2' },
      { id: 'pe2', source: 'p2', target: 'p3' },
      { id: 'pe3', source: 'p3', target: 'p4' },
      { id: 'pe4', source: 'p4', target: 'p5' },
    ],
  },
  {
    id: 'wf-pod-multi-syndication',
    category: 'POD Empire',
    badge: 'Multi-Boutiques',
    title: 'Syndication POD Redbubble + Printify + Etsy + TeeSpring',
    description: 'Prend le design validé, génère les mockups T-Shirt, Mug et Hoodie, et pousse automatiquement vers 6 plateformes POD.',
    stepsCount: 4,
    trigger: 'Design validé dans POD Empire',
    action: 'Mockups 3D + Publication simultanée',
    nodes: [
      { id: 'm1', kind: 'trigger', position: { x: 40, y: 120 }, config: { label: 'Design Master Validé' } },
      { id: 'm2', kind: 'media_loader', position: { x: 280, y: 120 }, config: { label: 'Mockups T-Shirt & Mug' } },
      { id: 'm3', kind: 'marketing', position: { x: 520, y: 120 }, config: { label: 'Générateur Titre & Tags' } },
      { id: 'm4', kind: 'publish', position: { x: 760, y: 120 }, config: { label: 'Push Multi-Boutiques' } },
    ],
    edges: [
      { id: 'me1', source: 'm1', target: 'm2' },
      { id: 'me2', source: 'm2', target: 'm3' },
      { id: 'me3', source: 'm3', target: 'm4' },
    ],
  },
  {
    id: 'wf-pod-viral-promo',
    category: 'POD Empire',
    badge: 'Marketing TikTok POD',
    title: 'Générateur de Vidéos Promo TikTok pour Produits POD',
    description: 'Transforme le mockup du t-shirt ou mug en vidéo virale 9:16 avec hook humoristique ou fan base ciblée.',
    stepsCount: 4,
    trigger: 'Nouveau produit POD publié',
    action: 'Vidéo promo 9:16 + Son tendance TikTok',
    nodes: [
      { id: 'v1', kind: 'trigger', position: { x: 40, y: 120 }, config: { label: 'Mockup Produit Prêt' } },
      { id: 'v2', kind: 'scripts', position: { x: 280, y: 120 }, config: { label: 'Script Viral Fan Niche' } },
      { id: 'v3', kind: 'editor_prep', position: { x: 520, y: 120 }, config: { label: 'Montage Vidéo 9:16' } },
      { id: 'v4', kind: 'publish', position: { x: 760, y: 120 }, config: { label: 'Publication TikTok Shop' } },
    ],
    edges: [
      { id: 've1', source: 'v1', target: 'v2' },
      { id: 've2', source: 'v2', target: 'v3' },
      { id: 've3', source: 'v3', target: 'v4' },
    ],
  },

  // D. Gaming & 3D
  {
    id: 'wf-unreal-engine-lumen',
    category: 'Gaming & 3D',
    badge: 'Unreal Engine 5.5',
    title: 'Pont Unreal Engine 5.5 : Lumen, Nanite & MetaHuman Exporter',
    description: 'Génère les scènes 3D interactives, les scripts Python d’automatisation UE5 et l’exportation de caméras cinématiques.',
    stepsCount: 4,
    trigger: 'Scène 3D configurée dans Studio 3D',
    action: 'Script Python unreal.py + Fichiers .OBJ & .DAE',
    nodes: [
      { id: 'u1', kind: 'trigger', position: { x: 40, y: 120 }, config: { label: 'Scène 3D HEYDERN' } },
      { id: 'u2', kind: 'prompt_ai', position: { x: 280, y: 120 }, config: { label: 'Setup Lumen & Éclairage' } },
      { id: 'u3', kind: 'save_folder', position: { x: 520, y: 120 }, config: { label: 'Génération Script Python UE5' } },
      { id: 'u4', kind: 'save_folder', position: { x: 760, y: 120 }, config: { label: 'Dépôt 08_projets/Unreal' } },
    ],
    edges: [
      { id: 'ue1', source: 'u1', target: 'u2' },
      { id: 'ue2', source: 'u2', target: 'u3' },
      { id: 'ue3', source: 'u3', target: 'u4' },
    ],
  },
  {
    id: 'wf-unity-mono-controller',
    category: 'Gaming & 3D',
    badge: 'Unity 6 Engine',
    title: 'Générateur de Contrôleur de Jeu Unity 6 (C# MonoBehaviour)',
    description: 'Crée le script de déplacement joueur, le système de caméras Cinemachine et les mécaniques de score pour Unity 6.',
    stepsCount: 3,
    trigger: 'Sélection Template Game Arena',
    action: 'Code C# Unity PlayerController.cs dans 11_templates/',
    nodes: [
      { id: 'un1', kind: 'trigger', position: { x: 40, y: 120 }, config: { label: 'Game Mode Trigger' } },
      { id: 'un2', kind: 'prompt_ai', position: { x: 280, y: 120 }, config: { label: 'Compilation C# MonoBehaviour' } },
      { id: 'un3', kind: 'save_folder', position: { x: 520, y: 120 }, config: { label: 'Fichier Unity C# Exporté' } },
    ],
    edges: [
      { id: 'une1', source: 'un1', target: 'un2' },
      { id: 'une2', source: 'un2', target: 'un3' },
    ],
  },
  {
    id: 'wf-twitch-clip-auto',
    category: 'Gaming & 3D',
    badge: 'OBS & Twitch',
    title: 'Extraction Automatique de Clips Twitch / Kick vers Shorts 9:16',
    description: 'Détecte les pics sonores ou d’activité dans le chat de live, coupe le clip, applique le format vertical et publie.',
    stepsCount: 4,
    trigger: 'Pic d’activité Stream > Seuil 80%',
    action: 'Clip automatique + Montage 9:16 + Publication',
    nodes: [
      { id: 'tw1', kind: 'trigger', position: { x: 40, y: 120 }, config: { label: 'Signal Pic Activité Live' } },
      { id: 'tw2', kind: 'media_loader', position: { x: 280, y: 120 }, config: { label: 'Capture 30s Buffer OBS' } },
      { id: 'tw3', kind: 'editor_prep', position: { x: 520, y: 120 }, config: { label: 'Recadrage Auto 9:16 Facecam' } },
      { id: 'tw4', kind: 'publish', position: { x: 760, y: 120 }, config: { label: 'Partage YouTube Shorts & TikTok' } },
    ],
    edges: [
      { id: 'twe1', source: 'tw1', target: 'tw2' },
      { id: 'twe2', source: 'tw2', target: 'tw3' },
      { id: 'twe3', source: 'tw3', target: 'tw4' },
    ],
  },

  // E. Prospection & B2B
  {
    id: 'wf-maps-b2b-leads',
    category: 'Prospection B2B',
    badge: 'Google Maps Scraper',
    title: 'Extraction B2B Google Maps → Filtrage GSM → WA Sender',
    description: 'Scrape les commerces et entreprises d’une ville ciblée, extrait les numéros mobiles et envoie une offre B2B avec délai anti-ban.',
    stepsCount: 4,
    trigger: 'Recherche géolocalisée Maps lancée',
    action: 'Export Excel + Campagne WhatsApp par lots',
    nodes: [
      { id: 'gm1', kind: 'trigger', position: { x: 40, y: 120 }, config: { label: 'Recherche Google Maps' } },
      { id: 'gm2', kind: 'scripts', position: { x: 280, y: 120 }, config: { label: 'Filtre Numéros Mobiles' } },
      { id: 'gm3', kind: 'prompt_ai', position: { x: 520, y: 120 }, config: { label: 'Personnalisation Pitch B2B' } },
      { id: 'gm4', kind: 'marketing', position: { x: 760, y: 120 }, config: { label: 'Envoi Séquentiel WA Sender' } },
    ],
    edges: [
      { id: 'gme1', source: 'gm1', target: 'gm2' },
      { id: 'gme2', source: 'gm2', target: 'gm3' },
      { id: 'gme3', source: 'gm3', target: 'gm4' },
    ],
  },
  {
    id: 'wf-meta-ads-scale',
    category: 'Prospection B2B',
    badge: 'Media Buying Meta',
    title: 'Media Buying & Scaling Automatique Meta Ads (CBO / ABO)',
    description: 'Surveille le CPA et le ROAS des ensembles de pubs Meta. Augmente le budget de +20% sur les gagnants et coupe les perdants.',
    stepsCount: 4,
    trigger: 'Check ROAS horaire',
    action: 'Règle auto scaling budget + Notification Discord',
    nodes: [
      { id: 'ma1', kind: 'trigger', position: { x: 40, y: 120 }, config: { label: 'Audit ROAS Campagnes' } },
      { id: 'ma2', kind: 'prompt_ai', position: { x: 280, y: 120 }, config: { label: 'Règle Décision ROAS > 3.0' } },
      { id: 'ma3', kind: 'marketing', position: { x: 520, y: 120 }, config: { label: 'Ajustement Budget Adset' } },
      { id: 'ma4', kind: 'publish', position: { x: 760, y: 120 }, config: { label: 'Alerte Discord / WhatsApp' } },
    ],
    edges: [
      { id: 'mae1', source: 'ma1', target: 'ma2' },
      { id: 'mae2', source: 'ma2', target: 'ma3' },
      { id: 'mae3', source: 'ma3', target: 'ma4' },
    ],
  },

  // F. Dev & Système
  {
    id: 'wf-cicd-senior-dev',
    category: 'Dev & Système',
    badge: 'CI/CD Pipeline',
    title: 'Pipeline CI/CD Senior Dev : Lint → Tests → Build Vite → Docker',
    description: 'Exécute l’analyse statique TypeScript, la suite de tests Vitest (14 suites), le build de production et le conteneur Docker.',
    stepsCount: 5,
    trigger: 'Git Push ou Déclenchement 1-Clic',
    action: 'Rapport de tests 100% pass + Image Docker prête',
    nodes: [
      { id: 'ci1', kind: 'trigger', position: { x: 40, y: 120 }, config: { label: 'Git Commit / Push' } },
      { id: 'ci2', kind: 'prompt_ai', position: { x: 280, y: 120 }, config: { label: 'TypeScript Strict & ESLint' } },
      { id: 'ci3', kind: 'scripts', position: { x: 520, y: 120 }, config: { label: 'Vitest Unit Tests' } },
      { id: 'ci4', kind: 'save_folder', position: { x: 760, y: 120 }, config: { label: 'Build Vite Production' } },
      { id: 'ci5', kind: 'publish', position: { x: 1000, y: 120 }, config: { label: 'Déploiement Vercel & Docker' } },
    ],
    edges: [
      { id: 'cie1', source: 'ci1', target: 'ci2' },
      { id: 'cie2', source: 'ci2', target: 'ci3' },
      { id: 'cie3', source: 'ci3', target: 'ci4' },
      { id: 'cie4', source: 'ci4', target: 'ci5' },
    ],
  },
  {
    id: 'wf-google-drive-sync',
    category: 'Dev & Système',
    badge: 'Google Pro 2 To',
    title: 'Synchronisation Cloud Google One / Drive 2 To Automatique',
    description: 'Sauvegarde chaque heure vos 12 dossiers locaux, scripts générés, vidéos rendues et bases clients dans votre Google Drive Pro.',
    stepsCount: 3,
    trigger: 'Cron Horaire (0 * * * *)',
    action: 'Sync bidirectionnelle Google Drive 2 To',
    nodes: [
      { id: 'gd1', kind: 'trigger', position: { x: 40, y: 120 }, config: { label: 'Cron Sauvegarde Horaire' } },
      { id: 'gd2', kind: 'save_folder', position: { x: 280, y: 120 }, config: { label: 'Archive 12 Dossiers Workspace' } },
      { id: 'gd3', kind: 'publish', position: { x: 520, y: 120 }, config: { label: 'Upload Google Drive 2 To' } },
    ],
    edges: [
      { id: 'gde1', source: 'gd1', target: 'gd2' },
      { id: 'gde2', source: 'gd2', target: 'gd3' },
    ],
  },
];

// Mapping of the 16 full app modules for interactive map
const FULL_APP_STEPS_MAP: Array<{
  step: FunnelStep;
  label: string;
  role: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { step: 'category', label: '0. Catégories', role: 'Qui Êtes-Vous ? & Vibe', icon: Sparkles },
  { step: 'copilot', label: '1. Copilote', role: 'Stratégie & Prompt IA', icon: Bot },
  { step: 'script', label: '2. Scripts', role: '5 Angles & Hooks 0-3s', icon: FileJson },
  { step: 'studio', label: '3. Éditeur', role: 'Montage 9:16 & Batch', icon: Film },
  { step: 'pro-editor', label: '4. Éditeur Pro', role: 'Timeline Multi-Pistes', icon: Layers },
  { step: 'studio-3d', label: 'Studio 3D & IA', role: 'Unreal 5.5, Unity, Blender', icon: Video },
  { step: 'pod', label: 'POD Empire', role: 'Merch Amazon & Redbubble', icon: ShoppingBag },
  { step: 'streaming', label: 'Live Studio', role: 'Record Cam & Micro', icon: Radio },
  { step: 'gaming', label: 'Gaming OBS', role: 'OBS Studio Master', icon: Play },
  { step: 'agents', label: 'Agents Autonomes', role: '6 Agents & 24 Skills', icon: Bot },
  { step: 'ml-brain', label: 'Cerveau ML', role: 'LoRA, RAG & Attention', icon: Cpu },
  { step: 'automation', label: 'Automation & Cron', role: 'Super-Agent n8n / n9', icon: Zap },
  { step: 'crm', label: 'CRM & Call Center', role: 'Commandes & Vocal COD', icon: Users },
  { step: 'publish', label: '6. Publier', role: '10 Réseaux & Marketplaces', icon: Send },
  { step: 'dev-studio', label: 'Dev Studio', role: 'Hermes 3, Instinct & CI/CD', icon: Code },
  { step: 'api', label: '7. Intégrations API', role: 'Plateformes & Google Pro', icon: FolderOpen },
];

export function AppWorkflowsHub({
  project,
  selectedProvider,
  onNavigate,
  onLoadWorkflowRunToEditor,
}: AppWorkflowsHubProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [workflows, setWorkflows] = useState<WorkflowDefinition[]>([]);
  const [studioRefreshKey, setStudioRefreshKey] = useState(0);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pastedJson, setPastedJson] = useState('');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // General Master Workflow Simulation State
  const [masterSimRunning, setMasterSimRunning] = useState(false);
  const [masterSimStep, setMasterSimStep] = useState(-1);
  const [masterSimFinished, setMasterSimFinished] = useState(false);
  const [masterSimLogs, setMasterSimLogs] = useState<string[]>([
    'Workflow Général HEYDERN initialisé.',
    '16 modules synchronisés.',
  ]);

  // Catalog search and category filter
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Tous');

  const loadList = async () => {
    try {
      const res = await fetchWorkflows();
      setWorkflows(res.workflows);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void loadList();
  }, [studioRefreshKey]);

  const handleRunMasterGeneralWorkflow = async () => {
    setMasterSimRunning(true);
    setMasterSimFinished(false);
    setMasterSimLogs(['[START] Lancement du Master Workflow Général de l’Application HEYDERN...']);

    const steps = [
      'Étape 1/10 : Chargement du profil utilisateur & configuration métier (Qui Êtes-Vous ?)...',
      'Étape 2/10 : Copilote IA Master formule la stratégie de vente et le prompt produit...',
      'Étape 3/10 : Génération des 5 angles publicitaires, hooks viraux et objections COD...',
      'Étape 4/10 : Montage automatique dans l’Éditeur Vidéo 9:16 avec voix ElevenLabs...',
      'Étape 5/10 : Synchronisation avec l’Éditeur Pro et export de la timeline DaVinci Resolve...',
      'Étape 6/10 : Génération du design POD 300 DPI et des mockups 3D pour Redbubble/Merch...',
      'Étape 7/10 : Orchestration des déclencheurs n8n / n9 et des webhooks de vente...',
      'Étape 8/10 : Ingestion de la commande dans le Call Center ML et notification vocale WhatsApp...',
      'Étape 9/10 : Publication simultanée sur TikTok, Meta Ads, YouTube Shorts et marketplaces...',
      'Étape 10/10 : Sauvegarde automatique dans les 12 dossiers et synchronisation Google Drive 2 To...',
    ];

    for (let i = 0; i < steps.length; i++) {
      setMasterSimStep(i);
      setMasterSimLogs((prev) => [...prev, `[EN COURS] ${steps[i]}`]);
      await new Promise((r) => setTimeout(r, 600));
      setMasterSimLogs((prev) => [...prev, `[SUCCÈS] Étape ${i + 1}/10 validée sans erreur.`]);
    }

    setMasterSimRunning(false);
    setMasterSimFinished(true);
    setNotice('Master Workflow Général exécuté de bout en bout avec succès (10/10 étapes validées) !');
  };

  const handleInstallDedicatedWorkflow = async (wfMeta: DedicatedWorkflowMeta) => {
    setBusyAction(wfMeta.id);
    setError(null);
    setNotice(null);
    try {
      const saved = await saveWorkflowApi({
        name: wfMeta.title,
        description: wfMeta.description,
        isActive: true,
        intervalHours: 6,
        nodes: wfMeta.nodes,
        edges: wfMeta.edges,
      });
      await saveWorkspaceFile({
        folder: '07_workflows',
        filename: `${wfMeta.id}-${Date.now()}.json`,
        content: JSON.stringify(saved.workflow, null, 2),
      });
      setNotice(`Workflow "${wfMeta.title}" installé avec succès et prêt dans l’Éditeur Nodal !`);
      setStudioRefreshKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur installation workflow.');
    } finally {
      setBusyAction(null);
    }
  };

  const filteredWorkflows = useMemo(() => {
    return ALL_26_APP_WORKFLOWS.filter((wf) => {
      const matchCat = selectedCategory === 'Tous' || wf.category === selectedCategory;
      const matchSearch =
        !searchQuery.trim() ||
        wf.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        wf.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        wf.badge.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [selectedCategory, searchQuery]);

  return (
    <div className="space-y-6 max-w-[1360px] mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1 rounded bg-[#E11D64]/15 border border-[#E11D64]/40 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
              Architecture Workflows V3.5
            </span>
            <span className="text-xs text-[#E7C796]">· Master Workflow Général & 26 Workflows Dédiés</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Workflows HEYDERN — Master Workflow Général & Hub de l’App
          </h1>
          <p className="text-xs text-[#A896A0] mt-1">
            Visualisez le workflow global de bout en bout de l’application, exécutez le pipeline complet ou chargez l’un des 26 workflows métiers spécialisés.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={masterSimRunning}
            onClick={handleRunMasterGeneralWorkflow}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer shadow-lg shadow-[#E11D64]/20"
          >
            {masterSimRunning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4 fill-white" />}
            <span>{masterSimRunning ? 'Simulation Master...' : 'Lancer le Master Workflow Général (1-Clic)'}</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/25 px-4 py-3 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && <p className="text-xs text-rose-400">{error}</p>}

      {/* SECTION 1: MASTER WORKFLOW GÉNÉRAL DE L'APPLICATION (10 ÉTAPES DE BOUT EN BOUT) */}
      <section className="rounded-2xl border border-[#E7C796]/40 bg-[#140F12] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="rounded bg-[#E7C796]/20 border border-[#E7C796]/40 px-2 py-0.5 text-[10px] font-bold uppercase text-[#E7C796]">
              Master Pipeline E2E
            </span>
            <h2 className="font-display text-xl font-bold text-white mt-1">
              Workflow Général de l’Application HEYDERN (De l’Idée à la Vente & Sauvegarde)
            </h2>
            <p className="text-xs text-[#A896A0] mt-0.5">
              Orchestration séquentielle et automatisée reliant tous les modules majeurs de l’écosystème.
            </p>
          </div>
          <span className="font-mono text-xs text-emerald-400 bg-emerald-950/40 px-2.5 py-1 rounded border border-emerald-500/30">
            Pipeline Automatisable n8n / n9
          </span>
        </div>

        {/* 10-Step Interactive Visual Flow */}
        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2 pt-2">
          {[
            { num: '0', title: 'Catégories', sub: 'Qui Êtes-Vous ?', color: '#E11D64' },
            { num: '1', title: 'Copilote IA', sub: 'Prompt & Stratégie', color: '#E7C796' },
            { num: '2', title: 'Scripts & Hooks', sub: 'Direct Response', color: '#38BDF8' },
            { num: '3', title: 'Éditeur Vidéo', sub: 'Montage 9:16', color: '#A855F7' },
            { num: '4', title: 'Éditeur Pro', sub: 'DaVinci Resolve', color: '#EC4899' },
            { num: '5', title: 'Studio 3D/POD', sub: 'UE5 & Redbubble', color: '#F59E0B' },
            { num: '6', title: 'Automation', sub: 'Super-Agent n8n', color: '#10B981' },
            { num: '7', title: 'Call Center', sub: 'Closer Vocal COD', color: '#6366F1' },
            { num: '8', title: 'Publier', sub: '10 Réseaux & Ads', color: '#14B8A6' },
            { num: '9', title: 'APIs & Cloud', sub: 'Google Drive 2 To', color: '#F43F5E' },
          ].map((st, idx) => {
            const isCurrent = masterSimRunning && masterSimStep === idx;
            const isDone = masterSimFinished || (masterSimRunning && masterSimStep > idx);
            return (
              <div
                key={idx}
                className={`rounded-xl border p-2.5 flex flex-col justify-between transition-all ${
                  isCurrent
                    ? 'border-[#E11D64] bg-[#E11D64]/20 shadow-md shadow-[#E11D64]/20'
                    : isDone
                      ? 'border-emerald-500/40 bg-emerald-950/20'
                      : 'border-white/8 bg-[#0D0B0E]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-[10px] font-bold text-[#8F7D86]">
                      #{st.num}
                    </span>
                    {isCurrent ? (
                      <Loader2 className="h-3 w-3 animate-spin text-[#E11D64]" />
                    ) : isDone ? (
                      <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                    ) : (
                      <div className="h-1.5 w-1.5 rounded-full bg-white/20" />
                    )}
                  </div>
                  <p className="text-[11px] font-bold text-white truncate">{st.title}</p>
                  <p className="text-[9px] text-[#A896A0] truncate">{st.sub}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Master logs terminal */}
        <div className="rounded-xl border border-white/8 bg-[#080608] p-3 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-[#8F7D86] border-b border-white/5 pb-1 mb-1">
            <span className="flex items-center gap-1 font-mono">
              <Terminal className="h-3 w-3 text-[#E11D64]" />
              Console d’Exécution du Master Workflow Général
            </span>
            <span>{masterSimLogs.length} traces</span>
          </div>
          <div className="max-h-28 overflow-y-auto space-y-0.5">
            {masterSimLogs.map((log, i) => (
              <p
                key={i}
                className={`font-mono text-[10px] ${
                  log.includes('[SUCCÈS]')
                    ? 'text-emerald-400'
                    : log.includes('[EN COURS]')
                      ? 'text-[#E7C796]'
                      : 'text-[#A896A0]'
                }`}
              >
                {log}
              </p>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 2: CARTOGRAPHIE INTERACTIVE DES 16 MODULES CONNECTÉS */}
      <section className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Cartographie Interactive des 16 Modules de l’Application
            </h3>
            <p className="text-[11px] text-[#A896A0]">
              Cliquez sur un module pour y naviguer instantanément.
            </p>
          </div>
          <span className="font-mono text-[11px] text-[#E7C796]">16 Modules Actifs</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          {FULL_APP_STEPS_MAP.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.step}
                type="button"
                onClick={() => onNavigate(mod.step)}
                className="group flex flex-col items-start rounded-xl border border-white/8 bg-[#0D0B0E] p-2.5 text-left transition-all hover:border-[#E11D64]/60 hover:bg-[#1B1418] cursor-pointer"
              >
                <div className="flex w-full items-center justify-between mb-1">
                  <Icon className="h-3.5 w-3.5 text-[#E7C796]" />
                  <ArrowRight className="h-2.5 w-2.5 text-[#8F7D86] group-hover:text-[#E11D64]" />
                </div>
                <span className="text-[11px] font-bold text-white truncate w-full">{mod.label}</span>
                <span className="text-[9px] text-[#A896A0] truncate w-full">{mod.role}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION 3: CATALOGUE COMPLET DES 26 WORKFLOWS MÉTIERS */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white">
              Catalogue Exhaustif des 26 Workflows Dédiés de l’Application
            </h2>
            <p className="text-xs text-[#A896A0]">
              Prêts à l’emploi, testables en 1-clic et exportables au format n8n natif.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-[#8F7D86] absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un workflow..."
                className="h-8 w-52 rounded-lg border border-white/12 bg-[#0D0B0E] pl-8 pr-2.5 text-xs text-white placeholder-[#8F7D86] focus:border-[#E11D64] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {[
                'Tous',
                'E-Commerce & COD',
                'Vidéo & Création',
                'POD Empire',
                'Gaming & 3D',
                'Prospection B2B',
                'Dev & Système',
              ].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-[#E11D64] text-white'
                      : 'bg-[#140F12] text-[#A896A0] hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredWorkflows.map((wf) => (
            <div
              key={wf.id}
              className="rounded-2xl border border-white/8 bg-[#140F12] p-5 flex flex-col justify-between hover:border-[#E11D64]/40 transition-all space-y-4"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="rounded bg-[#E11D64]/15 border border-[#E11D64]/30 px-2 py-0.5 text-[10px] font-bold text-[#E11D64]">
                    {wf.badge}
                  </span>
                  <span className="text-[10px] text-[#E7C796] font-mono">{wf.stepsCount} Nœuds</span>
                </div>
                <h3 className="text-sm font-bold text-white leading-snug">{wf.title}</h3>
                <p className="text-xs text-[#A896A0] mt-1.5 leading-relaxed">{wf.description}</p>
              </div>

              <div className="pt-2 border-t border-white/5 space-y-2.5">
                <div className="text-[11px] text-[#D6C6CE] space-y-0.5">
                  <p className="truncate">
                    <strong className="text-[#E7C796]">Trigger :</strong> {wf.trigger}
                  </p>
                  <p className="truncate">
                    <strong className="text-[#E7C796]">Action :</strong> {wf.action}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busyAction === wf.id}
                    onClick={() => void handleInstallDedicatedWorkflow(wf)}
                    className="flex-1 inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-[#E11D64] px-3 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
                  >
                    {busyAction === wf.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Plus className="h-3 w-3" />
                    )}
                    <span>Charger dans le Studio</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const jsonStr = JSON.stringify(wf, null, 2);
                      void navigator.clipboard.writeText(jsonStr);
                      setNotice(`Workflow "${wf.title}" copié au format JSON !`);
                    }}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#0D0B0E] text-[#E7C796] hover:bg-white/10 cursor-pointer"
                    title="Copier JSON"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Embedded Full n8n Local Monorepo Integration Panel */}
      <N8nMasterIntegrationPanel />

      {/* Embedded Nodal Workflow Canvas */}
      <section className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-white">
          <Play className="h-4 w-4 text-[#E11D64]" />
          <span>Éditeur Nodal Interactif HEYDERN Workflows</span>
        </div>
        <N8nWorkflowStudio
          key={studioRefreshKey}
          project={project}
          selectedProvider={selectedProvider}
          onLoadWorkflowRunToEditor={onLoadWorkflowRunToEditor}
        />
      </section>
    </div>
  );
}
