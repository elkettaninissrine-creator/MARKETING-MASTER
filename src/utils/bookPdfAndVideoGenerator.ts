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

export interface AppFeatureChapter {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  badge: string;
  screenTitle: string;
  callouts: Array<{ num: number; label: string; detail: string; x: number; y: number }>;
  howToSteps: string[];
  narrationScript: string;
  command?: string;
}

export const KEYBOARD_SHORTCUTS_SUMMARY: Array<{ keys: string; action: string; module: string }> = [
  { keys: 'Espace', action: 'Lecture / Pause Timeline', module: 'Éditeur Pro' },
  { keys: 'J / K / L', action: 'Reculer / Stop / Avancer rapide', module: 'Éditeur Pro' },
  { keys: 'S', action: 'Découper le clip au curseur (Razor)', module: 'Éditeur Pro' },
  { keys: 'Ctrl + S', action: 'Sauvegarder le projet dans 08_projets/', module: 'Global Studio' },
  { keys: 'Ctrl + E', action: 'Exporter la vidéo HD / 4K', module: 'Export & Rendu' },
  { keys: 'F5 / Click QA', action: 'Lancer l’Audit Auto E2E & Vérif 3 Plateformes', module: 'Admin & QA' },
];

export const MODULE_MATRIX_SUMMARY: Array<{
  module: string;
  role: string;
  exportsApi: string;
}> = [
  {
    module: '0. Catégories & Comptes Multi-Users',
    role: 'Profils YouTuber / Gamer / Streamer / Marketer / Model / E-Com / Immo / B2B + Connexion Firebase Auth & Sauvegarde Firestore cloud + Local',
    exportsApi: 'Firebase Auth/Firestore + LocalStorage JSON',
  },
  {
    module: '1-2. Copilote & 5 Scripts Viraux',
    role: '6 Rôles Exécutifs IA (CEO, Réalisateur, Copywriter, Voix, Media Buyer, Dev), 5 Angles simultanés 9:16 (Hooks 0-3s, Problème, Démo, CTA) & Clonage Vocal FR / Darija / EN',
    exportsApi: '16 FreeLLM + API UNI + ElevenLabs / Gemini TTS',
  },
  {
    module: '3-4. Éditeur Rapide & Pro FilmCraft-Lite',
    role: 'Usine Lot Illimitée (jusqu’à 50 variations), Safe Zones 9:16 / 16:9 / 1:1, Timeline 4 pistes (T1/V2/V1/A1), Effets After Effects (Glitch, Zoom Blur, Speed Ramp) & Pont E:\\FilmCraft-Lite',
    exportsApi: 'E:\\FilmCraft-Lite + MP4 / WebM 4K 60fps',
  },
  {
    module: 'DaVinci Resolve 19 & Studio 3D Spatial',
    role: 'Panneau DaVinci Studio 19 (Cut, Color, Deliver), Export .FCPXML 1.10, LUTs .cube Cinéma, Scène 3D Three.js WebGL PBR (Or, Verre, Néon), Script Python Blender 4.3 & Vidéo 3D .WEBM',
    exportsApi: 'FCPXML 1.10 + .OBJ 3D + Blender Python + WebM',
  },
  {
    module: 'Studio Live Streaming & Gaming OBS',
    role: 'Capture WebRTC HD (Écran + Webcam PiP + Micro 48kHz), Téléprompteur IA défilant, Relais RTMP multi-diffusions & Hub Gaming 16 plateformes avec obs-studio-master WebSocket 4455',
    exportsApi: 'RTMP Multi-Live + OBS WebSocket 4455 + Replay .WEBM',
  },
  {
    module: 'Émulateur Android 15 & Smartphone Bridge',
    role: 'Émulateur tactile 9:16 interactif, Liaison sans fil ADB Wi-Fi / USB (port 5555), Miroir Scrcpy 60 FPS ultra-fluide, Installation 1-clic HEYDERN.apk & Transfert médias PC ↔ Mobile',
    exportsApi: 'Push HEYDERN.apk + ADB Shell + Scrcpy + Sync 02_videos/',
  },
  {
    module: 'Hub Bureautique & Pipeline CRM',
    role: 'Génération Microsoft Word (.DOCX) et Excel (.XLSX) authentiques, Connecteur Google Workspace OAuth2 (Drive, Docs, Sheets), Pipeline CRM Kanban 5 colonnes & Devis .DOCX 1-clic',
    exportsApi: '.DOCX / .XLSX + Google OAuth2 Drive/Docs/Sheets',
  },
  {
    module: 'WA Sender Pro (17 Outils) & Google Maps',
    role: 'Suite 17 outils WhatsApp (Extracteur Groupes/Annuaires, Filtre Actifs, Listes Noires, Anti-Ban réglable, Envoi Vidéo/Audio/Photos/PDF avec variables) + Prospection Google Maps Places API (New)',
    exportsApi: 'Google Maps Places API (New) + File WA Anti-Ban + Sync CRM',
  },
  {
    module: 'Media Buying Autonome IA & Web Search',
    role: 'Pilote publicitaire auto Meta Ads CBO/ABO, TikTok Spark Ads, Google Ads 9:16, Auto-Stop Loss sur CPA élevé, Auto-Scale ROAS & Veille Marché temps réel via Gemini Google Search Grounding',
    exportsApi: 'Meta Marketing API + TikTok Ads + Google Ads + Web Search',
  },
  {
    module: 'Finance, Trading SMC, CMC & Crypto Bubbles',
    role: 'Terminal Trading Quant Multi-Actifs (Crypto, Forex, Or XAU/USD, Actions US), Blocs d’Ordres SMC, Calculateurs Risque/Reward 1:2.8, Journal XLSX, CoinMarketCap Pro & Crypto Bubbles 2.5D',
    exportsApi: 'CMC Pro API + Crypto Bubbles + Binance WS + MT5 + TradingView',
  },
  {
    module: 'ClickUp Hybride, RH & Call Center ML',
    role: 'ClickUp Clone gestion de sprints Humains + Agents IA, Dossiers Ressources Humaines & Contrats, Call Center IA auto-apprenant bilingue Français / Darija marocaine / Anglais',
    exportsApi: 'Pipelines Sprints + Audio WebRTC + Scripts Appels ML',
  },
  {
    module: 'Business OS, Sites Web & Cerveau ML',
    role: 'Trésorerie d’entreprise, Factures auto avec marges nettes, Générateur de Landing Pages prêtes à l’emploi & Cerveau Machine Learning persistant (personal_ml_memory.json)',
    exportsApi: 'personal_ml_memory.json + HTML Pages + Export Factures',
  },
  {
    module: 'Agents IA, Skills, n8n-master & Dev Copilot',
    role: 'Super-Agents IA exécutables, 24+ Skills marketingskills-main (CRO, Ads, SEO), Monorepo n8n-master (port 5678, Custom Node HeydernMaster.node.ts) & Dev Studio Copilot multi-langages',
    exportsApi: 'n8n Port 5678 + HeydernMaster.node.ts + Dev Copilot',
  },
  {
    module: 'Télécommande Vocale, Pont PC 8765 & Build 3 Formats',
    role: 'Pilotage vocal Telegram / WhatsApp, Serveur Pont PC 8765, Installateur 1-Clic INSTALL_HEYDERN_PC.bat sur E:\\ (Ollama qwen3:8b sans Docker), 16 FreeLLM, Audit E2E 7 Missions & Build .EXE/.APK/PWA',
    exportsApi: 'Pont 8765 + Ollama qwen3:8b + BUILD_ALL_3_PLATFORMS.bat + ZIP',
  },
];

