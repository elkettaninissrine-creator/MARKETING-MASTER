# HEYDERN — Manuel Officiel Complet (AI Video, Streaming & Business Studio)

> **Plateforme tout-en-un de Production Vidéo IA illimitée, Streaming Live & OBS, Studio 3D Spatial, Émulation & Pilotage Android, Media Buying Autonome & Web Search, Prospection Google Maps + WA Sender, Hub Bureautique, CRM, RH, ClickUp Hybride, Agents IA, Workflows `n8n-master`, Contrôle Total du PC Windows (`8765`) & Distribution Multi-Plateformes (`Web PWA` · `Windows .exe` · `Android .apk`).**

---

## Table des Matières Complète (100 % des Modules HEYDERN)

1. [Architecture Générale & Comptes Multi-Utilisateurs](#1-architecture-générale--comptes-multi-utilisateurs)
2. [Installation Multi-Formats : Web PWA, Windows (.exe), Android (.apk) & Installateur PC 1-Clic](#2-installation-multi-formats--web-pwa-windows-exe-android-apk--installateur-pc-1-clic)
3. [Les 12 Dossiers Auto-Créés (`studio-workspace/`)](#3-les-12-dossiers-auto-créés-studio-workspace)
4. [0. Catégories Métier & Personnalisation IA](#4-0-catégories-métier--personnalisation-ia)
5. [1 & 2. Copilote Stratégique, 5 Scripts Viraux & Clonage Vocal](#5-1--2-copilote-stratégique-5-scripts-viraux--clonage-vocal)
6. [3 & 4. Éditeur Rapide (Lot Illimité), Éditeur Pro FilmCraft-Lite, DaVinci Resolve 19 & Studio 3D](#6-3--4-éditeur-rapide-lot-illimité-éditeur-pro-filmcraft-lite-davinci-resolve-19--studio-3d)
7. [Studio Streaming & Recording Live + Gaming & `obs-studio-master`](#7-studio-streaming--recording-live--gaming--obs-studio-master)
8. [Émulateur Android 15 & Liaison Smartphone (ADB USB/Wi-Fi & Scrcpy)](#8-émulateur-android-15--liaison-smartphone-adb-usbwi-fi--scrcpy)
9. [Hub Bureautique Réel (Word, Excel, Google Drive/Sheets/Docs) & CRM Commercial](#9-hub-bureautique-réel-word-excel-google-drivesheetsdocs--crm-commercial)
10. [WA Sender Bulk WhatsApp & Prospection B2B Google Maps](#10-wa-sender-bulk-whatsapp--prospection-b2b-google-maps)
11. [Media Buying Autonome, Market Intelligence Web Search & Finance / Trading IA](#11-media-buying-autonome-market-intelligence-web-search--finance--trading-ia)
12. [Suite Entreprise : ClickUp Clone Hybride, RH, Call Center ML, Business OS, Sites Web & Cerveau ML](#12-suite-entreprise--clickup-clone-hybride-rh-call-center-ml-business-os-sites-web--cerveau-ml)
13. [Agents IA, Skills, `marketingskills-main`, `n8n-master`, Automation & Dev Studio (GitHub Copilot)](#13-agents-ia-skills-marketingskills-main-n8n-master-automation--dev-studio-github-copilot)
14. [Routeur 16 LLM Gratuits + API UNI, Ollama `qwen3:8b`, Pont PC `8765`, PC Access `4789` & Télécommande Vocale](#14-routeur-16-llm-gratuits--api-uni-ollama-qwen38b-pont-pc-8765-pc-access-4789--télécommande-vocale)
15. [Build, QA & Kit de Livraison (Audit E2E 7 Missions, PDF, Word, Vidéo 1080p, `.bat` & `.zip`)](#15-build-qa--kit-de-livraison-audit-e2e-7-missions-pdf-word-vidéo-1080p-bat--zip)
16. [API REST Backend & Dépannage Rapide](#16-api-rest-backend--dépannage-rapide)

---

## 1. Architecture Générale & Comptes Multi-Utilisateurs

- **Frontend** : React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + Three.js + Leaflet/Google Maps + `jspdf` + `docx`.
- **Backend** : Express + TypeScript (`server.ts`, port `3000`) hébergeant le routeur multi-LLM (16 moteurs gratuits + `API UNI` + Ollama local), les exports binaires OpenXML, le proxy Google Workspace & Google Maps, le stockage workspace, les pipelines CRM / RH / Call Center / Media Buying / WA Sender / ClickUp / Finance, et les sondes QA système.
- **Comptes Multi-Utilisateurs & Reprise de Session Business** :
  - Bouton **Compte / Login & Sauvegarder** accessible en permanence dans l’en-tête (`HeaderAccountLoginModal.tsx`) et onglet dédié **Compte** (`AccountSyncModule.tsx`).
  - Authentification Firebase Auth + synchronisation Firestore (`ai-studio-boss4lifemarketi-6b0b08ab-f98a-4176-87ea-e29678d4462e`) avec repli session locale sécurisée.
  - Chaque utilisateur peut créer son compte, se connecter, sauvegarder l’intégralité de son espace business en cours (projets, scripts, campagnes, CRM, leads Maps, réglages) et reprendre son travail exactement là où il s’est arrêté.

---

## 2. Installation Multi-Formats : Web PWA, Windows (`.exe`), Android (`.apk`) & Installateur PC 1-Clic

### A. Lancement Web & PWA (Navigateur / Bureau / Mobile)
```bash
npm install
npm run dev
# Ouvrir http://localhost:3000 puis cliquer sur "Installer l'app" (PWA HEYDERN)
```

### B. Build Production Web
```bash
npm run build
npm start
```

### C. Packaging Windows Desktop (`.exe` via Electron)
- `electron/main.cjs`, `electron/preload.cjs` et `electron-builder.json` pré-configurés (`appId: "com.heydern.studio"`, `productName: "HEYDERN"`).
- Cibles : Installateur **NSIS Setup `.exe`** + **`HEYDERN-Portable.exe`** dans `dist-releases/windows/`.
- Lance automatiquement le provisionnement des 12 dossiers (`Documents/HEYDERN_Studio`), le Pont PC (`8765`) et `OLLAMA_MODELS=E:\Ollama\models`.

### D. Packaging Android Mobile (`.apk` via Capacitor)
- `capacitor.config.ts` (`appId: "com.heydern.studio"`, `appName: "HEYDERN"`, `webDir: "dist"`) et `android-template/AndroidManifest.xml` (permissions `CAMERA`, `RECORD_AUDIO`, `READ_MEDIA_*`, `INTERNET`, `ACCESS_WIFI_STATE` + liaison vers le Pont PC maître `8765`).
```bash
npm run build
npx cap sync android
cd android && gradlew assembleDebug
```

### E. Installateur PC Windows 1-Clic sur `E:\` (Sans Docker)
- Téléchargeable depuis l’en-tête (**Installer sur mon PC (1-Clic)**) ou dans `HEYDERN_RELEASE_PACKAGE.zip` : **`INSTALL_HEYDERN_PC.bat`**.
- Installe et configure automatiquement sur `E:\` : Python 3.11, Node.js 20, FFmpeg, Ollama (`qwen3:8b` dans `E:\Ollama\models`), l’éditeur `E:\FilmCraft-Lite`, le serveur Pont PC `E:\PC_Bridge\pc_control_bridge.py` (`8765`) et crée les raccourcis **`Lancer_HEYDERN_Bridge.bat`** et **`START_HEYDERN_WEB.bat`**.

### F. Compilation Automatique des 3 Plateformes
- Dans **`Build, QA & Kit de Livraison`**, téléchargez **`BUILD_ALL_3_PLATFORMS.bat`** ou l’archive complète **`HEYDERN_RELEASE_PACKAGE.zip`** pour générer en une seule passe `dist-releases/webapp/`, `dist-releases/windows/` (`.exe`) et `dist-releases/android/` (`.apk`).

---

## 3. Les 12 Dossiers Auto-Créés (`studio-workspace/`)

| # | Dossier | Rôle |
|---|---|---|
| 01 | `01_images/` | Visuels produits, miniatures, shootings Model, overlays PNG & rendus 3D |
| 02 | `02_videos/` | Rushs vidéo, captures WebRTC Live, replays Gaming & démos générées |
| 03 | `03_scripts/` | Scripts marketing, propositions CRM & documents Word (`.docx`) |
| 04 | `04_prompts/` | Prompts IA réutilisables & briefs produits |
| 05 | `05_audio/` | Musiques, voix-off synthétisées (Gemini TTS / ElevenLabs) |
| 06 | `06_exports/` | Vidéos finales HD/4K, Usine en Lot, PDF Manuel, Word, `.zip` Release |
| 07 | `07_workflows/` | Définitions JSON des workflows visuels `n8n-master` & triggers |
| 08 | `08_projets/` | Projets complets, feuilles Excel (`.xlsx`), mémoire ML & configs API UNI |
| 09 | `09_voix_clones/` | Profils et échantillons de clonage vocal & notes vocales WhatsApp/Telegram |
| 10 | `10_campagnes/` | Packs campagnes Media Buying (Meta, TikTok, Google Ads) |
| 11 | `11_templates/` | Templates de montage, LUTs DaVinci `.cube` & scènes OBS JSON |
| 12 | `12_imports_pc/` | Point d’entrée rapide pour vos fichiers importés depuis C:\ ou E:\ |

---

## 4. `0. Catégories` Métier & Personnalisation IA

- **5 Profils Créateurs Phares** : **YouTuber**, **Gamer**, **Streamer**, **Marketer** et **Model** — complétés par E-Commerce, Beauté & Capillaire, Immobilier, B2B, Restauration, Infoproduits/Coaching et **Catégorie Personnalisée**.
- Sélectionner un profil adapte immédiatement :
  - Le format cible (`9:16`, `16:9`, `1:1`, `4:5`) et le thème visuel.
  - Les hooks publicitaires, l’angle éditorial et le vocabulaire métier.
  - Le prompt système du **Copilote**, des **Agents IA**, de la **Prospection** et du **CRM**.

---

## 5. `1 & 2. Copilote` Stratégique, 5 Scripts Viraux & Clonage Vocal

- **Copilote Exécutif (`StepCopilotMaster.tsx`)** : 6 rôles IA (CEO Master, Réalisateur Vidéo, Copywriter Pub, Studio Voix, Media Buyer 10R, Architecte Dossiers) exécutant de vraies actions dans l’app (mise à jour du brief, génération de scripts, lancement batch, planification).
- **Générateur de 5 Scripts / 1 Dossier (`StepScripts.tsx`)** : produit simultanément 5 angles marketing complets (Douleur/Solution, Preuve Sociale, Urgence, Story, Comparatif) en **Français**, **Darija Marocaine**, **Bilingue** ou **English**.
- **Clonage Vocal & Synthèse Audio** : Gemini TTS gratuit + ElevenLabs (avec voix dédiée et sauvegarde dans `05_audio/` et `09_voix_clones/`).

---

## 6. `3 & 4. Éditeur Rapide`, Éditeur Pro `FilmCraft-Lite`, `DaVinci Resolve 19` & `Studio 3D`

- **Barre de Résolutions & Safe Zones Sociales** : `9:16` (TikTok / Reels / Shorts `1080×1920`), `16:9` (YouTube / Twitch / FB `1920×1080`), `1:1` (`1080×1080`), `4:5` (`1080×1350`).
- **Éditeur Rapide (`3. Éditeur`)** : import instantané Vidéo/Images/Audio/Logo, rendu WebM/MP4 HD/4K sans limite de durée, et **Usine Vidéo en Lot (jusqu’à 50 variations exportées d’affilée)**.
- **Éditeur Pro (`4. Éditeur Pro` + `E:\FilmCraft-Lite`)** : timeline multi-pistes (`T1`, `V2`, `V1`, `A1`), découpe Razor (`S`), raccourcis `J/K/L`, onglet **AE & IA** (Keyframes `Linear/Ease/Spring`, Glitch, Zoom Blur, Whip Pan, Speed Ramp, Stabilisation, Background Removal, Auto-Reframe `9:16`, Sous-titres Karaoké `.ASS`, HUD Streamer/Marketer/Model).
- **Blackmagic DaVinci Resolve Studio 19 (`DaVinciResolvePanel.tsx`)** : workflow complet 6 pages (*Cut, Edit, Fusion, Color, Fairlight, Deliver*), étalonnage LUT colorimétrique, pont `E:\FilmCraft-Lite` / Resolve local et export timeline **`.FCPXML 1.10`** prêt à importer dans DaVinci Resolve.
- **Studio 3D & IA (`Studio3DModule.tsx`)** : scène **Three.js WebGL PBR** interactive avec éclairage studio, matériaux métallisés/verre, géométries produits & mockups 3D, génération de scènes par IA, export géométrique **`.OBJ`** et enregistreur vidéo 3D **`.WEBM`** transparent vers l’éditeur.

---

## 7. Studio Streaming & Recording Live + Gaming & `obs-studio-master`

- **Studio Live & Recording (`StreamingRecordingStudio.tsx`)** :
  - Capture **WebRTC réelle** : Écran HD (`getDisplayMedia`), Webcam (`getUserMedia`), mode **Picture-in-Picture (PiP)** 1280×720 @ 30fps avec mixage audio micro/système `AudioContext` + VU-mètre 48 kHz et Téléprompteur IA intégré.
  - Archivage automatique `.webm` dans `02_videos/` et envoi en 1 clic vers l’Éditeur Pro.
  - Pré-réglages **RTMP Multi-Live** (YouTube, Twitch, Kick, TikTok, Facebook) + commande **FFmpeg RTMP Relay**.
- **Gaming & `obs-studio-master` (`GamingModule.tsx`)** :
  - Hub connecté à **16 plateformes Gaming** (Twitch, Kick, YouTube Gaming, Discord, Steam, TikTok Live, Rumble, Trovo, etc.).
  - Intégration **`obs-studio-master`** (`ws://localhost:4455`), générateur de scènes OBS `.json`, scripts Lua et monitoring encodeurs **NVENC / AV1**.

---

## 8. Émulateur Android 15 & Liaison Smartphone (`ADB` & `Scrcpy`)

- **Émulateur Android 15 (`AndroidPhoneEmulatorModule.tsx`)** :
  - Smartphone interactif `9:16` intégré pour prévisualiser vos Reels/Shorts, tester l’application mobile **HEYDERN** et naviguer entre modules en mode tactile.
  - **Pont Téléphone Réel (`ADB` USB / Wi-Fi & `Scrcpy`)** : détection d’appareil Android connecté, miroir d’écran faible latence, installation directe de **`HEYDERN.apk`**, transfert bidirectionnel de vidéos/photos vers `02_videos/` et déclenchement de tâches PC depuis le téléphone.

---

## 9. Hub Bureautique Réel & CRM Commercial

- **Hub Bureautique (`OfficeHubModule.tsx`)** :
  - Génération binaire authentique **Microsoft Word (`.docx`)** via `docx` et **Microsoft Excel (`.xlsx`)** multi-feuilles via `xlsx`.
  - Connecteur **Google Workspace OAuth2** (`drive.file`, `spreadsheets`, `documents`) : vérification jeton en direct (conservé uniquement en mémoire), listing Drive, upload fichiers, création réelle de **Google Sheets** et **Google Docs**.
- **Module CRM (`CRMModule.tsx`)** :
  - Pipeline **Kanban (5 colonnes)** + **Tableau filtrable** + recherche + barre KPI (Total, Qualifiés, Convertis, Taux).
  - Tagging automatique selon la catégorie active, bouton **`.docx` par prospect** (Proposition Commerciale instantanée) et exports globaux Excel/Word.

---

## 10. WA Sender Bulk WhatsApp & Prospection B2B Google Maps

- **Prospection Google Maps (`WaSenderGoogleMapsModule.tsx`)** :
  - Recherche temps réel via **Google Maps Places API (New)** par activité, mot-clé et ville/zone géographique.
  - Affichage sur carte interactive avec coordonnées, note moyenne, téléphone, site web et qualification IA du prospect.
  - Ajout direct des entreprises extraites dans le **CRM** ou dans la file de campagne WhatsApp.
- **WA Sender & Management WhatsApp** :
  - Éditeur de messages personnalisés par variables (`{{nom}}`, `{{entreprise}}`, `{{ville}}`, `{{offre}}`), pièces jointes média/vidéo et gestion des réponses.
  - File d’envoi **Bulk sécurisée** avec délais anti-ban configurables, statuts en direct (En attente, Envoyé, Répondu, Erreur) et historique persistant.

---

## 11. Media Buying Autonome, Market Intelligence Web Search & Finance / Trading IA

- **Media Buying & Web Search (`MediaBuyingMarketIntelModule.tsx`)** :
  - Création et lancement assisté de campagnes publicitaires **Meta Ads, TikTok Ads et Google Ads** (objectifs ROAS/Leads/Trafic, ciblage audience, budgets journaliers, créatives issues du studio).
  - **Analyse Marché Marketing & Finance + Web Search Temps Réel** via **Gemini Google Search Grounding** (veille concurrentielle, tendances produits, coûts CPM/CPA estimés, sources web vérifiées).
  - Export du plan média complet et recommandations d’optimisation budgétaire par IA.
- **Finance & Trading IA (`FinanceTradingModule.tsx`)** :
  - Terminal d’analyse marchés (Crypto, Forex, Actions, Matières Premières), calcul de ratios Risque/Récompense, journal de trading, prévisions macro IA et alertes de volatilité.

---

## 12. Suite Entreprise : ClickUp Clone Hybride, RH, Call Center ML, Business OS, Sites Web & Cerveau ML

- **ClickUp Clone Hybride (`ClickUpCloneModule.tsx`)** : espaces, listes, tâches assignables indifféremment aux **équipes humaines** et aux **Agents IA** avec exécution automatique des sous-tâches.
- **Human Resources / RH (`HumanResourcesModule.tsx`)** : répertoire collaborateurs, contrats, suivi congés/présences, fiches de poste et génération de documents RH.
- **Call Center ML Auto-Apprenant (`CallCenterModule.tsx`)** : scripts d’appels entrants/sortants en FR, Darija & EN, qualification automatique des objections et apprentissage continu sur les appels réussis.
- **Business OS (`BusinessOsModule.tsx`)** : pilotage trésorerie, devis/factures, marges par offre et tableau de bord dirigeant.
- **Sites Web (`WebsitesModule.tsx`)** : constructeur de landing pages haute conversion, formulaires connectés au CRM et pont publication web.
- **Cerveau ML Personnel (`PersonalMlBrainModule.tsx`)** : moteur d’apprentissage adaptatif (`personal_ml_memory.json`) qui mémorise vos préférences de style, hooks performants, formats et habitudes d’utilisation à travers toute l’app.

---

## 13. Agents IA, Skills, `marketingskills-main`, `n8n-master`, Automation & Dev Studio

- **Agents IA (`AgentsModule.tsx`)** : agents spécialisés internes (Stratège Ads, Scriptwriter, Monteur, Closer CRM, Agent Gaming, CFO) + agents externes par webhook, exécutables avec injection du contexte projet & catégorie.
- **Skills & `marketingskills-main` (`SkillsModule.tsx`)** : catalogue complet CRUD (24+ skills actifs) + bibliothèque officielle **`marketingskills-main`** (CRO, Paid Ads, Copywriting, Programmatic SEO, Email Flows).
- **Workflows `n8n-master` (`AppWorkflowsHub.tsx` & `N8nMasterIntegrationPanel.tsx`)** : éditeur nodal visuel + intégration monorepo **`n8n-master` (port `5678`)**, générateur de Custom Node TypeScript **`HeydernMaster.node.ts`** (et compatibilité workflows existants) + pipelines LangChain.
- **Centre d’Automation (`AutomationModule.tsx`)** : déclencheurs cron, webhooks entrants, règles `Si événement -> Action studio` et files de publication.
- **Dev Studio & GitHub Copilot (`DevStudioModule.tsx`)** : génération et audit de code React/TypeScript/Python/FFmpeg/OBS Lua avec assistant multi-repo façon GitHub Copilot.

---

## 14. Routeur 16 LLM Gratuits + API UNI, Ollama `qwen3:8b`, Pont PC `8765`, PC Access `4789` & Télécommande Vocale

- **Routeur 16 LLM Gratuits + API UNI (`StepApiIntegrations.tsx` & `UniApiAndSpecializedLinksPanel.tsx`)** :
  - Bascule automatique intelligente (**Auto**) entre Google Gemini, Groq, OpenRouter, Mistral, SambaNova, HuggingFace, Cohere, DeepSeek, Cerebras, Together, Fireworks, Perplexity, Cloudflare, etc. + **Ollama local (`qwen3:8b` sur `E:\Ollama\models`, port `11434`)**.
  - **Connecteur Universel `API UNI`** : ajoutez n’importe quelle API OpenAI-compatible gratuite ou privée en 10 secondes via interface graphique (`custom_uni_free_llm_apis.json`).
- **Pont Contrôle PC Windows (`8765`) & PC Access (`4789`) (`PcAccessModule.tsx`)** :
  - Serveur FastAPI local `E:\PC_Bridge\pc_control_bridge.py` (`8765`, jeton sécurisé) + agent PC Access (`127.0.0.1:4789`) permettant à l’IA de lire/écrire sur `C:\` et `E:\` (`E:\FilmCraft-Lite`), lancer PowerShell, exécuter FFmpeg local et capturer l’écran.
- **Télécommande Vocale Mobile (`Telegram` & `WhatsApp`) (`voiceAgentDispatcher.ts`)** :
  - Envoyez un message texte ou une note vocale depuis Telegram ou WhatsApp pour créer un script, lancer un montage, chercher des leads Google Maps ou déclencher une action sur votre PC à distance.

---

## 15. Build, QA & Kit de Livraison (Audit E2E 7 Missions, PDF, Word, Vidéo 1080p, `.bat` & `.zip`)

Dans l’onglet **`Build, QA & Kit de Livraison`** (`AdminModule.tsx` + `ReleaseDeliveryKitPanel.tsx`) et dans **`Livre-Manuel`** (`ReadMeBookModal.tsx`) :
1. **Vérificateur 3 Plateformes en Direct** : contrôle ligne par ligne (`OK` / `Corrigé`) pour Web App PWA (`vite.config.ts`, `manifest.json`, icônes, SW), Windows Desktop `.EXE` (`electron/main.cjs`, `preload.cjs`, `electron-builder.json`) et Mobile Android `.APK` (`capacitor.config.ts`, `AndroidManifest.xml`, liaison PC `8765`).
2. **Kit de Génération Réel (Zéro Mock)** :
   - **`Télécharger README.md Complet`** : exporte cette documentation exhaustive.
   - **`Télécharger le Livre-Manuel PDF (.pdf)`** : génère via `jsPDF` **`HEYDERN_MANUEL_COMPLET.pdf`** (page de garde, table des matières paginée, tableau des 14 groupes de modules, raccourcis clavier et 12 chapitres illustrés avec diagrammes annotés).
   - **`Télécharger le Fichier Word (.docx)` + `Exporter vers Google Docs`** : génère **`HEYDERN_DOCUMENTATION.docx`** OpenXML modifiable ou l’envoie directement vers Google Docs API.
   - **`Générer & Télécharger la Vidéo Démo Complète`** : rend en **1920×1080 Full HD** via Canvas + WebAudio + narration vocale FR **`HEYDERN_DEMO_COMPLETE.webm`** / **`.mp4`** couvrant les 12 chapitres de l’app.
3. **Suite Auto-Tests E2E (7 Missions)** : teste en direct Catégories/ML, Agents/LLM/API UNI, Workflows n8n, Éditeurs/DaVinci/3D, Studio Live/Android/WA/Maps, Bureautique/CRM/Media Buying et Pont PC `8765`.
4. **App Builder IA** : permet de personnaliser la marque, les couleurs, les menus et de créer de nouveaux onglets sur mesure stockés et affichés dans la barre de suite.

---

## 16. API REST Backend & Dépannage Rapide

### Principaux Endpoints Backend (`http://localhost:3000`)
- `GET /api/health` — État serveur, nombre de moteurs LLM actifs et des 12 dossiers.
- `GET /api/release/verify-3-platforms` — Audit complet Web App PWA, Electron `.exe` & Capacitor `.apk`.
- `GET /api/release/readme` — Téléchargement direct du manuel `README_HEYDERN_COMPLET.md`.
- `GET /api/release/download-package-zip` — Génération et téléchargement de l’archive générale `HEYDERN_RELEASE_PACKAGE.zip`.
- `POST /api/qa/run-full-e2e-audit` — Exécution de la suite de validation E2E (7 missions).
- `POST /api/office/export-docx` & `POST /api/office/export-xlsx` — Exports binaires Word & Excel.
- `GET /api/google-workspace/verify`, `drive/files`, `sheets/create`, `docs/create` — Connecteur Google Workspace OAuth2.
- `POST /api/wa-sender/*` & `POST /api/maps-prospecting/*` — Envoi WhatsApp & extraction Google Maps Places API (New).
- `POST /api/media-buying/*` — Campagnes Ads & Gemini Google Search Grounding.
- `GET/POST/PATCH/DELETE /api/crm/leads`, `/api/admin/agents`, `/api/admin/skills`, `/api/hr/*`, `/api/clickup/*`, `/api/finance/*`.
- `GET /api/workspace/folders`, `POST /api/workspace/init`, `POST /api/workspace/save` — Gestion des 12 dossiers `studio-workspace/`.

### Dépannage Rapide
- **Pas de réponse LLM Cloud ?** Vérifiez `.env` ou sélectionnez **`auto`** / **`Ollama qwen3:8b`** / **`API UNI`** dans `7. API & Dossiers`.
- **Pont PC `8765` ou Ollama `11434` déconnecté ?** Double-cliquez sur **`Lancer_HEYDERN_Bridge.bat`** sur votre Bureau ou exécutez **`INSTALL_HEYDERN_PC.bat`**.
- **Capture caméra/écran bloquée ?** Autorisez caméra, micro et partage d’écran sur `http://localhost:3000` ou HTTPS.
- **Quota Google Maps / Workspace expiré ?** Vérifiez votre clé Google Maps ou régénérez un jeton OAuth2 frais (validité ~60 min).
