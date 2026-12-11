import {
  extractJsonSafely,
  FreeProviderId,
  generateWithFreeRouter,
  getProviderStatuses,
} from './freeLlmRouter.ts';
import {
  autoPlanAndScheduleCampaign,
  CampaignObjectiveId,
  createScheduledPublication,
  executeScheduledPublication,
  listScheduledPublications,
  PublishFrequency,
  PublishPlatformId,
} from './publishScheduler.ts';
import { listSocialConnections } from './socialConnections.ts';
import { listAllClonedVoices, synthesizeWithVoiceEngine } from './voiceCloneService.ts';
import {
  addTopicsToQueue,
  listWorkflows,
  runWorkflowById,
  upsertWorkflow,
  WorkflowNodeKind,
} from './workflowEngine.ts';
import {
  APP_BRAND_NAME,
  ensureWorkspaceFolders,
  listWorkspaceFolders,
  saveTextToWorkspaceFolder,
} from './workspaceFolders.ts';
import { searchPexelsVideo } from './comfyUiClient.ts';
import { matchRelevantSkillsForPrompt } from './externalSkillsLoader.ts';
import { analyzeNeedAndRecommend, RecommendedResource } from './needRecommender.ts';
import { getUnifiedAgentById } from './agentRegistry.ts';
import { AdminSkillLike, buildUnifiedSkillsCatalog } from './commandBarRegistry.ts';

export type AgentRoleId = string;

export interface ExecutedActionResult {
  action: string;
  status: 'success' | 'error';
  summary: string;
  data?: Record<string, unknown>;
}

export interface GuidanceStep {
  label: string;
  description: string;
  command?: string;
  navigateTo?: 'copilot' | 'product' | 'script' | 'studio' | 'pro-editor' | 'autopilot' | 'publish' | 'api';
}

export interface BatchVideoVariation {
  id: string;
  angle: string;
  hookTitle: string;
  hookSubtitle: string;
  showcaseHeading: string;
  showcaseSubheading: string;
  benefitsHeading: string;
  benefits: [string, string, string, string];
  offerBadge: string;
  ctaHeading: string;
  ctaSubheading: string;
  tagline: string;
  voiceover: string;
  format?: '9:16' | '4:5' | '1:1' | '16:9';
}

export interface ChatClientDirectives {
  navigateTo?: 'copilot' | 'product' | 'script' | 'studio' | 'pro-editor' | 'autopilot' | 'publish' | 'api';
  updateBrief?: {
    productName?: string;
    brandName?: string;
    heroPrice?: string;
    heroOfferLabel?: string;
    cityOrZone?: string;
    contactValue?: string;
  };
  setFormat?: '9:16' | '4:5' | '1:1' | '16:9';
  setLanguage?: 'darija' | 'french' | 'bilingual' | 'english';
  setCustomDurationSec?: number;
  applyScript?: Record<string, unknown>;
  applyAudioUrl?: string;
  applyVideoSrc?: string;
  triggerVideoExport?: boolean;
  queueBatchVideos?: BatchVideoVariation[];
  refreshPublishSchedule?: boolean;
  refreshWorkflows?: boolean;
}

interface PlannedAction {
  type:
    | 'update_project'
    | 'generate_scripts'
    | 'batch_generate_videos'
    | 'generate_voiceover'
    | 'list_cloned_voices'
    | 'schedule_publish'
    | 'auto_plan_10_networks'
    | 'publish_now_all'
    | 'list_social_connections'
    | 'add_topic_queue'
    | 'run_workflow'
    | 'create_workflow'
    | 'sync_workflows_to_folder'
    | 'generate_marketing_pack'
    | 'list_folders'
    | 'organize_workspace_folders'
    | 'save_project_snapshot'
    | 'save_template'
    | 'list_llm_status'
    | 'export_video'
    | 'open_pro_editor';
  params?: Record<string, unknown>;
}

interface ChatPlanResponse {
  reply: string;
  actions?: PlannedAction[];
  guidanceSteps?: GuidanceStep[];
}

const ALL_10_PLATFORMS: PublishPlatformId[] = [
  'facebook',
  'instagram',
  'tiktok',
  'youtube',
  'whatsapp',
  'snapchat',
  'linkedin',
  'x',
  'pinterest',
  'telegram',
];