export const FULL_APP_BOOK_CHAPTERS: AppFeatureChapter[] = [
  {
    id: 'ch-overview-accounts',
    number: 1,
    title: 'Chapitre 1 : Architecture HEYDERN, Comptes Multi-Utilisateurs, Catégories & 12 Dossiers',
    subtitle:
      'Login & Sauvegarde Business (Firebase + Local), 5 Profils Métier (YouTuber, Gamer, Streamer, Marketer, Model) & 12 Dossiers Auto',
    badge: 'ARCHITECTURE & COMPTES',
    screenTitle: 'ÉCRAN 1 — COMPTES MULTI-UTILISATEURS, 5 CATÉGORIES & 12 DOSSIERS STUDIO',
    callouts: [
      {
        num: 1,
        label: 'Login & Reprise Business',
        detail: 'Bouton En-tête + Onglet Compte : chaque utilisateur sauvegarde et reprend son travail',
        x: 180,
        y: 120,
      },
      {
        num: 2,
        label: '0. Catégories Métier',
        detail: 'YouTuber, Gamer, Streamer, Marketer, Model + Profils E-Com/Immo/Sur-Mesure',
        x: 520,
        y: 240,
      },
      {
        num: 3,
        label: '12 Dossiers Auto-Créés',
        detail: '01_images à 12_imports_pc classés automatiquement dans studio-workspace/',
        x: 920,
        y: 120,
      },
      {
        num: 4,
        label: 'Distribution 3 Cibles',
        detail: 'Web App PWA · Windows Desktop (.EXE) · Mobile Android (.APK)',
        x: 980,
        y: 520,
      },
    ],
    howToSteps: [
      'Cliquez sur « Compte / Login & Sauvegarder » en haut à droite pour ouvrir votre session Firebase ou locale et reprendre vos projets.',
      'Sélectionnez votre profil dans « 0. Catégories » pour adapter instantanément les prompts, hooks, résolutions et directives Agents.',
      'Vérifiez les 12 dossiers auto-créés dans « 7. API & Dossiers » : médias, scripts, voix et exports y sont rangés sans effort.',
    ],
    narrationScript:
      'Chapitre 1 : Bienvenue dans HEYDERN, AI Video, Streaming and Business Studio. Connectez votre compte multi-utilisateur pour sauvegarder votre business, choisissez votre catégorie créateur et profitez de 12 dossiers automatiques compatibles Web PWA, Windows point EXE et Android point APK.',
    command: 'npm install && npm run dev',
  },
  {
    id: 'ch-copilot-scripts',
    number: 2,
    title: 'Chapitre 2 : Copilote Maître, 5 Scripts Viraux & Clonage Vocal Multilingue',
    subtitle:
      '6 Rôles Exécutifs IA, Générateur de 5 Angles Publicitaires (FR / Darija / Bilingue / EN), ElevenLabs & Gemini TTS',
    badge: 'COPILOTE & SCRIPTS',
    screenTitle: 'ÉCRAN 2 — COPILOTE EXÉCUTIF, 5 SCRIPTS VIRAUX & CLONAGE VOCAL',
    callouts: [
      {
        num: 1,
        label: 'Copilote « Il Exécute »',
        detail: 'CEO Master, Réalisateur, Copywriter, Studio Voix, Media Buyer & Architecte',
        x: 240,
        y: 240,
      },
      {
        num: 2,
        label: '5 Scripts Simultanés',
        detail: 'Hooks 0-3s, Problème, Démo, Preuve Sociale, Urgence & CTA 9:16',
        x: 640,
        y: 240,
      },
      {
        num: 3,
        label: 'Clonage Vocal & TTS',
        detail: 'Synthèse Gemini gratuite & ElevenLabs (Français, Darija Marocaine, Anglais)',
        x: 1020,
        y: 240,
      },
      {
        num: 4,
        label: 'Envoi Direct Éditeur',
        detail: 'Archive 03_scripts/ + 05_audio/ et pré-monte les scènes en 1 clic',
        x: 640,
        y: 530,
      },
    ],
    howToSteps: [
      'Ouvrez « 1. Copilote » et décrivez votre offre ou produit : le copilote met à jour le brief et lance vos actions.',
      'Dans « 2. Scripts », générez en 1 clic 5 variantes de scripts complètes adaptées à votre langue cible (FR, Darija, EN).',
      'Générez la voix-off IA dans « 05_audio/ » puis cliquez sur « Envoyer vers Éditeur Pro ».',
    ],
    narrationScript:
      'Chapitre 2 : Le Copilote Maître et le moteur de 5 Scripts créent vos hooks 3 secondes, vos scripts en français, darija ou anglais, et vos voix-off IA sans limite de quota.',
  },
  {
    id: 'ch-editors-filmcraft',
    number: 3,
    title: 'Chapitre 3 : Éditeur Rapide (Lot Illimité), Éditeur Pro FilmCraft-Lite & After Effects',
    subtitle:
      'Usine Vidéo jusqu’à 50 Variations, Timeline 4 Pistes (T1/V2/V1/A1), Keyframes AE, Auto-Reframe 9:16 & Pont E:\\FilmCraft-Lite',
    badge: 'ÉDITEURS & FILMCRAFT',
    screenTitle: 'ÉCRAN 3 — ÉDITEUR RAPIDE (LOT ILLIMITÉ) & ÉDITEUR PRO FILMCRAFT-LITE E:\\',
    callouts: [
      {
        num: 1,
        label: 'Éditeur Rapide + Usine Lot',
        detail: 'Import 1-clic Médias/Logo, Safe Zones 9:16/16:9/1:1/4:5 & Export 50 variantes',
        x: 250,
        y: 220,
      },
      {
        num: 2,
        label: 'Timeline Pro V2/V1/T1/A1',
        detail: 'Découpe Razor (S), J/K/L, Keyframes Linear/Spring & Sous-titres Karaoké .ASS',
        x: 640,
        y: 220,
      },
      {
        num: 3,
        label: 'VFX After Effects & IA',
        detail: 'Glitch, Zoom Blur, Whip Pan, Speed Ramp, Background Removal & HUD Overlays',
        x: 1010,
        y: 220,
      },
      {
        num: 4,
        label: 'Pont E:\\FilmCraft-Lite',
        detail: 'Synchronisation directe avec votre moteur vidéo local et rendus FFmpeg',
        x: 640,
        y: 530,
      },
    ],
    howToSteps: [
      'Choisissez le ratio social (9:16 TikTok/Reels, 16:9 YouTube, 1:1 Carré, 4:5 Portrait) et activez les Safe Zones.',
      'Dans « 3. Éditeur », lancez l’Usine Vidéo en Lot pour exporter automatiquement plusieurs variations dans 06_exports/.',
      'Dans « 4. Éditeur Pro », appliquez effets After Effects, LUTs et sous-titres ou synchronisez vers E:\\FilmCraft-Lite.',
    ],
    narrationScript:
      'Chapitre 3 : Produisez des dizaines de vidéos en lot avec l’Éditeur Rapide et montez en qualité cinéma sur timeline multi-pistes avec l’Éditeur Pro FilmCraft-Lite et ses effets After Effects.',
  },
  {
    id: 'ch-davinci-3d',
    number: 4,
    title: 'Chapitre 4 : Blackmagic DaVinci Resolve Studio 19 & Studio 3D Spatial (Three.js)',
    subtitle:
      'Étalonnage LUT Colorimétrique, Export Timeline .FCPXML 1.10, Modélisation 3D PBR Temps Réel & Capture Vidéo 3D .WEBM',
    badge: 'DAVINCI 19 · STUDIO 3D',
    screenTitle: 'ÉCRAN 4 — DAVINCI RESOLVE STUDIO 19 & STUDIO 3D SPATIAL THREE.JS WEBGL',
    callouts: [
      {
        num: 1,
        label: 'DaVinci Resolve Studio 19',
        detail: 'Pages Cut, Edit, Fusion, Color, Fairlight, Deliver + Pont projet local',
        x: 250,
        y: 220,
      },
      {
        num: 2,
        label: 'Export .FCPXML 1.10 & LUTs',
        detail: 'Import direct de vos montages dans DaVinci Resolve & LUTs .cube Cinéma',
        x: 640,
        y: 220,
      },
      {
        num: 3,
        label: 'Studio 3D Three.js PBR',
        detail: 'Scène WebGL interactive, éclairage studio, matériaux Or/Verre/Néon & IA',
        x: 1010,
        y: 220,
      },
      {
        num: 4,
        label: 'Export .OBJ & Vidéo 3D .WEBM',
        detail: 'Téléchargez le modèle 3D ou capturez une vidéo packshot 3D vers l’Éditeur',
        x: 640,
        y: 530,
      },
    ],
    howToSteps: [
      'Ouvrez le panneau Blackmagic DaVinci Resolve 19 depuis l’Éditeur Pro pour exporter votre timeline .FCPXML ou appliquer vos LUTs.',
      'Accédez à « 🧊 Studio 3D & IA » pour générer ou personnaliser un décor produit 3D avec rotation et reflets PBR.',
      'Exportez votre création en maillage .OBJ ou enregistrez un clip 3D .WEBM directement vers 02_videos/.',
    ],
    narrationScript:
      'Chapitre 4 : Passez à l’étalonnage professionnel avec Blackmagic DaVinci Resolve Studio 19 et créez des animations produits en trois dimensions grâce au Studio 3D Three dot JS.',
  },
  {
    id: 'ch-live-gaming-obs',
    number: 5,
    title: 'Chapitre 5 : Studio Streaming & Recording Live + Gaming Hub & obs-studio-master',
    subtitle:
      'Capture WebRTC (Écran + Webcam PiP + Micro 48kHz), Téléprompteur IA, Relais RTMP & Contrôle OBS WebSocket 4455',
    badge: 'LIVE STUDIO · GAMING OBS',
    screenTitle: 'ÉCRAN 5 — STUDIO STREAMING LIVE, TÉLÉPROMPTEUR, GAMING 16 PLATEFORMES & OBS',
    callouts: [
      {
        num: 1,
        label: 'Capture WebRTC & PiP',
        detail: 'Écran HD + Bulle Webcam + Mixage Audio + Téléprompteur défilant IA',
        x: 250,
        y: 230,
      },
      {
        num: 2,
        label: 'Multi-Stream RTMP',
        detail: 'YouTube Live, Twitch, Kick, TikTok Live, Facebook + commande FFmpeg prête',
        x: 640,
        y: 230,
      },
      {
        num: 3,
        label: 'Gaming & obs-studio-master',
        detail: '16 Plateformes Gaming, Scènes OBS JSON, Scripts Lua & WebSocket 4455',
        x: 1010,
        y: 230,
      },
      {
        num: 4,
        label: 'Envoi Éditeur 1-Clic',
        detail: 'Chaque replay .webm archivé dans 02_videos/ est injectable au montage',
        x: 640,
        y: 530,
      },
    ],
    howToSteps: [
      'Dans « Studio Live & Record », sélectionnez caméra, micro et source écran, activez le téléprompteur puis lancez la capture.',
      'Transférez l’enregistrement terminé vers « 4. Éditeur Pro » en 1 clic ou diffusez via le relais RTMP.',
      'Dans « Gaming & OBS », connectez obs-studio-master (port 4455) et déployez vos scènes et overlays stream.',
    ],
    narrationScript:
      'Chapitre 5 : Enregistrez vos vidéos avec téléprompteur, diffusez en direct sur Kick, Twitch et YouTube et pilotez vos scènes via obs studio master.',
  },
  {
    id: 'ch-android-emulator',
    number: 6,
    title: 'Chapitre 6 : Émulateur Android 15 & Pont Smartphone (ADB Wi-Fi, Scrcpy 60 FPS & Sync)',
    subtitle:
      'Émulateur Tactile 9:16, Déploiement HEYDERN.apk, Miroir Écran Scrcpy 60 FPS & Synchronisation Bilatérale Médias Téléphone ↔ PC',
    badge: 'ANDROID 15 · ADB WI-FI · SCRCPY',
    screenTitle: 'ÉCRAN 6 — ÉMULATEUR ANDROID 15 TACTILE 9:16 & PONT SMARTPHONE SANS FIL (ADB/SCRCPY)',
    callouts: [
      {
        num: 1,
        label: 'Émulateur Android 15 Tactile (9:16)',
        detail: 'Simulation fidèle smartphone, barre de statut, boutons physiques et rotation 9:16 / 16:9 pour tester vos vidéos',
        x: 250,
        y: 230,
      },
      {
        num: 2,
        label: 'Pont ADB Wi-Fi & USB (Port 5555)',
        detail: 'Connexion sans fil directe avec votre vrai smartphone Android via IP locale sans câble pour le contrôle et debugging',
        x: 640,
        y: 230,
      },
      {
        num: 3,
        label: 'Miroir Scrcpy 60 FPS & Push APK',
        detail: 'Affichage miroir ultra-fluide à faible latence et installation 1-clic du fichier HEYDERN.apk sur le mobile',
        x: 1010,
        y: 230,
      },
      {
        num: 4,
        label: 'Synchronisation Médias Bilatérale',
        detail: 'Transfert direct des rendus 06_exports/ et 02_videos/ vers le téléphone pour publication immédiate TikTok/Reels',
        x: 640,
        y: 530,
      },
    ],
    howToSteps: [
      'Ouvrez « 📱 Android & Téléphone » pour tester vos rendus verticaux dans l’émulateur Android 15 interactif.',
      'Branchez votre téléphone Android (ou saisissez son IP ADB Wi-Fi : adb connect 192.168.1.X:5555) et vérifiez la liaison.',
      'Cliquez sur « Pousser APK » pour installer HEYDERN.apk ou « Transférer Vidéo » pour envoyer vos créations sur votre mobile.',
    ],
    narrationScript:
      'Chapitre 6 : Prévisualisez vos campagnes dans l’émulateur Android 15 tactile neuf seizième et connectez votre vrai smartphone sans fil via ADB et Scrcpy pour installer votre application et transférer vos vidéos en un clic.',
    command: 'adb devices && scrcpy --max-fps 60',
  },
  {
    id: 'ch-office-crm',
    number: 7,
    title: 'Chapitre 7 : Hub Bureautique (.DOCX, .XLSX, Google Workspace) & CRM Commercial',
    subtitle:
      'Exports Binaires Microsoft Word & Excel, Connecteur Google Drive/Sheets/Docs OAuth2 & Pipeline CRM Kanban 5 Colonnes',
    badge: 'BUREAUTIQUE & CRM',
    screenTitle: 'ÉCRAN 7 — HUB BUREAUTIQUE OPENXML / GOOGLE WORKSPACE & PIPELINE CRM KANBAN',
    callouts: [
      {
        num: 1,
        label: 'Word (.DOCX) & Excel (.XLSX)',
        detail: 'Génération binaire authentique sauvegardée dans 03_scripts/ & 08_projets/ sans dépendance externe',
        x: 250,
        y: 230,
      },
      {
        num: 2,
        label: 'Google Drive, Sheets & Docs',
        detail: 'Jeton OAuth2 vérifié en mémoire : import Drive, création Sheets & Docs live synchronisés avec vos dossiers',
        x: 640,
        y: 230,
      },
      {
        num: 3,
        label: 'CRM Kanban & Tableau KPI',
        detail: 'Suivi prospects 5 colonnes, qualification auto par catégorie créateur, filtres & taux de conversion en direct',
        x: 1010,
        y: 230,
      },
      {
        num: 4,
        label: 'Proposition .DOCX 1-Clic',
        detail: 'Bouton .docx sur chaque fiche client pour éditer instantanément un devis commercial personnalisé prêt à signer',
        x: 640,
        y: 530,
      },
    ],
    howToSteps: [
      'Dans « Hub Bureautique », exportez vos dossiers en Word (.docx) ou Excel (.xlsx) ou connectez votre jeton Google OAuth2.',
      'Dans « CRM », gérez vos prospects en vue Kanban ou Tableau et suivez vos KPI de conversion en direct.',
      'Cliquez sur « .docx » sur n’importe quel lead pour générer immédiatement sa proposition commerciale prête à signer.',
    ],
    narrationScript:
      'Chapitre 7 : Gérez toute votre administration commerciale avec le Hub Bureautique Word, Excel et Google Workspace connecté directement au CRM Kanban et ses propositions automatiques.',
  },
  {
    id: 'ch-wa-sender-google-maps',
    number: 8,
    title: 'Chapitre 8 : WA Sender Pro (17 Outils WhatsApp) & Prospection Google Maps Places API',
    subtitle:
      'Suite de 17 Outils WhatsApp (Extracteurs, Filtres, Envoi Vidéo/Audio/Photos/PDF avec Variables) & Prospection B2B Google Maps',
    badge: 'WA SENDER PRO · GOOGLE MAPS',
    screenTitle: 'ÉCRAN 8 — WA SENDER PRO (17 OUTILS WHATSAPP) & PROSPECTION GOOGLE MAPS (PLACES API)',
    callouts: [
      {
        num: 1,
        label: 'Suite 17 Outils WA Sender Pro',
        detail: 'Extracteur Groupes/Annuaires, Filtre numéros actifs, Gestionnaire Listes Noires, Délais anti-bannissement réglables',
        x: 250,
        y: 230,
      },
      {
        num: 2,
        label: 'Prospection Google Maps Places API',
        detail: 'Extraction par secteur et ville (Restaurants, Immo, B2B) : téléphone, adresse, avis Google et carte interactive',
        x: 640,
        y: 230,
      },
      {
        num: 3,
        label: 'Envoi Multimédia Groupé Personnalisé',
        detail: 'Envoi de Vidéos .MP4, Audios/Notes vocales, Images et PDF avec variables {{nom}}, {{entreprise}}, {{ville}}',
        x: 1010,
        y: 230,
      },
      {
        num: 4,
        label: 'Synchronisation CRM & Call Center',
        detail: 'Transférez les contacts extraits directement dans le pipeline CRM ou vers les scripts d’appels du Call Center',
        x: 640,
        y: 530,
      },
    ],
    howToSteps: [
      'Ouvrez « 💬 WA Sender & Google Maps », saisissez une niche et une ville puis lancez la recherche Google Maps Places API.',
      'Visualisez les entreprises sur la carte interactive, filtrez les numéros valides et importez-les dans WA Sender.',
      'Choisissez le format de message (Texte, Vidéo MP4, Audio ou Catalogue), personnalisez les variables et lancez la campagne avec cadence anti-ban.',
    ],
    narrationScript:
      'Chapitre 8 : Trouvez des dizaines de clients qualifiés grâce au prospecteur Google Maps intégré et déployez la suite de dix-sept outils WA Sender Pro pour envoyer vos messages, vidéos et catalogues WhatsApp avec sécurité anti-bannissement.',
  },
  {
    id: 'ch-media-buying-finance',
    number: 9,
    title: 'Chapitre 9 : Media Buying Autonome, Finance Trading SMC, CoinMarketCap & Crypto Bubbles',
    subtitle:
      'Pilote Publicitaire Auto (Meta/TikTok/Google), Veille Gemini Web Search, Terminal Finance SMC, CoinMarketCap Pro & Crypto Bubbles 2.5D',
    badge: 'MEDIA BUYING · TRADING · CMC',
    screenTitle: 'ÉCRAN 9 — PILOTE PUBLICITAIRE AUTO, VEILLE GEMINI, TRADING SMC & CRYPTO BUBBLES',
    callouts: [
      {
        num: 1,
        label: 'Media Buying Autonome (Meta/TikTok/Google)',
        detail: 'Auto-buyer 1-clic : Advantage+/CBO, TikTok Spark Ads, Google Ads 9:16 avec auto-scale ROAS et Stop-Loss CPA',
        x: 250,
        y: 230,
      },
      {
        num: 2,
        label: 'Veille Marché Web Search temps réel',
        detail: 'Grounding Google Search Gemini : analyse de la concurrence, tendances de coûts CPC/CPM et opportunités d’arbitrage',
        x: 640,
        y: 230,
      },
      {
        num: 3,
        label: 'CoinMarketCap & Crypto Bubbles 2.5D',
        detail: 'Visualiseur interactif à bulles physiques : Top 100 cryptos, performance 7j, volume 24h et dominance BTC/ETH',
        x: 1010,
        y: 230,
      },
      {
        num: 4,
        label: 'Terminal Finance SMC & Calculateurs',
        detail: 'Blocs d’ordres institutionnels SMC, indicateurs EMA 20/50 & RSI, calculateur Risque/Reward 1:2.8 et flux Binance/MT5',
        x: 640,
        y: 530,
      },
    ],
    howToSteps: [
      'Dans « 🚀 Media Buying », configurez votre offre, budget et créative : le pilote IA lance et surveille vos campagnes avec Stop-Loss.',
      'Dans « 📈 Finance & Trading », analysez les cours en chandeliers, activez l’agent quantique SMC et calculez votre taille de lot optimale.',
      'Basculez sur « Crypto Bubbles » pour observer d’un coup d’œil la santé du marché des cryptomonnaies via simulation physique dynamique.',
    ],
    narrationScript:
      'Chapitre 9 : Pilotez vos publicités de manière totalement autonome avec Meta, TikTok et Google Ads, analysez les marchés avec le terminal Smart Money Concepts et visualisez les cryptomonnaies en temps réel grâce à CoinMarketCap et Crypto Bubbles.',
  },
  {
    id: 'ch-enterprise-suite',
    number: 10,
    title: 'Chapitre 10 : Suite Entreprise — ClickUp Hybride, RH, Call Center ML, Business OS, Sites & ML',
    subtitle:
      'Gestion Projets Humains + Agents IA, Ressources Humaines, Call Center ML FR/Darija, Trésorerie, Landing Pages & Cerveau ML',
    badge: 'ENTREPRISE · ML BRAIN',
    screenTitle: 'ÉCRAN 10 — CLICKUP HYBRIDE, RH, CALL CENTER ML, BUSINESS OS, SITES WEB & CERVEAU ML',
    callouts: [
      {
        num: 1,
        label: 'ClickUp Clone Hybride',
        detail: 'Assignez des tâches aux collaborateurs humains OU aux Agents IA autonomes',
        x: 250,
        y: 230,
      },
      {
        num: 2,
        label: 'RH & Call Center ML',
        detail: 'Dossiers employés/contrats + Call Center auto-apprenant en FR, Darija & EN',
        x: 640,
        y: 230,
      },
      {
        num: 3,
        label: 'Business OS & Sites Web',
        detail: 'Facturation, marges, KPIs dirigeants & générateur de landing pages connectées',
        x: 1010,
        y: 230,
      },
      {
        num: 4,
        label: 'Cerveau ML Adaptatif',
        detail: 'Apprend en continu vos préférences, styles et règles (personal_ml_memory.json)',
        x: 640,
        y: 530,
      },
    ],
    howToSteps: [
      'Organisez vos sprints dans « ClickUp Clone » et laissez les Agents IA exécuter automatiquement leurs tâches assignées.',
      'Pilotez équipes et appels dans « Human Resources » et « Call Center », puis suivez la rentabilité dans « Business OS ».',
      'Consultez « Cerveau ML » et « Sites Web » pour affiner les règles apprises et publier vos pages de capture.',
    ],
    narrationScript:
      'Chapitre 10 : Structurez toute votre entreprise avec le ClickUp hybride humains et IA, les modules RH, Call Center, Business OS, Sites Web et le Cerveau Machine Learning adaptatif.',
  },
  {
    id: 'ch-agents-skills-n8n-dev',
    number: 11,
    title: 'Chapitre 11 : Agents IA, Skills, marketingskills-main, n8n-master, Automation & Dev Studio',
    subtitle:
      'Super-Agents Exécutables, 24+ Skills Marketing/CRO, Monorepo n8n-master (Port 5678), Custom Node & GitHub Copilot Dev',
    badge: 'AGENTS · N8N · DEV STUDIO',
    screenTitle: 'ÉCRAN 11 — AGENTS IA, MARKETINGSKILLS-MAIN, WORKFLOWS N8N-MASTER & DEV STUDIO',
    callouts: [
      {
        num: 1,
        label: 'Agents Internes & Externes',
        detail: 'Prompts système éditables, choix moteur LLM & exécution multi-étapes live',
        x: 250,
        y: 230,
      },
      {
        num: 2,
        label: 'Skills & marketingskills-main',
        detail: 'Playbooks CRO, Paid Ads, Copywriting, SEO Programmatique & CRUD complet',
        x: 640,
        y: 230,
      },
      {
        num: 3,
        label: 'n8n-master (5678) & Automation',
        detail: 'Canvas nodal, Custom Node HeydernMaster.node.ts, LangChain & triggers cron',
        x: 1010,
        y: 230,
      },
      {
        num: 4,
        label: 'Dev Studio & GitHub Copilot',
        detail: 'Génération React/TS/Python/FFmpeg/OBS Lua & inspection multi-dépôts',
        x: 640,
        y: 530,
      },
    ],
    howToSteps: [
      'Dans « Agents » et « Skills », activez vos playbooks marketingskills-main et exécutez vos agents spécialisés.',
      'Dans « 5. Workflows » ou « Workflows V3.5 », concevez vos pipelines nodaux n8n-master et exportez le JSON vers port 5678.',
      'Utilisez « Automation » pour planifier vos tâches récurrentes et « Dev » pour générer des scripts ou composants sur mesure.',
    ],
    narrationScript:
      'Chapitre 11 : Déployez une équipe complète d’Agents IA, utilisez la bibliothèque marketing skills, orchestrez vos workflows n8n master et codez plus vite dans le Dev Studio.',
  },
  {
    id: 'ch-pc-bridge-install-build-qa',
    number: 12,
    title: 'Chapitre 12 : Télécommande Vocale, Pont PC 8765, Ollama E:\\, API UNI, Build 3 Formats & QA',
    subtitle:
      'Pilotage Telegram/WhatsApp, PC Access (4789/8765), INSTALL_HEYDERN_PC.bat, 16 LLM + API UNI, Audit E2E 7 Missions & Livraison .ZIP',
    badge: 'PONT 8765 · BUILD · QA',
    screenTitle: 'ÉCRAN 12 — PONT PC 8765, INSTALLATEUR 1-CLIC E:\\, API UNI, BUILD .EXE/.APK & QA',
    callouts: [
      {
        num: 1,
        label: 'Télécommande & Pont PC 8765',
        detail: 'Ordres vocaux Telegram/WhatsApp → Exécution sur C:\\, E:\\, PowerShell & FFmpeg',
        x: 250,
        y: 230,
      },
      {
        num: 2,
        label: 'INSTALL_HEYDERN_PC.bat (E:\\)',
        detail: 'Installe Python, Node, FFmpeg & Ollama qwen3:8b sur E:\\ sans Docker en 1 clic',
        x: 640,
        y: 230,
      },
      {
        num: 3,
        label: '16 FreeLLM + API UNI',
        detail: 'Routeur IA auto-cicatrisant + ajout illimité d’APIs OpenAI-compatibles',
        x: 1010,
        y: 230,
      },
      {
        num: 4,
        label: 'Build .EXE/.APK/PWA & Audit E2E',
        detail: 'Vérificateur 3 plateformes, Audit 7 Missions, Kit PDF/Word/Vidéo & Archive .ZIP',
        x: 640,
        y: 530,
      },
    ],
    howToSteps: [
      'Téléchargez INSTALL_HEYDERN_PC.bat pour installer Pont PC 8765 et Ollama qwen3:8b sur E:\\, puis relancez via Lancer_HEYDERN_Bridge.bat.',
      'Dans « 7. API & Dossiers », ajoutez vos clés ou endpoints personnalisés dans « API UNI » et associez votre bot Telegram/WhatsApp.',
      'Dans « Build, QA & Kit de Livraison », lancez l’Audit E2E 7 Missions et générez BUILD_ALL_3_PLATFORMS.bat + HEYDERN_RELEASE_PACKAGE.zip.',
    ],
    narrationScript:
      'Chapitre 12 : Contrôlez votre PC à la voix depuis Telegram ou WhatsApp via le pont 8765, installez Ollama Qwen 3 sur le disque E en un clic, lancez l’audit complet E2E et compilez vos trois plateformes Web, Windows et Android.',
    command: 'BUILD_ALL_3_PLATFORMS.bat',
  },
];

/**
 * Renders a high-resolution 1280x720 annotated visual screen diagram for a chapter
 */
export function renderChapterScreenToCanvas(chapter: AppFeatureChapter): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0D0B0E';
  ctx.fillRect(0, 0, 1280, 720);

  const grad = ctx.createLinearGradient(0, 0, 1280, 140);
  grad.addColorStop(0, '#2B0D1A');
  grad.addColorStop(0.5, '#170E13');
  grad.addColorStop(1, '#0D0B0E');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 110);

  ctx.strokeStyle = 'rgba(231, 199, 150, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 20, 1232, 74);

  ctx.fillStyle = '#E11D64';
  ctx.fillRect(42, 36, 175, 42);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('HEYDERN', 58, 63);

  ctx.fillStyle = '#E7C796';
  ctx.font = 'bold 13px monospace';
  ctx.fillText(
    `MANUEL VISUEL · CHAPITRE ${chapter.number}/${FULL_APP_BOOK_CHAPTERS.length} · [${chapter.badge}]`,
    238,
    48
  );

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText(chapter.screenTitle.slice(0, 82), 238, 76);

  ctx.fillStyle = '#140F12';
  ctx.fillRect(24, 110, 1232, 330);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 110, 1232, 330);

  const cardWidths = [375, 375, 375];
  const cardXs = [48, 452, 856];
  for (let i = 0; i < 3; i++) {
    const cx = cardXs[i];
    const cw = cardWidths[i];
    ctx.fillStyle = '#0D0B0E';
    ctx.fillRect(cx, 134, cw, 205);
    ctx.strokeStyle = i === 1 ? '#E11D64' : 'rgba(231, 199, 150, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx, 134, cw, 205);

    const callout = chapter.callouts[i];
    if (callout) {
      ctx.fillStyle = '#1B1418';
      ctx.fillRect(cx + 2, 136, cw - 4, 42);
      ctx.fillStyle = '#E7C796';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(callout.label.slice(0, 32), cx + 52, 162);

      ctx.fillStyle = '#D6C6CE';
      ctx.font = '13px sans-serif';
      ctx.fillText(callout.detail.slice(0, 48), cx + 18, 210);
      if (callout.detail.length > 48) {
        ctx.fillText(callout.detail.slice(48, 96), cx + 18, 232);
      }

      ctx.fillStyle = i === 1 ? '#E11D64' : '#24181E';
      ctx.fillRect(cx + 18, 282, cw - 36, 36);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(`MODULE ACTIF · ${callout.label.toUpperCase().slice(0, 28)}`, cx + 30, 305);

      ctx.beginPath();
      ctx.arc(cx + 26, 157, 14, 0, Math.PI * 2);
      ctx.fillStyle = '#E11D64';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(String(callout.num), cx + 21, 162);
    }
  }

  const c4 = chapter.callouts[3];
  if (c4) {
    ctx.fillStyle = '#1B1418';
    ctx.fillRect(48, 356, 1184, 64);
    ctx.strokeStyle = '#E7C796';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(48, 356, 1184, 64);

    ctx.beginPath();
    ctx.arc(80, 388, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#E7C796';
    ctx.fill();
    ctx.fillStyle = '#0D0B0E';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(String(c4.num), 75, 393);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`${c4.label} :`, 108, 384);
    ctx.fillStyle = '#E7C796';
    ctx.font = '14px sans-serif';
    ctx.fillText(c4.detail, 108, 406);
  }

  ctx.fillStyle = '#140F12';
  ctx.fillRect(24, 456, 1232, 240);
  ctx.strokeStyle = '#E11D64';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 456, 1232, 240);

  ctx.fillStyle = '#E7C796';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(
    `MODE D’EMPLOI PAS-À-PAS — ${chapter.title.toUpperCase().slice(0, 72)}`,
    48,
    490
  );

  ctx.fillStyle = '#A896A0';
  ctx.font = '13px sans-serif';
  ctx.fillText(chapter.subtitle.slice(0, 118), 48, 514);

  chapter.howToSteps.forEach((step, idx) => {
    const sy = 552 + idx * 42;
    ctx.fillStyle = '#1E151A';
    ctx.fillRect(48, sy - 22, 1184, 34);
    ctx.fillStyle = '#E11D64';
    ctx.fillRect(48, sy - 22, 6, 34);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(step.slice(0, 122), 68, sy);
  });

  return canvas;
}