export async function executeChatCommand(options: {
  message: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  activeProject?: {
    name?: string;
    format?: string;
    language?: string;
    brief?: Record<string, string>;
    script?: Record<string, unknown>;
  };
  preferredProvider?: FreeProviderId;
  selectedModelId?: string;
  selectedMediaEngine?: string;
  activeSkills?: string[];
  studioSkillsCatalog?: AdminSkillLike[];
  agentRole?: AgentRoleId;
}): Promise<{
  reply: string;
  executedActions: ExecutedActionResult[];
  guidanceSteps: GuidanceStep[];
  clientDirectives: ChatClientDirectives;
  agentRole: AgentRoleId;
  meta: {
    providerName: string;
    model: string;
    latencyMs: number;
    agentName?: string;
    agentCategory?: string;
    selectedModelId?: string;
    selectedMediaEngine?: string;
    fallbackChain?: string[];
    activatedSkills?: string[];
    recommendedResources?: RecommendedResource[];
  };
}> {
  const activeAgent = getUnifiedAgentById(options.agentRole);
  const role: AgentRoleId = activeAgent.id;
  // Always honor selected LLM provider with automatic multi-LLM fallback on quota/error
  const provider: FreeProviderId =
    options.preferredProvider && options.preferredProvider !== 'auto'
      ? options.preferredProvider
      : activeAgent.provider || 'auto';
  const selectedMediaEngine = options.selectedMediaEngine?.trim() || '';
  const selectedModelId = options.selectedModelId?.trim() || provider;

  const projectBrief = options.activeProject?.brief || {};
  const defaultTopic = projectBrief.productName || options.activeProject?.name || '';
  const defaultBrand = projectBrief.brandName || '';
  const defaultPrice = projectBrief.heroPrice || '';
  const defaultLang =
    (options.activeProject?.language as 'darija' | 'french' | 'bilingual' | 'english') || 'french';

  const existingWorkflows = listWorkflows().map((w) => ({ id: w.id, name: w.name }));
  const existingScheduleCount = listScheduledPublications().length;
  const { localVoices, elevenLabsVoices } = await listAllClonedVoices();
  const socialConnections = listSocialConnections();
  const activeProviders = getProviderStatuses().filter((p) => p.configured);
  const foldersSnapshot = listWorkspaceFolders();

  const clonedVoicesSummary = localVoices.map((v) => ({
    id: v.id,
    name: v.name,
    engine: v.engine,
  }));

  const allowedToolsLine =
    activeAgent.allowedTools.length > 0
      ? activeAgent.allowedTools.join(', ')
      : 'tous les outils live du studio';

  const systemInstruction = `Tu es ${activeAgent.name} (${activeAgent.category}) au sein de ${APP_BRAND_NAME}.
Rôle actif : ${activeAgent.role}
Instructions expert : ${activeAgent.systemPrompt}
Outils prioritaires autorisés : ${allowedToolsLine}
L'utilisateur te parle (voix, texte, Telegram ou WhatsApp, en français, darija marocain ou anglais) : tu EXÉCUTES réellement et sans limite ses demandes en enchaînant automatiquement tous les outils nécessaires, ET tu le guides vers la prochaine étape la plus rentable !

Tu DOIS répondre STRICTEMENT en JSON valide :
{
  "reply": "Réponse ultra-claire, concise et orientée résultat dans la langue de l'utilisateur résumant exactement ce que tu viens d'exécuter.",
  "actions": [
    { "type": "...", "params": { ... } }
  ],
  "guidanceSteps": [
    {
      "label": "Action suivante (max 5 mots)",
      "description": "Courte explication (1 phrase)",
      "command": "Commande directe exécutable en 1 clic",
      "navigateTo": "copilot|script|studio|pro-editor|autopilot|publish|api"
    }
  ]
}

21 Outils Réels que tu peux enchaîner (jusqu'à 12 actions simultanées dans "actions") :
1. "update_project": params { productName?, brandName?, heroPrice?, heroOfferLabel?, cityOrZone?, contactValue?, format?: "9:16"|"4:5"|"1:1"|"16:9", language?: "darija"|"french"|"bilingual"|"english", customDurationSec?: number, navigateTo?: "copilot"|"script"|"studio"|"pro-editor"|"autopilot"|"publish"|"api" }
2. "generate_scripts": params { topic, brandName?, heroPrice?, language?, count?: number (5 à 20) } -> Génère N scripts vidéo sans limite, archive dans 03_scripts/ et charge le meilleur dans l'Éditeur !
3. "batch_generate_videos": params { topic, brandName?, heroPrice?, language?, count?: number (2 à 15), formats?: ["9:16","4:5","1:1","16:9"] } -> Génère un lot illimité de variations vidéo prêtes au rendu automatique dans l'Éditeur & 06_exports/ !
4. "generate_voiceover": params { text?, useClonedVoice?: boolean, clonedVoiceId?, voiceName?: "Kore"|"Zephyr"|"Puck"|"Charon"|"Fenrir", engine?: "aistudio"|"elevenlabs" } -> Génère la vraie piste voix-off dans 05_audio/ (avec ElevenLabs ou AI Studio gratuit) et la charge dans l'Éditeur !
5. "list_cloned_voices": params {} -> Liste toutes les voix clonées (ElevenLabs + Google AI Studio).
6. "auto_plan_10_networks": params { topic?, brandName?, heroPrice?, language?, objective?: "sales"|"awareness"|"messages"|"traffic", frequency?: "once"|"every_6h"|"every_12h"|"daily"|"3x_week"|"weekly", publishFirstNow?: boolean } -> L'IA choisit automatiquement les meilleures plateformes parmi les 10 réseaux (FB, IG, TikTok, YT, WA, Snap, LinkedIn, X, Pinterest, Telegram) + formats Reels/Stories/Ads et programme tout !
7. "schedule_publish": params { mode: "manual"|"auto", title?, topic?, platforms: ["facebook","instagram","tiktok","youtube","whatsapp","snapchat","linkedin","x","pinterest","telegram"], scheduledAt?: ISO8601, frequency?: "once"|"every_6h"|"every_12h"|"daily"|"3x_week"|"weekly", caption?, publishNow?: boolean } -> Programme une campagne sur les plateformes choisies.
8. "publish_now_all": params { topic?, brandName?, heroPrice?, language?, platforms?: [...] } -> Génère le pack complet et PUBLIE IMMÉDIATEMENT sur les 10 réseaux sélectionnés/connectés !
9. "list_social_connections": params {} -> État des 10 réseaux sociaux connectés.
10. "add_topic_queue": params { topics: ["sujet 1", "sujet 2"], language? } -> Ajoute des sujets à la Topic Queue autonome n8n.
11. "run_workflow": params { workflowId?, topic?, language? } -> Lance un workflow n8n existant (${JSON.stringify(existingWorkflows)}).
12. "create_workflow": params { name, nodes: ["trigger","scripts","voiceover","marketing","editor_prep","publish"] } -> Crée un workflow nodal n8n et l'archive dans 07_workflows/.
13. "sync_workflows_to_folder": params {} -> Exporte tous les workflows n8n dans le dossier 07_workflows/.
14. "generate_marketing_pack": params { topic?, brandName?, heroPrice?, language? } -> Génère les textes optimisés pour les 10 réseaux et archive dans 10_campagnes/ & 06_exports/.
15. "list_folders": params {} -> Liste les 12 dossiers de l'application (01_images → 12_imports_pc) et le nombre de fichiers.
16. "organize_workspace_folders": params {} -> Vérifie/crée les 12 dossiers automatiques et génère un rapport d'inventaire dans 10_campagnes/.
17. "save_project_snapshot": params { name? } -> Sauvegarde le projet complet dans 08_projets/.
18. "save_template": params { name?, notes? } -> Sauvegarde le script & style actuel comme template réutilisable dans 11_templates/.
19. "list_llm_status": params {} -> État des moteurs Free LLM actifs.
20. "export_video": params {} -> Ouvre l'Éditeur et déclenche immédiatement l'export vidéo HD.
21. "open_pro_editor": params {} -> Ouvre 4. Éditeur Pro (FilmCraft-Lite NLE multi-pistes sans limite).

Contexte live de ${APP_BRAND_NAME} :
- Date/heure : ${new Date().toISOString()}
- Projet actif : produit="${defaultTopic}", marque="${defaultBrand}", prix="${defaultPrice}", langue="${defaultLang}", format="${options.activeProject?.format || '9:16'}"
- 12 Dossiers App : ${foldersSnapshot.map((f) => `${f.key}(${f.fileCount})`).join(', ')}
- Voix clonées : ${JSON.stringify(clonedVoicesSummary)} (ElevenLabs: ${elevenLabsVoices.length})
- Réseaux connectés : ${socialConnections.filter((s) => s.connected).map((s) => s.platform).join(', ') || 'aucun encore'}
- Moteurs LLM actifs : ${activeProviders.map((p) => `${p.name} (${p.model})`).join(', ')}
- Publications programmées : ${existingScheduleCount}
- Règle d'or : Ne te contente JAMAIS de parler — EXÉCUTE réellement un maximum d'actions utiles dans "actions" et propose 2 à 3 "guidanceSteps" cliquables.`;

  const allCatalogSkills = buildUnifiedSkillsCatalog(options.studioSkillsCatalog || []);
  const requestedSkillTokens = Array.isArray(options.activeSkills)
    ? options.activeSkills.map((s) => String(s || '').trim()).filter(Boolean)
    : [];
  const explicitlySelectedSkills = allCatalogSkills.filter(
    (s) =>
      requestedSkillTokens.includes(s.id) ||
      requestedSkillTokens.some((tok) => tok.toLowerCase() === s.name.toLowerCase())
  );

  const matchedSkills = matchRelevantSkillsForPrompt(options.message, [], 3);
  const combinedSkillBlocks: Array<{ name: string; category: string; instructions: string }> = [];
  const seenSkillNames = new Set<string>();

  for (const s of explicitlySelectedSkills) {
    seenSkillNames.add(s.name.toLowerCase());
    combinedSkillBlocks.push({
      name: s.name,
      category: s.category,
      instructions: s.promptSnippet || s.description,
    });
  }
  for (const s of matchedSkills) {
    if (!seenSkillNames.has(s.name.toLowerCase())) {
      seenSkillNames.add(s.name.toLowerCase());
      combinedSkillBlocks.push({
        name: s.name,
        category: s.category,
        instructions: s.instructions,
      });
    }
  }

  const mediaEngineDirective = selectedMediaEngine
    ? `\n\nMoteur Média / Production prioritaire sélectionné par l'utilisateur : ${selectedMediaEngine.toUpperCase()} (si le service local est hors ligne ou quota atteint, appliquer automatiquement la bascule fallback ComfyUI -> Pexels -> médias locaux -> FFmpeg MP4 garanti).`
    : '';

  const enrichedSystemInstruction =
    combinedSkillBlocks.length > 0 || mediaEngineDirective
      ? `${systemInstruction}${mediaEngineDirective}${
          combinedSkillBlocks.length > 0
            ? `\n\nSkills actifs imposés pour cette exécution (${combinedSkillBlocks.map((s) => s.name).join(', ')}) :\n${combinedSkillBlocks
                .map((s) => `- [${s.name} · ${s.category}]: ${s.instructions}`)
                .join('\n')}`
            : ''
        }`
      : systemInstruction;

  const historyText = (options.history || [])
    .slice(-10)
    .map((m) => `${m.role === 'user' ? 'Utilisateur' : 'Agent'}: ${m.content}`)
    .join('\n');

  const planRes = await generateWithFreeRouter({
    preferredProvider: provider,
    expectJson: true,
    systemInstruction: enrichedSystemInstruction,
    prompt: `${historyText ? `Historique récent :\n${historyText}\n\n` : ''}Ordre utilisateur :\n${options.message}`,
  });

  const plan = extractJsonSafely<ChatPlanResponse>(planRes.text);
  const actions = Array.isArray(plan.actions) ? plan.actions.slice(0, 12) : [];

  const executedActions: ExecutedActionResult[] = [];
  const clientDirectives: ChatClientDirectives = {};

  let lastGeneratedVoiceoverText = String(options.activeProject?.script?.hookTitle || defaultTopic || '');

  for (const act of actions) {
    const p = act.params || {};
    try {
      if (act.type === 'update_project') {
        const briefPatch: ChatClientDirectives['updateBrief'] = {};
        if (typeof p.productName === 'string' && p.productName.trim()) briefPatch.productName = p.productName.trim();
        if (typeof p.brandName === 'string' && p.brandName.trim()) briefPatch.brandName = p.brandName.trim();
        if (typeof p.heroPrice === 'string' && p.heroPrice.trim()) briefPatch.heroPrice = p.heroPrice.trim();
        if (typeof p.heroOfferLabel === 'string' && p.heroOfferLabel.trim()) briefPatch.heroOfferLabel = p.heroOfferLabel.trim();
        if (typeof p.cityOrZone === 'string' && p.cityOrZone.trim()) briefPatch.cityOrZone = p.cityOrZone.trim();
        if (typeof p.contactValue === 'string' && p.contactValue.trim()) briefPatch.contactValue = p.contactValue.trim();

        if (Object.keys(briefPatch).length > 0) {
          clientDirectives.updateBrief = { ...(clientDirectives.updateBrief || {}), ...briefPatch };
        }
        if (p.format === '9:16' || p.format === '4:5' || p.format === '1:1' || p.format === '16:9') {
          clientDirectives.setFormat = p.format;
        }
        if (
          p.language === 'darija' ||
          p.language === 'french' ||
          p.language === 'bilingual' ||
          p.language === 'english'
        ) {
          clientDirectives.setLanguage = p.language;
        }
        if (typeof p.customDurationSec === 'number' && Number.isFinite(p.customDurationSec) && p.customDurationSec >= 5) {
          clientDirectives.setCustomDurationSec = Math.round(p.customDurationSec);
        }
        if (
          p.navigateTo === 'copilot' ||
          p.navigateTo === 'product' ||
          p.navigateTo === 'script' ||
          p.navigateTo === 'studio' ||
          p.navigateTo === 'pro-editor' ||
          p.navigateTo === 'autopilot' ||
          p.navigateTo === 'publish' ||
          p.navigateTo === 'api'
        ) {
          clientDirectives.navigateTo = p.navigateTo;
        }
        executedActions.push({
          action: 'update_project',
          status: 'success',
          summary: 'Paramètres du projet / durée / navigation mis à jour.',
          data: p,
        });
      } else if (act.type === 'generate_scripts' || act.type === 'batch_generate_videos') {
        const isBatchVideos = act.type === 'batch_generate_videos';
        const topic = String(p.topic || defaultTopic || 'Nouveau Produit').trim();
        const brandName = String(p.brandName || defaultBrand || '').trim();
        const heroPrice = String(p.heroPrice || defaultPrice || '').trim();
        const lang = (p.language as 'darija' | 'french' | 'bilingual' | 'english') || defaultLang;
        const count = Math.max(2, Math.min(20, Number(p.count) || (isBatchVideos ? 4 : 5)));

        const langDesc =
          lang === 'darija'
            ? 'Moroccan Darija in Arabic script'
            : lang === 'bilingual'
            ? 'Moroccan Darija + French'
            : lang === 'english'
            ? 'Crisp English'
            : 'Persuasive French';

        const scriptRes = await generateWithFreeRouter({
          preferredProvider: provider,
          expectJson: true,
          systemInstruction: `You are an elite Hollywood Video Director and Senior Copywriter. Return STRICT valid JSON only:
{
  "scripts": [
    {
      "id": "script-1",
      "angle": "Cinematic Angle & Director Note",
      "hookTitle": "Thumb-stopping emotional hook max 9 words",
      "hookSubtitle": "High-converting psychological sub-line",
      "showcaseHeading": "High-definition visual storytelling heading",
      "showcaseSubheading": "Cinematic sub-line",
      "benefitsHeading": "Key value propositions",
      "benefits": ["Ultra HD quality 4K", "Instant professional results", "Exclusive limited offer", "Guaranteed satisfaction"],
      "offerBadge": "VIP Offer / Prix Spécial",
      "ctaHeading": "High-impact CTA",
      "ctaSubheading": "Zero risk guarantee",
      "tagline": "Cinematic brand tagline",
      "voiceover": "Compelling 25-35s professional voiceover script with natural pacing and storytelling arc"
    }
  ]
}
Create exactly ${count} professional cinematic video scripts optimized for high-end conversion in ${langDesc}.`,
          prompt: `Topic: ${topic}\nBrand: ${brandName || 'HEYDERN'}\nPrice: ${heroPrice || 'Offre Spéciale'}`,
        });

        const parsed = extractJsonSafely<{ scripts?: Array<Record<string, unknown>> }>(scriptRes.text);
        const list = (parsed.scripts || []).slice(0, count);
        const saved = saveTextToWorkspaceFolder(
          '03_scripts',
          `${isBatchVideos ? 'batch_video_variations' : 'scripts'}_${Date.now()}.json`,
          JSON.stringify({ app: APP_BRAND_NAME, topic, brandName, count: list.length, scripts: list }, null, 2)
        );
        if (list[0]) {
          clientDirectives.applyScript = list[0];
          clientDirectives.updateBrief = {
            ...(clientDirectives.updateBrief || {}),
            productName: topic,
            ...(brandName ? { brandName } : {}),
            ...(heroPrice ? { heroPrice } : {}),
          };
          lastGeneratedVoiceoverText = String(list[0].voiceover || list[0].hookTitle || topic);
        }

        if (isBatchVideos && list.length > 0) {
          const stockVideoUrl = await searchPexelsVideo(topic);
          if (stockVideoUrl) {
            clientDirectives.applyVideoSrc = stockVideoUrl;
          }
          const rawFormats = Array.isArray(p.formats) ? p.formats : ['9:16'];
          const formats = rawFormats.filter((f): f is '9:16' | '4:5' | '1:1' | '16:9' =>
            ['9:16', '4:5', '1:1', '16:9'].includes(String(f))
          );
          const fmts: Array<'9:16' | '4:5' | '1:1' | '16:9'> = formats.length > 0 ? formats : ['9:16'];
          clientDirectives.queueBatchVideos = list.map((item, idx) => ({
            id: `batch-vid-${Date.now()}-${idx}`,
            angle: String(item.angle || `Variation ${idx + 1}`),
            hookTitle: String(item.hookTitle || topic),
            hookSubtitle: String(item.hookSubtitle || ''),
            showcaseHeading: String(item.showcaseHeading || ''),
            showcaseSubheading: String(item.showcaseSubheading || ''),
            benefitsHeading: String(item.benefitsHeading || ''),
            benefits:
              Array.isArray(item.benefits) && item.benefits.length >= 4
                ? ([
                    String(item.benefits[0]),
                    String(item.benefits[1]),
                    String(item.benefits[2]),
                    String(item.benefits[3]),
                  ] as [string, string, string, string])
                : ['Qualité premium', 'Résultat rapide', 'Offre limitée', 'Livraison express'],
            offerBadge: String(item.offerBadge || 'Offre spéciale'),
            ctaHeading: String(item.ctaHeading || 'Commandez maintenant'),
            ctaSubheading: String(item.ctaSubheading || ''),
            tagline: String(item.tagline || brandName),
            voiceover: String(item.voiceover || ''),
            format: fmts[idx % fmts.length],
          }));
          clientDirectives.navigateTo = 'studio';
        }

        executedActions.push({
          action: act.type,
          status: 'success',
          summary: isBatchVideos
            ? `Lot de ${list.length} vidéos publicitaires préparé pour « ${topic} » → file de rendu illimitée lancée dans 3. Éditeur & scripts archivés dans 03_scripts/ !`
            : `${list.length} scripts générés pour « ${topic} » → archivés dans 03_scripts/ et chargés dans l'Éditeur.`,
          data: { savedFile: saved.url, count: list.length, hook: list[0]?.hookTitle },
        });
      } else if (act.type === 'generate_voiceover') {
        const text = String(
          p.text ||
            lastGeneratedVoiceoverText ||
            defaultTopic ||
            'Découvrez notre offre exceptionnelle dès maintenant.'
        ).trim();
        const requestedCloneId =
          typeof p.clonedVoiceId === 'string' && p.clonedVoiceId.trim()
            ? p.clonedVoiceId.trim()
            : p.useClonedVoice === true || localVoices.length > 0
            ? localVoices[0]?.id
            : undefined;
        const engine =
          p.engine === 'elevenlabs' || selectedMediaEngine === 'elevenlabs'
            ? 'elevenlabs'
            : 'aistudio';
        const voiceName = typeof p.voiceName === 'string' ? p.voiceName : 'Kore';

        const audio = await synthesizeWithVoiceEngine({
          text,
          engine,
          clonedVoiceId: requestedCloneId,
          voiceName,
        });
        clientDirectives.applyAudioUrl = audio.savedFileUrl;

        executedActions.push({
          action: 'generate_voiceover',
          status: 'success',
          summary: `Voix-off générée (${audio.voiceLabel}) → archivée dans 05_audio/ et chargée dans l'Éditeur.`,
          data: { audioUrl: audio.savedFileUrl, model: audio.model, cloned: Boolean(requestedCloneId) },
        });
      } else if (act.type === 'list_cloned_voices') {
        const names = [
          ...localVoices.map((v) => `${v.name} (${v.engine})`),
          ...elevenLabsVoices.map((v) => `${v.name} (ElevenLabs)`),
        ];
        executedActions.push({
          action: 'list_cloned_voices',
          status: 'success',
          summary:
            names.length > 0
              ? `${names.length} voix clonée(s) prête(s) : ${names.slice(0, 8).join(', ')}.`
              : 'Aucune voix clonée encore enregistrée — ouvrez Clonage Vocal pour cloner votre voix en 10s.',
          data: { count: names.length, voices: names },
        });
      } else if (act.type === 'auto_plan_10_networks') {
        const topic = String(p.topic || defaultTopic || 'Campagne HEYDERN').trim();
        const objective: CampaignObjectiveId =
          p.objective === 'awareness' || p.objective === 'messages' || p.objective === 'traffic'
            ? p.objective
            : 'sales';
        const res = await autoPlanAndScheduleCampaign({
          topic,
          brandName: String(p.brandName || defaultBrand || ''),
          heroPrice: String(p.heroPrice || defaultPrice || ''),
          language: (p.language as 'darija' | 'french' | 'bilingual' | 'english') || defaultLang,
          objective,
          frequency: (p.frequency as PublishFrequency) || 'daily',
          publishFirstNow: p.publishFirstNow === true,
          provider,
        });
        saveTextToWorkspaceFolder(
          '10_campagnes',
          `auto_plan_${Date.now()}.json`,
          JSON.stringify(res, null, 2)
        );
        clientDirectives.refreshPublishSchedule = true;
        executedActions.push({
          action: 'auto_plan_10_networks',
          status: 'success',
          summary: `Planification 100 % autonome IA créée sur ${res.publication.platforms.join(', ')} (archivée dans 10_campagnes/).`,
          data: { id: res.publication.id, platforms: res.publication.platforms },
        });
      } else if (act.type === 'schedule_publish') {
        const mode = p.mode === 'auto' ? 'auto' : 'manual';
        const rawPlatforms = Array.isArray(p.platforms) ? p.platforms : ['facebook', 'instagram', 'tiktok'];
        const platforms = rawPlatforms.filter((id): id is PublishPlatformId =>
          ALL_10_PLATFORMS.includes(id as PublishPlatformId)
        );
        const scheduled = createScheduledPublication({
          mode,
          title: typeof p.title === 'string' ? p.title : undefined,
          topic: String(p.topic || defaultTopic || 'Campagne Produit'),
          brandName: String(p.brandName || defaultBrand || ''),
          heroPrice: String(p.heroPrice || defaultPrice || ''),
          language: (p.language as 'darija' | 'french' | 'bilingual' | 'english') || defaultLang,
          platforms: platforms.length > 0 ? platforms : ['facebook', 'instagram', 'tiktok'],
          scheduledAt:
            typeof p.scheduledAt === 'string' && !Number.isNaN(Date.parse(p.scheduledAt))
              ? p.scheduledAt
              : new Date(Date.now() + 3600 * 1000).toISOString(),
          frequency: (p.frequency as PublishFrequency) || (mode === 'auto' ? 'daily' : 'once'),
          caption: typeof p.caption === 'string' ? p.caption : '',
        });

        if (p.publishNow === true) {
          await executeScheduledPublication(scheduled.id, provider);
        }

        clientDirectives.refreshPublishSchedule = true;
        executedActions.push({
          action: 'schedule_publish',
          status: 'success',
          summary: `Publication ${mode === 'auto' ? 'automatique' : 'manuelle'} programmée sur ${scheduled.platforms.join(', ')} (${scheduled.frequency}).`,
          data: { id: scheduled.id, scheduledAt: scheduled.scheduledAt, platforms: scheduled.platforms },
        });
      } else if (act.type === 'publish_now_all') {
        const rawPlatforms = Array.isArray(p.platforms) ? p.platforms : ALL_10_PLATFORMS;
        const platforms = rawPlatforms.filter((id): id is PublishPlatformId =>
          ALL_10_PLATFORMS.includes(id as PublishPlatformId)
        );
        const targetPlatforms = platforms.length > 0 ? platforms : ALL_10_PLATFORMS;
        const topic = String(p.topic || defaultTopic || 'Campagne Produit');

        const created = createScheduledPublication({
          mode: 'manual',
          title: `Publication Directe · ${topic}`,
          topic,
          brandName: String(p.brandName || defaultBrand || ''),
          heroPrice: String(p.heroPrice || defaultPrice || ''),
          language: (p.language as 'darija' | 'french' | 'bilingual' | 'english') || defaultLang,
          platforms: targetPlatforms,
          scheduledAt: new Date().toISOString(),
          frequency: 'once',
        });
        const published = await executeScheduledPublication(created.id, provider);
        clientDirectives.refreshPublishSchedule = true;
        executedActions.push({
          action: 'publish_now_all',
          status: published.status === 'error' ? 'error' : 'success',
          summary:
            published.status === 'error'
              ? `Erreur lors de la publication : ${published.lastError}`
              : `Publication exécutée sur ${targetPlatforms.length} réseau(x) (${targetPlatforms.join(', ')}) → kit archivé dans 06_exports/.`,
          data: { id: published.id, exportFileUrl: published.exportFileUrl },
        });
      } else if (act.type === 'list_social_connections') {
        const connected = socialConnections.filter((s) => s.connected).map((s) => s.label);
        executedActions.push({
          action: 'list_social_connections',
          status: 'success',
          summary:
            connected.length > 0
              ? `${connected.length}/${socialConnections.length} réseaux connectés : ${connected.join(', ')}.`
              : `0/${socialConnections.length} réseaux connectés — rendez-vous dans 7. API & Dossiers → Réseaux Sociaux.`,
          data: { connectedCount: connected.length, total: socialConnections.length },
        });
      } else if (act.type === 'add_topic_queue') {
        const rawTopics = Array.isArray(p.topics)
          ? p.topics.map(String)
          : typeof p.topic === 'string'
          ? [p.topic]
          : [];
        const added = addTopicsToQueue(
          rawTopics.map((topic) => ({
            topic,
            brandName: defaultBrand,
            heroPrice: defaultPrice,
            language: (p.language as 'darija' | 'french' | 'bilingual' | 'english') || defaultLang,
          }))
        );
        clientDirectives.refreshWorkflows = true;
        executedActions.push({
          action: 'add_topic_queue',
          status: 'success',
          summary: `${added.length} sujet(s) ajouté(s) dans la Topic Queue autonome n8n.`,
          data: { topics: added.map((a) => a.topic) },
        });
      } else if (act.type === 'run_workflow') {
        const targetId =
          typeof p.workflowId === 'string' && existingWorkflows.some((w) => w.id === p.workflowId)
            ? p.workflowId
            : existingWorkflows[0]?.id;
        if (!targetId) throw new Error('Aucun workflow disponible.');
        const topic = String(p.topic || defaultTopic || 'Nouveau Produit').trim();
        void runWorkflowById(targetId, {
          triggeredBy: 'manual',
          overrideTopic: topic,
          overrideBrandName: defaultBrand,
          overrideHeroPrice: defaultPrice,
          overrideLanguage: (p.language as 'darija' | 'french' | 'bilingual' | 'english') || defaultLang,
          overrideProvider: provider,
        });
        clientDirectives.refreshWorkflows = true;
        executedActions.push({
          action: 'run_workflow',
          status: 'success',
          summary: `Workflow n8n lancé en direct pour « ${topic} » !`,
          data: { workflowId: targetId, topic },
        });
      } else if (act.type === 'create_workflow') {
        const allowedKinds: WorkflowNodeKind[] = [
          'trigger',
          'prompt_ai',
          'scripts',
          'voiceover',
          'shorts',
          'media_loader',
          'marketing',
          'delay',
          'http_request',
          'save_folder',
          'editor_prep',
          'publish',
        ];
        const requested = Array.isArray(p.nodes)
          ? p.nodes.filter((k): k is WorkflowNodeKind => allowedKinds.includes(k as WorkflowNodeKind))
          : (['trigger', 'scripts', 'voiceover', 'marketing', 'editor_prep', 'publish'] as WorkflowNodeKind[]);
        const finalKinds = requested.length > 0 ? requested : (['trigger', 'scripts', 'publish'] as WorkflowNodeKind[]);

        const nodes = finalKinds.map((kind, idx) => ({
          id: `chat_n_${idx}_${Date.now().toString(36)}`,
          kind,
          position: { x: 60 + idx * 280, y: 140 },
          config: {
            label: kind,
            provider,
            language: defaultLang,
            ...(kind === 'trigger' ? { topic: defaultTopic, triggerMode: 'manual' as const } : {}),
            ...(kind === 'editor_prep' ? { format: '9:16' as const } : {}),
          },
        }));
        const edges = nodes.slice(0, -1).map((n, idx) => ({
          id: `chat_e_${idx}`,
          source: n.id,
          target: nodes[idx + 1].id,
        }));

        const wf = upsertWorkflow({
          name: String(p.name || 'Workflow HEYDERN IA'),
          description: `Généré automatiquement via ${APP_BRAND_NAME}`,
          nodes,
          edges,
        });
        saveTextToWorkspaceFolder(
          '07_workflows',
          `workflow_${wf.id}.json`,
          JSON.stringify(wf, null, 2)
        );
        clientDirectives.refreshWorkflows = true;
        executedActions.push({
          action: 'create_workflow',
          status: 'success',
          summary: `Workflow « ${wf.name} » (${nodes.length} nœuds) créé et sauvegardé dans 07_workflows/.`,
          data: { workflowId: wf.id, nodeCount: nodes.length },
        });
      } else if (act.type === 'sync_workflows_to_folder') {
        const allWfs = listWorkflows();
        const saved = saveTextToWorkspaceFolder(
          '07_workflows',
          `all_workflows_${Date.now()}.json`,
          JSON.stringify({ app: APP_BRAND_NAME, count: allWfs.length, workflows: allWfs }, null, 2)
        );
        executedActions.push({
          action: 'sync_workflows_to_folder',
          status: 'success',
          summary: `${allWfs.length} workflow(s) exporté(s) dans 07_workflows/${saved.name}.`,
          data: { savedFile: saved.url, count: allWfs.length },
        });
      } else if (act.type === 'generate_marketing_pack') {
        const topic = String(p.topic || defaultTopic || 'Mon Produit');
        const packRes = await generateWithFreeRouter({
          preferredProvider: provider,
          expectJson: true,
          systemInstruction:
            'Return STRICT JSON with keys facebook, instagram, tiktok, youtube, whatsapp, snapchat, linkedin, x, pinterest, telegram (each containing headline, caption, hashtags).',
          prompt: `Create high-converting captions in ${defaultLang} for ${topic} (${defaultBrand} ${defaultPrice}).`,
        });
        const marketing = extractJsonSafely<Record<string, unknown>>(packRes.text);
        const saved = saveTextToWorkspaceFolder(
          '10_campagnes',
          `marketing_10_reseaux_${Date.now()}.json`,
          JSON.stringify({ app: APP_BRAND_NAME, topic, marketing }, null, 2)
        );
        saveTextToWorkspaceFolder(
          '06_exports',
          `marketing_pack_${Date.now()}.json`,
          JSON.stringify({ app: APP_BRAND_NAME, topic, marketing }, null, 2)
        );
        executedActions.push({
          action: 'generate_marketing_pack',
          status: 'success',
          summary: `Pack marketing 10 plateformes généré et archivé dans 10_campagnes/ & 06_exports/.`,
          data: { savedFile: saved.url },
        });
      } else if (act.type === 'list_folders' || act.type === 'organize_workspace_folders') {
        ensureWorkspaceFolders();
        const folders = listWorkspaceFolders();
        const summaryStr = folders.map((f) => `${f.key}:${f.fileCount}`).join(' · ');
        if (act.type === 'organize_workspace_folders') {
          saveTextToWorkspaceFolder(
            '10_campagnes',
            `inventaire_dossiers_${Date.now()}.json`,
            JSON.stringify({ app: APP_BRAND_NAME, auditedAt: new Date().toISOString(), folders }, null, 2)
          );
        }
        executedActions.push({
          action: act.type,
          status: 'success',
          summary: `12 dossiers ${APP_BRAND_NAME} prêts — ${summaryStr}`,
          data: { folderCount: folders.length, folders },
        });
      } else if (act.type === 'save_project_snapshot') {
        const snapName = String(p.name || options.activeProject?.name || 'projet_heydern')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .slice(0, 42);
        const saved = saveTextToWorkspaceFolder(
          '08_projets',
          `${snapName || 'projet'}_${Date.now()}.heydern.json`,
          JSON.stringify(
            {
              app: APP_BRAND_NAME,
              savedAt: new Date().toISOString(),
              project: options.activeProject || {},
            },
            null,
            2
          )
        );
        executedActions.push({
          action: 'save_project_snapshot',
          status: 'success',
          summary: `Projet sauvegardé dans 08_projets/${saved.name}.`,
          data: { savedFile: saved.url },
        });
      } else if (act.type === 'save_template') {
        const tplName = String(p.name || defaultTopic || 'template_pub')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .slice(0, 42);
        const saved = saveTextToWorkspaceFolder(
          '11_templates',
          `tpl_${tplName || 'pub'}_${Date.now()}.json`,
          JSON.stringify(
            {
              app: APP_BRAND_NAME,
              name: p.name || defaultTopic || 'Template Pub',
              notes: p.notes || '',
              brief: projectBrief,
              script: options.activeProject?.script || {},
              format: options.activeProject?.format || '9:16',
              language: defaultLang,
            },
            null,
            2
          )
        );
        executedActions.push({
          action: 'save_template',
          status: 'success',
          summary: `Template enregistré dans 11_templates/${saved.name}.`,
          data: { savedFile: saved.url },
        });
      } else if (act.type === 'list_llm_status') {
        const all = getProviderStatuses();
        const active = all.filter((item) => item.configured);
        executedActions.push({
          action: 'list_llm_status',
          status: 'success',
          summary: `${active.length}/${all.length} moteurs LLM actifs : ${active.map((a) => a.name).join(', ')}.`,
          data: { activeCount: active.length, total: all.length },
        });
      } else if (act.type === 'export_video') {
        clientDirectives.navigateTo = 'studio';
        clientDirectives.triggerVideoExport = true;
        executedActions.push({
          action: 'export_video',
          status: 'success',
          summary: 'Ouverture de 3. Éditeur et lancement immédiat de l’export vidéo HD.',
        });
      } else if (act.type === 'open_pro_editor') {
        clientDirectives.navigateTo = 'pro-editor';
        executedActions.push({
          action: 'open_pro_editor',
          status: 'success',
          summary: 'Ouverture de 4. Éditeur Pro (montage multi-pistes sans limite).',
        });
      }
    } catch (err) {
      executedActions.push({
        action: act.type,
        status: 'error',
        summary: err instanceof Error ? err.message : 'Échec de cette action.',
      });
    }
  }

  const guidanceSteps: GuidanceStep[] =
    Array.isArray(plan.guidanceSteps) && plan.guidanceSteps.length > 0
      ? plan.guidanceSteps.slice(0, 3)
      : [
          {
            label: 'Générer lot de 5 vidéos',
            description: 'Crée 5 variations vidéo pub différentes en 1 clic sans limite.',
            command: 'Génère un lot de 5 variations vidéo publicitaires pour mon produit.',
          },
          {
            label: 'Auto-Plan 10 Réseaux IA',
            description: 'Laisse l’IA choisir plateformes, Reels/Stories/Ads et horaires.',
            command: 'Planifie automatiquement ma campagne sur les 10 réseaux sociaux.',
          },
          {
            label: 'Ouvrir 4. Éditeur Pro',
            description: 'Passe au montage multi-pistes illimité HD/4K.',
            navigateTo: 'pro-editor',
          },
        ];

  const recommendedResources = analyzeNeedAndRecommend(options.message, 4);

  return {
    reply:
      plan.reply ||
      (executedActions.length > 0
        ? 'Mission exécutée ! Toutes vos actions ont été appliquées dans HIDERN V1.'
        : `Je suis ${activeAgent.name} (${APP_BRAND_NAME}). Donnez-moi un ordre vocal ou écrit : je génère vos vidéos sans limite, clone votre voix, organise vos 12 dossiers et publie sur les 10 réseaux.`),
    executedActions,
    guidanceSteps,
    clientDirectives,
    agentRole: role,
    meta: {
      providerName: planRes.providerName,
      model: planRes.model,
      latencyMs: planRes.latencyMs,
      agentName: activeAgent.name,
      agentCategory: activeAgent.category,
      selectedModelId,
      selectedMediaEngine: selectedMediaEngine || undefined,
      fallbackChain: planRes.fallbackChain,
      activatedSkills: combinedSkillBlocks.map((s) => s.name),
      recommendedResources,
    },
  };
}