/**
 * Raw multi-page visual PDF builder (fixed Uint8Array BlobPart compatibility)
 */
export function buildMultiPagePdfFromCanvases(canvases: HTMLCanvasElement[]): Blob {
  const pageWidthPt = 842;
  const pageHeightPt = 474;

  const jpegBytesList: Uint8Array[] = canvases.map((c) => {
    const dataUrl = c.toDataURL('image/jpeg', 0.92);
    const base64 = dataUrl.split(',')[1] || '';
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  });

  const chunks: Uint8Array[] = [];
  const encoder = new TextEncoder();
  let byteOffset = 0;
  const offsets: number[] = [0];

  const pushStr = (s: string) => {
    const b = encoder.encode(s);
    chunks.push(b);
    byteOffset += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    byteOffset += b.length;
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  offsets[1] = byteOffset;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  const pageCount = canvases.length;
  const kidsRefs: string[] = [];
  for (let i = 0; i < pageCount; i++) {
    const pageObjId = 3 + i * 3;
    kidsRefs.push(`${pageObjId} 0 R`);
  }
  offsets[2] = byteOffset;
  pushStr(
    `2 0 obj\n<< /Type /Pages /Kids [ ${kidsRefs.join(' ')} ] /Count ${pageCount} >>\nendobj\n`
  );

  for (let i = 0; i < pageCount; i++) {
    const pageObjId = 3 + i * 3;
    const contentObjId = 4 + i * 3;
    const imgObjId = 5 + i * 3;
    const imgBytes = jpegBytesList[i];
    const w = canvases[i].width;
    const h = canvases[i].height;

    offsets[pageObjId] = byteOffset;
    pushStr(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidthPt} ${pageHeightPt}] /Resources << /XObject << /Im${i} ${imgObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`
    );

    const streamCmd = `q\n${pageWidthPt} 0 0 ${pageHeightPt} 0 0 cm\n/Im${i} Do\nQ\n`;
    offsets[contentObjId] = byteOffset;
    pushStr(
      `${contentObjId} 0 obj\n<< /Length ${streamCmd.length} >>\nstream\n${streamCmd}endstream\nendobj\n`
    );

    offsets[imgObjId] = byteOffset;
    pushStr(
      `${imgObjId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`
    );
    pushBytes(imgBytes);
    pushStr('\nendstream\nendobj\n');
  }

  const totalObjects = 2 + pageCount * 3;
  const xrefOffset = byteOffset;
  pushStr(`xref\n0 ${totalObjects + 1}\n0000000000 65535 f \n`);
  for (let id = 1; id <= totalObjects; id++) {
    const offStr = String(offsets[id] || 0).padStart(10, '0');
    pushStr(`${offStr} 00000 n \n`);
  }
  pushStr(
    `trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  return new Blob(
    chunks.map((c) => new Uint8Array(c)),
    { type: 'application/pdf' }
  );
}

/**
 * Generates the official structured HEYDERN_MANUEL_COMPLET.pdf via jsPDF
 * Includes Cover Page, auto-paginated TOC + Full 14-Module Matrix Table + Shortcuts,
 * and all 12 Chapters covering 100% of HEYDERN with annotated visual diagrams.
 */
export async function generateCompleteManualJsPdfBlob(): Promise<Blob> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();

  const drawFooter = (pageNum: number) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(130, 120, 128);
    doc.text('HEYDERN — AI Video, Streaming & Business Studio · Manuel Officiel Complet', 15, pageH - 9);
    doc.text(`Page ${pageNum}`, pageW - 25, pageH - 9);
  };

  // --- PAGE 1: COVER PAGE ---
  doc.setFillColor(13, 11, 14);
  doc.rect(0, 0, pageW, pageH, 'F');

  doc.setFillColor(225, 29, 100);
  doc.rect(0, 0, pageW, 14, 'F');

  doc.setFillColor(30, 20, 26);
  doc.roundedRect(18, 36, pageW - 36, 106, 4, 4, 'F');
  doc.setDrawColor(231, 199, 150);
  doc.setLineWidth(0.6);
  doc.roundedRect(18, 36, pageW - 36, 106, 4, 4, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(231, 199, 150);
  doc.text('LIVRE-MANUEL OFFICIEL INTEGRAL · 100 % DES MODULES', 28, 52);

  doc.setFontSize(32);
  doc.setTextColor(255, 255, 255);
  doc.text('HEYDERN', 28, 70);

  doc.setFontSize(13);
  doc.setTextColor(225, 29, 100);
  doc.text('AI VIDEO, STREAMING & BUSINESS STUDIO · MULTI-PLATEFORMES', 28, 82);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(214, 198, 206);
  const coverIntro = doc.splitTextToSize(
    'Manuel exhaustif en 12 Chapitres couvrant 100 % de la suite HEYDERN : Comptes Multi-Utilisateurs, 5 Catégories Créateurs, Copilote IA & 5 Scripts, Éditeur Rapide + FilmCraft-Lite (E:\\FilmCraft-Lite) + DaVinci Resolve 19 + Studio 3D Three.js, Studio Streaming Live & Gaming OBS, Émulateur Android 15 & Pont ADB/Scrcpy, Hub Bureautique (.docx/.xlsx/Google) & CRM, WA Sender Bulk & Prospection Google Maps, Media Buying Autonome & Web Search, Finance & Trading IA, ClickUp Hybride, RH, Call Center ML, Business OS, Sites Web, Cerveau ML, Agents/Skills/n8n-master, Télécommande Vocale, Pont PC 8765, Ollama qwen3:8b, API UNI & Packaging Web PWA / Windows .EXE / Android .APK.',
    pageW - 56
  );
  doc.text(coverIntro, 28, 94);

  // Badges Grid on Cover
  const badges = [
    '1. WEB APP PWA',
    '2. WINDOWS (.EXE)',
    '3. ANDROID (.APK)',
    'PONT PC 8765 + OLLAMA E:\\',
  ];
  badges.forEach((b, idx) => {
    const bx = 18 + (idx % 2) * 89;
    const by = 158 + Math.floor(idx / 2) * 20;
    doc.setFillColor(24, 18, 22);
    doc.roundedRect(bx, by, 84, 14, 2, 2, 'F');
    doc.setDrawColor(225, 29, 100);
    doc.roundedRect(bx, by, 84, 14, 2, 2, 'S');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(231, 199, 150);
    doc.text(b, bx + 6, by + 9);
  });

  // Quick Modules Summary box on Cover bottom
  doc.setFillColor(20, 15, 18);
  doc.roundedRect(18, 206, pageW - 36, 46, 3, 3, 'F');
  doc.setDrawColor(231, 199, 150);
  doc.setLineWidth(0.3);
  doc.roundedRect(18, 206, pageW - 36, 46, 3, 3, 'S');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(231, 199, 150);
  doc.text('CONTENU DE CETTE EDITION INTEGRALE :', 25, 216);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(214, 198, 206);
  doc.text('• Table des Matières complète + Matrice des 14 Pôles Fonctionnels + Raccourcis', 25, 225);
  doc.text('• 12 Chapitres Détaillés avec Écrans Visuels Annotés & Procédures Pas-à-Pas', 25, 233);
  doc.text('• Instructions Installation 1-Clic PC E:\\, Pont 8765, Ollama & Compilation 3 Cibles', 25, 241);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(170, 155, 165);
  doc.text(
    `Généré le : ${new Date().toLocaleDateString('fr-FR')} · E:\\HEYDERN-STUDIO\\ · com.heydern.studio`,
    18,
    pageH - 20
  );

  // --- PAGE 2+: TABLE OF CONTENTS & SUMMARY TABLES (AUTO-PAGINATED) ---
  let pageCounter = 2;
  const drawSummaryHeader = (titleText: string) => {
    doc.setFillColor(13, 11, 14);
    doc.rect(0, 0, pageW, 24, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13.5);
    doc.setTextColor(231, 199, 150);
    doc.text(titleText, 15, 15);
  };

  doc.addPage();
  drawSummaryHeader('TABLE DES MATIÈRES & ARCHITECTURE COMPLÈTE');

  let y = 33;
  const ensureSpace = (neededMm: number, continuedTitle = 'SUITE MATRICE ARCHITECTURE & RACCOURCIS') => {
    if (y + neededMm > pageH - 18) {
      drawFooter(pageCounter);
      doc.addPage();
      pageCounter += 1;
      drawSummaryHeader(continuedTitle);
      y = 32;
    }
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(20, 15, 18);
  doc.text(`Sommaire Numéroté (${FULL_APP_BOOK_CHAPTERS.length} Chapitres — 100 % de l’App)`, 15, y);
  y += 6;

  FULL_APP_BOOK_CHAPTERS.forEach((ch) => {
    ensureSpace(10, 'TABLE DES MATIÈRES (SUITE)');
    doc.setFillColor(248, 244, 246);
    doc.roundedRect(15, y - 4, pageW - 30, 8, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(225, 29, 100);
    doc.text(String(ch.number).padStart(2, '0'), 18, y + 1.5);
    doc.setTextColor(20, 15, 18);
    doc.text(ch.title.slice(0, 62), 27, y + 1.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 90, 95);
    doc.text(`[${ch.badge}]`, pageW - 50, y + 1.5);
    y += 9;
  });

  y += 5;
  ensureSpace(22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(20, 15, 18);
  doc.text('Matrice Récapitulative des 14 Pôles Fonctionnels & Connecteurs', 15, y);
  y += 5;

  const drawMatrixHeader = () => {
    doc.setFillColor(20, 15, 18);
    doc.rect(15, y, pageW - 30, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(231, 199, 150);
    doc.text('Module / Pôle', 18, y + 5.5);
    doc.text('Rôle & Capacités', 66, y + 5.5);
    doc.text('Exports / API', 142, y + 5.5);
    y += 8;
  };
  drawMatrixHeader();

  MODULE_MATRIX_SUMMARY.forEach((row, idx) => {
    if (y + 10 > pageH - 18) {
      drawFooter(pageCounter);
      doc.addPage();
      pageCounter += 1;
      drawSummaryHeader('MATRICE DES MODULES & RACCOURCIS (SUITE)');
      y = 32;
      drawMatrixHeader();
    }
    if (idx % 2 === 0) {
      doc.setFillColor(246, 243, 245);
      doc.rect(15, y, pageW - 30, 9, 'F');
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(25, 20, 22);
    doc.text(row.module.slice(0, 26), 18, y + 5.5);
    doc.setFont('helvetica', 'normal');
    doc.text(row.role.slice(0, 48), 66, y + 5.5);
    doc.setTextColor(180, 20, 80);
    doc.text(row.exportsApi.slice(0, 31), 142, y + 5.5);
    y += 9;
  });

  y += 6;
  ensureSpace(55);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(20, 15, 18);
  doc.text('Raccourcis Clavier Essentiels', 15, y);
  y += 5;

  KEYBOARD_SHORTCUTS_SUMMARY.forEach((sc) => {
    ensureSpace(9);
    doc.setFillColor(244, 240, 242);
    doc.rect(15, y, pageW - 30, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(225, 29, 100);
    doc.text(sc.keys, 18, y + 4.8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 25, 28);
    doc.text(`${sc.action} (${sc.module})`, 50, y + 4.8);
    y += 7.5;
  });

  drawFooter(pageCounter);

  // --- CHAPTER PAGES (ALL 12 CHAPTERS) ---
  for (const ch of FULL_APP_BOOK_CHAPTERS) {
    doc.addPage();
    pageCounter += 1;

    // Header band
    doc.setFillColor(13, 11, 14);
    doc.rect(0, 0, pageW, 28, 'F');
    doc.setFillColor(225, 29, 100);
    doc.rect(0, 28, pageW, 1.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(231, 199, 150);
    doc.text(`CHAPITRE ${ch.number} / ${FULL_APP_BOOK_CHAPTERS.length} · [${ch.badge}]`, 15, 10);

    doc.setFontSize(13);
    doc.setTextColor(255, 255, 255);
    doc.text(ch.title.slice(0, 72), 15, 20);

    let cy = 37;
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9.5);
    doc.setTextColor(85, 75, 82);
    const subLines = doc.splitTextToSize(ch.subtitle, pageW - 30);
    doc.text(subLines, 15, cy);
    cy += subLines.length * 4.8 + 4;

    // Visual annotated diagram embedded from Canvas
    try {
      const screenCanvas = renderChapterScreenToCanvas(ch);
      const imgData = screenCanvas.toDataURL('image/jpeg', 0.88);
      const imgW = pageW - 30;
      const imgH = (imgW * 9) / 16;
      doc.addImage(imgData, 'JPEG', 15, cy, imgW, imgH);
      cy += imgH + 6;
    } catch {
      // ignore image fallback
    }

    // Callouts Box (Encadré)
    doc.setFillColor(249, 245, 247);
    doc.roundedRect(15, cy, pageW - 30, 44, 2, 2, 'F');
    doc.setDrawColor(225, 29, 100);
    doc.roundedRect(15, cy, pageW - 30, 44, 2, 2, 'S');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(225, 29, 100);
    doc.text('REPÈRES CLÉS DE L’ÉCRAN :', 19, cy + 7);

    let ry = cy + 14;
    ch.callouts.forEach((c) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.3);
      doc.setTextColor(20, 15, 18);
      doc.text(`#${c.num} ${c.label.slice(0, 26)} :`, 19, ry);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(70, 62, 68);
      doc.text(c.detail.slice(0, 70), 77, ry);
      ry += 7;
    });
    cy += 49;

    // Steps Instructions
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(20, 15, 18);
    doc.text('INSTRUCTIONS PAS-À-PAS :', 15, cy);
    cy += 5.5;

    ch.howToSteps.forEach((st, idx) => {
      const lines = doc.splitTextToSize(`${idx + 1}. ${st}`, pageW - 34);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.8);
      doc.setTextColor(35, 30, 34);
      doc.text(lines, 17, cy);
      cy += lines.length * 4.3 + 2;
    });

    if (ch.command && cy < pageH - 22) {
      doc.setFillColor(20, 15, 18);
      doc.roundedRect(15, cy + 1, pageW - 30, 10, 1.5, 1.5, 'F');
      doc.setFont('courier', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(110, 231, 183);
      doc.text(`$ ${ch.command}`, 19, cy + 7.5);
    }

    drawFooter(pageCounter);
  }

  return doc.output('blob');
}

/**
 * Generates real OpenXML Word (.docx) documentation HEYDERN_DOCUMENTATION.docx
 */
export async function generateCompleteManualDocxBlob(): Promise<Blob> {
  const children: Array<Paragraph | Table> = [
    new Paragraph({
      text: 'HEYDERN — AI Video, Streaming & Business Studio',
      heading: HeadingLevel.TITLE,
      spacing: { after: 120 },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: 'Documentation Officielle Complète (12 Chapitres · 100 % des Modules) · Web App PWA + Windows (.EXE) + Android (.APK) + Pont PC 8765 + Ollama qwen3:8b',
          bold: true,
          color: 'E11D64',
        }),
      ],
      spacing: { after: 280 },
    }),
    new Paragraph({
      text: 'Table des Matières & Architecture Globale',
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 120, after: 120 },
    }),
  ];

  const tableRows = [
    new TableRow({
      children: ['Module / Pôle', 'Fonctionnalités & Rôle', 'Exports / API'].map(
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
                  top: { style: BorderStyle.SINGLE, size: 1, color: 'DDDDDD' },
                  bottom: { style: BorderStyle.SINGLE, size: 1, color: 'DDDDDD' },
                  left: { style: BorderStyle.SINGLE, size: 1, color: 'DDDDDD' },
                  right: { style: BorderStyle.SINGLE, size: 1, color: 'DDDDDD' },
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
        spacing: { before: 280, after: 100 },
      }),
      new Paragraph({
        children: [new TextRun({ text: `${ch.subtitle} [${ch.badge}]`, italics: true, color: '666666' })],
        spacing: { after: 120 },
      }),
      new Paragraph({
        text: 'Fonctionnalités & Repères Clés',
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 100, after: 60 },
      })
    );

    for (const c of ch.callouts) {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: `[#${c.num}] ${c.label} : `, bold: true }),
            new TextRun({ text: c.detail }),
          ],
        })
      );
    }

    children.push(
      new Paragraph({
        text: 'Guide Pas-à-Pas',
        heading: HeadingLevel.HEADING_3,
        spacing: { before: 120, after: 60 },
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

    if (ch.command) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: `Commande / Script : ${ch.command}`, font: 'Courier New', bold: true })],
          spacing: { before: 80, after: 120 },
        })
      );
    }
  }

  children.push(
    new Paragraph({
      text: 'Raccourcis Clavier Studio',
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 260, after: 100 },
    })
  );
  for (const sc of KEYBOARD_SHORTCUTS_SUMMARY) {
    children.push(
      new Paragraph({
        bullet: { level: 0 },
        children: [
          new TextRun({ text: `${sc.keys} — `, bold: true }),
          new TextRun({ text: `${sc.action} (${sc.module})` }),
        ],
      })
    );
  }

  const doc = new Document({
    creator: 'HEYDERN',
    title: 'HEYDERN — AI Video, Streaming & Business Studio (Documentation Complète)',
    description: 'Manuel officiel complet couvrant les 12 chapitres et les 3 plateformes.',
    sections: [{ children }],
  });

  return Packer.toBlob(doc);
}

/**
 * Formats the complete 12-chapter documentation cleanly for Google Docs API creation or clipboard export.
 */
export function buildFullManualPlainTextForGoogleDocs(): string {
  const lines: string[] = [
    'HEYDERN — AI Video, Streaming & Business Studio — DOCUMENTATION OFFICIELLE COMPLÈTE',
    'Web App PWA · Windows Desktop (.EXE) · Android Mobile (.APK) · 12 Chapitres',
    '====================================================================',
    '',
    'SOMMAIRE :',
    ...FULL_APP_BOOK_CHAPTERS.map((c) => `  - ${c.title}`),
    '',
  ];

  for (const ch of FULL_APP_BOOK_CHAPTERS) {
    lines.push('--------------------------------------------------------------------');
    lines.push(`${ch.title} [${ch.badge}]`);
    lines.push(ch.subtitle);
    lines.push('');
    lines.push('Points Clés :');
    ch.callouts.forEach((c) => lines.push(`  • [#${c.num}] ${c.label} : ${c.detail}`));
    lines.push('');
    lines.push('Procédure :');
    ch.howToSteps.forEach((s, i) => lines.push(`  ${i + 1}. ${s}`));
    if (ch.command) {
      lines.push(`  Commande : ${ch.command}`);
    }
    lines.push('');
  }

  lines.push('--------------------------------------------------------------------');
  lines.push('RACCOURCIS CLAVIER STUDIO :');
  KEYBOARD_SHORTCUTS_SUMMARY.forEach((sc) =>
    lines.push(`  • ${sc.keys} : ${sc.action} (${sc.module})`)
  );

  return lines.join('\n');
}

/**
 * Generates the complete Markdown README covering 100% of HEYDERN (all 12 chapters, 14 module groups, shortcuts & CLI).
 */
export function generateCompleteReadmeMarkdown(): string {
  const lines: string[] = [
    '# HEYDERN — README & Manuel Officiel Complet (AI Video, Streaming & Business Studio)',
    '',
    '> **Suite Tout-en-Un couvrant 100 % de l’application HEYDERN : Comptes Multi-Utilisateurs, 5 Catégories Créateurs, Copilote IA, 5 Scripts, Éditeur Rapide + FilmCraft-Lite (`E:\\FilmCraft-Lite`) + DaVinci Resolve 19 + Studio 3D Three.js, Studio Streaming Live & Gaming OBS, Émulateur Android 15 & Pont ADB/Scrcpy, Hub Bureautique (`.docx`/`.xlsx`/Google Docs/Sheets), CRM, WA Sender Bulk & Prospection Google Maps, Media Buying & Web Search, Finance & Trading IA, ClickUp Hybride, RH, Call Center ML, Business OS, Sites Web, Cerveau ML, Agents/Skills/`n8n-master`, Télécommande Vocale, Pont PC `8765`, Ollama `qwen3:8b`, API UNI & Packaging Web PWA / Windows `.EXE` / Android `.APK`.**',
    '',
    '---',
    '',
    '## Table des Matières',
    '',
    ...FULL_APP_BOOK_CHAPTERS.map((c) => `- **${c.title}** — *${c.badge}*`),
    '- **Matrice Complète des 14 Pôles Fonctionnels & API**',
    '- **Raccourcis Clavier & Démarrage Rapide**',
    '',
    '---',
    '',
    '## Matrice Complète des Modules',
    '',
    '| Pôle / Module | Capacités & Rôle | Connecteurs / Exports |',
    '|---|---|---|',
    ...MODULE_MATRIX_SUMMARY.map((m) => `| **${m.module}** | ${m.role} | \`${m.exportsApi}\` |`),
    '',
    '---',
    '',
  ];

  for (const ch of FULL_APP_BOOK_CHAPTERS) {
    lines.push(`## ${ch.title}`);
    lines.push(`> **${ch.subtitle}** (\`${ch.badge}\`)`);
    lines.push('');
    lines.push(`### Écran Descriptif : ${ch.screenTitle}`);
    for (const c of ch.callouts) {
      lines.push(`- **[Repère #${c.num}] ${c.label}** : ${c.detail}`);
    }
    lines.push('');
    lines.push('### Guide d’Utilisation Pas-à-Pas');
    ch.howToSteps.forEach((st, idx) => lines.push(`${idx + 1}. ${st}`));
    if (ch.command) {
      lines.push('');
      lines.push('```bash');
      lines.push(ch.command);
      lines.push('```');
    }
    lines.push('');
    lines.push('---');
    lines.push('');
  }

  lines.push('## Raccourcis Clavier Studio');
  lines.push('');
  lines.push('| Touche | Action | Module |');
  lines.push('|---|---|---|');
  KEYBOARD_SHORTCUTS_SUMMARY.forEach((sc) =>
    lines.push(`| \`${sc.keys}\` | ${sc.action} | ${sc.module} |`)
  );
  lines.push('');
  lines.push('## Démarrage & Packaging Multi-Plateformes');
  lines.push('```bash');
  lines.push('# 1. Installer les dépendances et lancer en développement (Port 3000)');
  lines.push('npm install && npm run dev');
  lines.push('');
  lines.push('# 2. Installation PC Windows 1-Clic (Pont 8765 + Ollama qwen3:8b sur E:\\)');
  lines.push('INSTALL_HEYDERN_PC.bat');
  lines.push('');
  lines.push('# 3. Compiler Web PWA + Windows (.exe) + Android (.apk)');
  lines.push('BUILD_ALL_3_PLATFORMS.bat');
  lines.push('```');

  return lines.join('\n');
}

/**
 * Generates a real 1920x1080 Full HD Animated Presentation Video (with WebAudio synth track + speech cue)
 * covering all 12 Chapters of HEYDERN. Works 100% quota-free via Canvas + MediaRecorder.
 */
export async function generateFullAppDemoVideoBlob(options?: {
  onProgress?: (pct: number, statusText: string) => void;
  enableVoiceNarration?: boolean;
  durationPerChapterMs?: number;
  canvasElement?: HTMLCanvasElement | null;
}): Promise<{ blob: Blob; extension: 'mp4' | 'webm'; mimeType: string; durationSec: number }> {
  const width = 1920;
  const height = 1080;
  const canvas = options?.canvasElement || document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contexte Canvas 2D indisponible pour la génération vidéo.');
  }

  let audioCtx: AudioContext | null = null;
  let audioDest: MediaStreamAudioDestinationNode | null = null;
  const tracks: MediaStreamTrack[] = [...canvas.captureStream(30).getVideoTracks()];

  try {
    audioCtx = new AudioContext();
    audioDest = audioCtx.createMediaStreamDestination();
    const audioTracks = audioDest.stream.getAudioTracks();
    tracks.push(...audioTracks);
  } catch {
    // Proceed cleanly with video-only stream if AudioContext is restricted
  }

  const playTransitionChime = (freq: number) => {
    if (!audioCtx || !audioDest) return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.18);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(gain);
      gain.connect(audioDest);
      osc.start(now);
      osc.stop(now + 0.46);
    } catch {
      // ignore
    }
  };

  const combinedStream = new MediaStream(tracks);
  const candidateTypes = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  const chosenMime = candidateTypes.find((t) => MediaRecorder.isTypeSupported(t)) || 'video/webm';
  const extension: 'mp4' | 'webm' = chosenMime.includes('mp4') ? 'mp4' : 'webm';

  const recorder = new MediaRecorder(combinedStream, {
    mimeType: chosenMime,
    videoBitsPerSecond: 6_500_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const donePromise = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: chosenMime }));
  });

  const msPerChapter = Math.max(1800, options?.durationPerChapterMs ?? 5500); // 12 * 5.5s = 66s Full Tour
  const fps = 30;
  const framesPerChapter = Math.round((msPerChapter / 1000) * fps);
  const totalFrames = FULL_APP_BOOK_CHAPTERS.length * framesPerChapter;

  recorder.start(250);

  for (let i = 0; i < FULL_APP_BOOK_CHAPTERS.length; i++) {
    const ch = FULL_APP_BOOK_CHAPTERS[i];
    playTransitionChime(320 + i * 28);

    if (options?.enableVoiceNarration !== false && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(ch.narrationScript);
        utter.lang = 'fr-FR';
        utter.rate = 1.1;
        window.speechSynthesis.speak(utter);
      } catch {
        // ignore speech synthesis issues
      }
    }

    const baseChapterCanvas = renderChapterScreenToCanvas(ch);

    for (let f = 0; f < framesPerChapter; f++) {
      const globalFrame = i * framesPerChapter + f;
      const pct = Math.round(((globalFrame + 1) / totalFrames) * 100);
      if (f % 15 === 0) {
        options?.onProgress?.(
          pct,
          `Rendu 1080p HD · Chapitre ${i + 1}/${FULL_APP_BOOK_CHAPTERS.length} : ${ch.title}`
        );
      }

      ctx.fillStyle = '#09070B';
      ctx.fillRect(0, 0, width, height);

      const progressInChapter = f / framesPerChapter;
      const scale = 1 + 0.015 * Math.sin(progressInChapter * Math.PI);
      const drawW = 1860 * scale;
      const drawH = 1046 * scale;
      const dx = (width - drawW) / 2;
      const dy = (height - drawH) / 2;

      ctx.drawImage(baseChapterCanvas, dx, dy, drawW, drawH);

      const activeIdx = Math.min(2, Math.floor(progressInChapter * 3));
      const highlightX = 360 + activeIdx * 600;
      const highlightY = 395;
      ctx.save();
      ctx.strokeStyle = 'rgba(225, 29, 100, 0.85)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(highlightX, highlightY, 24 + Math.sin(f * 0.25) * 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = 'rgba(13, 11, 14, 0.92)';
      ctx.fillRect(0, height - 26, width, 26);
      ctx.fillStyle = '#E11D64';
      ctx.fillRect(0, height - 8, Math.round((width * (globalFrame + 1)) / totalFrames), 8);

      ctx.fillStyle = '#E7C796';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(
        `HEYDERN · AI VIDEO, STREAMING & BUSINESS STUDIO · DEMO 1080P · CHAPITRE ${ch.number}/${FULL_APP_BOOK_CHAPTERS.length} · ${pct}%`,
        28,
        height - 12
      );

      await new Promise((r) => setTimeout(r, 33));
    }
  }

  recorder.stop();
  const blob = await donePromise;
  if (audioCtx) {
    void audioCtx.close().catch(() => {});
  }
  return {
    blob,
    extension,
    mimeType: chosenMime,
    durationSec: Math.round((msPerChapter * FULL_APP_BOOK_CHAPTERS.length) / 1000),
  };
}
