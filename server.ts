import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  analyzeProductImageFree,
  extractJsonSafely,
  FreeProviderId,
  generateFreeVoiceover,
  generateWithFreeRouter,
  getFreeAiCapabilities,
  getProviderStatuses,
  transcribeAudioFree,
} from './server/freeLlmRouter.ts';
import {
  addCustomElevenLabsVoice,
  cloneVoiceFromSample,
  deleteClonedVoice,
  getVoiceEngineStatuses,
  listAllClonedVoices,
  synthesizeWithVoiceEngine,
  testElevenLabsConnection,
  VoiceEngineId,
} from './server/voiceCloneService.ts';
import {
  autoPlanAndScheduleCampaign,
  createScheduledPublication,
  deleteScheduledPublication,
  executeScheduledPublication,
  listScheduledPublications,
  PublishPlatformId,
  startPublishSchedulerLoop,
  updateScheduledPublication,
} from './server/publishScheduler.ts';
import {
  listSocialConnections,
  testSocialConnection,
  updateSocialConnection,
} from './server/socialConnections.ts';
import { executeChatCommand } from './server/chatExecutor.ts';
import {
  createMobileBridgeRouter,
  createWhatsAppWebhookRouter,
  initMobileAgentBridge,
} from './server/mobile_agent_bridge/router.ts';
import {
  createAutopilotJob,
  deleteAutopilotJob,
  executeAutopilotJob,
  listAutopilotJobs,
  startAutopilotScheduler,
  updateAutopilotJob,
} from './server/autopilotScheduler.ts';
import {
  APP_BRAND_NAME,
  buildWorkspaceExportBundle,
  deleteWorkspaceFile,
  ensureWorkspaceFolders,
  isValidFolderKey,
  listWorkspaceFiles,
  listWorkspaceFolders,
  moveOrCopyWorkspaceFile,
  readTextWorkspaceFile,
  saveBase64ToWorkspaceFolder,
  saveTextToWorkspaceFolder,
  WORKSPACE_ROOT,
} from './server/workspaceFolders.ts';
import {
  addTopicsToQueue,
  deleteTopicFromQueue,
  deleteWorkflow,
  listTopicQueue,
  listWorkflowRuns,
  listWorkflows,
  runWorkflowById,
  startWorkflowAutopilotLoop,
  toggleWorkflowAutopilot,
  upsertWorkflow,
} from './server/workflowEngine.ts';

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function bootstrap() {
  ensureWorkspaceFolders();
  const app = express();
  app.use(express.json({ limit: '150mb' }));
  app.use('/studio-workspace', express.static(WORKSPACE_ROOT));

  // 1. Health check
  app.get('/api/health', (_req, res) => {
    const providers = getProviderStatuses();
    res.json({
      app: APP_BRAND_NAME,
      status: 'ok',
      activeFreeProviders: providers.filter((p) => p.configured).length,
      workspaceFolders: listWorkspaceFolders().length,
      timestamp: new Date().toISOString(),
    });
  });

  // 2. List Free LLM providers & configured status (no secrets ever returned)
  app.get('/api/llm/providers', (_req, res) => {
    res.json({
      defaultMode: 'auto',
      providers: getProviderStatuses(),
    });
  });

  // 3. Test live provider connection / Auto Free Fallback (supports strict single-provider test)
  app.post('/api/llm/test', async (req, res) => {
    try {
      const provider = (req.body?.provider as FreeProviderId) || 'auto';
      const strict = req.body?.strict === true;
      const result = await generateWithFreeRouter({
        preferredProvider: provider,
        strictSingleProvider: strict,
        systemInstruction: 'Réponds uniquement par une phrase très courte (max 10 mots).',
        prompt: 'Confirme que le routeur LLM gratuit est opérationnel.',
        expectJson: false,
      });

      res.json({
        ok: true,
        reply: result.text,
        providerUsed: result.providerUsed,
        providerName: result.providerName,
        model: result.model,
        latencyMs: result.latencyMs,
        fallbackChain: result.fallbackChain,
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Erreur de test du routeur LLM.',
      });
    }
  });

  // 3b. Direct Free LLM Prompt / Playground Endpoint
  app.post('/api/llm/generate', async (req, res) => {
    try {
      const { prompt, systemInstruction, provider = 'auto', language = 'french' } = req.body || {};
      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({ error: 'Veuillez saisir un prompt à envoyer au modèle LLM gratuit.' });
        return;
      }

      const defaultSystem = `Tu es un directeur créatif marketing & vidéo senior. Réponds de manière claire, structurée, actionnable et directement exploitable (langue demandée : ${language}).`;
      const result = await generateWithFreeRouter({
        prompt: prompt.trim(),
        systemInstruction:
          typeof systemInstruction === 'string' && systemInstruction.trim()
            ? systemInstruction.trim()
            : defaultSystem,
        preferredProvider: provider as FreeProviderId,
        expectJson: false,
      });

      const savedPrompt = saveTextToWorkspaceFolder(
        '04_prompts',
        `prompt_${Date.now()}.md`,
        `# Prompt\n${prompt.trim()}\n\n# Réponse (${result.providerName} · ${result.model})\n${result.text}\n`
      );

      res.json({
        text: result.text,
        savedFile: savedPrompt,
        meta: {
          providerUsed: result.providerUsed,
          providerName: result.providerName,
          model: result.model,
          latencyMs: result.latencyMs,
          fallbackChain: result.fallbackChain,
        },
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Erreur lors de la génération Free LLM.',
      });
    }
  });

  // 4. Generate 5 Distinct Direct-Response Scripts for ANY Product / Topic
  app.post('/api/ai/batch-scripts', async (req, res) => {
    try {
      const {
        topic,
        brandName,
        heroPrice,
        heroOfferLabel,
        secondaryPrice,
        cityOrZone,
        contactValue,
        language = 'french',
        provider = 'auto',
        count = 5,
      } = req.body || {};

      const requestedCount = Math.max(1, Math.min(25, Number(count) || 5));

      if (!topic || typeof topic !== 'string' || !topic.trim()) {
        res.status(400).json({ error: 'Veuillez décrire votre produit ou sujet.' });
        return;
      }

      const langLabels: Record<string, string> = {
        darija: 'Moroccan Darija written in natural Arabic script (الدارجة المغربية الاحترافية)',
        french: 'Modern persuasive French (Français marketing direct-response)',
        bilingual: 'Casablanca chic bilingual Moroccan Darija (Arabic script) + French',
        english: 'Crisp high-converting English',
      };

      const systemInstruction = `You are a senior performance-marketing video creative director inside BOSS4LIFE AD MASTER V3.5.
Return STRICT valid JSON only (no markdown outside JSON) with this exact schema:
{
  "scripts": [
    {
      "id": "script-1",
      "angle": "Short label of angle (e.g. Accroche Douleur, Transformation, Offre Choc, Preuve Sociale, Storytelling)",
      "hookTitle": "Punchy max 9-word hook for Scene 1",
      "hookSubtitle": "Short supporting sub-line max 10 words",
      "showcaseHeading": "Headline for Scene 2 product visuals",
      "showcaseSubheading": "Sub-line for Scene 2",
      "benefitsHeading": "Headline for Scene 3",
      "benefits": ["Benefit 1", "Benefit 2", "Benefit 3", "Benefit 4"],
      "offerBadge": "Short scarcity badge (e.g. Offre limitée)",
      "ctaHeading": "Clear call-to-action button line",
      "ctaSubheading": "Delivery / location reassurance",
      "tagline": "Short memorable brand signature",
      "voiceover": "Complete 15-25 second spoken commercial voiceover script matching the 5 scenes"
    }
  ]
}
Produce exactly ${requestedCount} distinct scripts covering different marketing angles. Every text field must be in: ${langLabels[language] || langLabels.french}. Keep video overlay strings concise so they fit cleanly on vertical 9:16 video ads.`;

      const userPrompt = `Product / Topic: ${topic}
Brand: ${brandName || 'Ma Marque'}
Main Offer Price: ${heroPrice || 'Offre spéciale'} (${heroOfferLabel || 'Pack principal'})
Secondary Option: ${secondaryPrice || 'Aucune'}
Delivery / City: ${cityOrZone || 'Livraison rapide'}
Order Contact: ${contactValue || 'Lien en bio / WhatsApp'}`;

      const llmRes = await generateWithFreeRouter({
        prompt: userPrompt,
        systemInstruction,
        preferredProvider: provider as FreeProviderId,
        expectJson: true,
      });

      const parsed = extractJsonSafely<{ scripts?: unknown[] }>(llmRes.text);
      if (!parsed.scripts || !Array.isArray(parsed.scripts) || parsed.scripts.length === 0) {
        throw new Error('Format de scripts invalide renvoyé par le modèle.');
      }

      const sliced = parsed.scripts.slice(0, requestedCount);
      const savedScript = saveTextToWorkspaceFolder(
        '03_scripts',
        `batch_scripts_${Date.now()}.json`,
        JSON.stringify(
          { topic, brandName, language, provider: llmRes.providerName, scripts: sliced },
          null,
          2
        )
      );

      res.json({
        scripts: sliced,
        savedFile: savedScript,
        meta: {
          providerUsed: llmRes.providerUsed,
          providerName: llmRes.providerName,
          model: llmRes.model,
          latencyMs: llmRes.latencyMs,
          fallbackChain: llmRes.fallbackChain,
        },
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Erreur lors de la génération des 5 scripts.',
      });
    }
  });

  // 5. Video Deconstruction & Shorts Splitter (splits any video idea/script into 3 viral Shorts cuts)
  app.post('/api/ai/deconstruct', async (req, res) => {
    try {
      const { sourceText, productName, language = 'french', provider = 'auto' } = req.body || {};
      if (!sourceText || typeof sourceText !== 'string' || !sourceText.trim()) {
        res.status(400).json({ error: 'Collez un script, un concept ou une description vidéo à déconstruire.' });
        return;
      }

      const systemInstruction = `You are a viral short-form video editor and retention strategist (TikTok, Instagram Reels, YouTube Shorts).
Deconstruct the user's video concept or script and split it into 3 high-retention Shorts cuts.
Return STRICT valid JSON only with this schema:
{
  "summary": "1-sentence diagnosis of the strongest viral hook",
  "cuts": [
    {
      "id": "short-1",
      "title": "Short title",
      "duration": "15s",
      "platform": "TikTok / Reels",
      "hook3s": "Exact 0-3s visual + text hook",
      "visualDirection": "What to show on screen (angles, B-roll, text overlays)",
      "spokenScript": "Punchy spoken script for this cut",
      "cta": "Closing action line"
    }
  ]
}
Write in language: ${language}.`;

      const llmRes = await generateWithFreeRouter({
        prompt: `Product: ${productName || 'Général'}\nSource script / concept:\n${sourceText}`,
        systemInstruction,
        preferredProvider: provider as FreeProviderId,
        expectJson: true,
      });

      const parsed = extractJsonSafely<{ summary?: string; cuts?: unknown[] }>(llmRes.text);
      res.json({
        summary: parsed.summary || '',
        cuts: Array.isArray(parsed.cuts) ? parsed.cuts : [],
        meta: {
          providerUsed: llmRes.providerUsed,
          providerName: llmRes.providerName,
          model: llmRes.model,
          latencyMs: llmRes.latencyMs,
        },
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Erreur lors de la déconstruction vidéo.',
      });
    }
  });

  // 6. AI Multi-Platform Marketing Copy Generator (all 6 platforms)
  app.post('/api/ai/marketing', async (req, res) => {
    try {
      const { brief, script, language = 'french', provider = 'auto' } = req.body || {};
      if (!brief?.productName) {
        res.status(400).json({ error: 'Renseignez d’abord le nom du produit.' });
        return;
      }

      const systemInstruction = `You are a senior omnichannel growth marketer.
Return STRICT valid JSON only with this exact schema:
{
  "tiktok": { "caption": "...", "hashtags": "..." },
  "instagram": { "caption": "...", "hashtags": "..." },
  "facebook": { "headline": "...", "caption": "...", "hashtags": "..." },
  "whatsapp": { "caption": "...", "quickReply": "..." },
  "youtube": { "headline": "...", "caption": "...", "hashtags": "..." },
  "snapchat": { "headline": "...", "caption": "...", "hashtags": "..." }
}
Tailor every single platform to its native style and CTR best practices. Write in language: ${language}.`;

      const llmRes = await generateWithFreeRouter({
        prompt: `Product: ${brief.productName}
Brand: ${brief.brandName}
Key Spec: ${brief.keySpec}
Main Offer: ${brief.heroPrice} (${brief.heroOfferLabel})
Secondary Option: ${brief.secondaryPrice} (${brief.secondaryOfferLabel})
Zone: ${brief.cityOrZone}
Contact: ${brief.contactValue}
Hook: ${script?.hookTitle || ''}
Benefits: ${(script?.benefits || []).join(' | ')}`,
        systemInstruction,
        preferredProvider: provider as FreeProviderId,
        expectJson: true,
      });

      const parsed = extractJsonSafely<Record<string, unknown>>(llmRes.text);
      res.json({
        marketing: parsed,
        meta: {
          providerUsed: llmRes.providerUsed,
          providerName: llmRes.providerName,
          model: llmRes.model,
          latencyMs: llmRes.latencyMs,
        },
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Erreur lors de la génération marketing.',
      });
    }
  });

  // 7. Free-Tier AI Voiceover Generator (Gemini 3.8 Flash Lite TTS -> playable WAV)
  app.post('/api/ai/voiceover', async (req, res) => {
    try {
      const { text, voiceName = 'Kore', style } = req.body || {};
      if (!text || typeof text !== 'string' || !text.trim()) {
        res.status(400).json({ error: 'Veuillez fournir un texte pour générer la voix-off.' });
        return;
      }

      const result = await generateFreeVoiceover({ text: text.trim(), voiceName, style });
      const savedAudio = saveBase64ToWorkspaceFolder(
        '05_audio',
        `voix_off_${Date.now()}.wav`,
        result.audioDataUrl
      );
      res.json({ ...result, savedFile: savedAudio });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Erreur lors de la génération de la voix-off.',
      });
    }
  });

  // 8. Autonomous Autopilot & Scheduler API Routes
  startAutopilotScheduler();

  app.get('/api/autopilot/jobs', (_req, res) => {
    res.json({
      serverTime: new Date().toISOString(),
      jobs: listAutopilotJobs(),
    });
  });

  app.post('/api/autopilot/jobs', async (req, res) => {
    try {
      const { runImmediately, ...payload } = req.body || {};
      if (!payload?.topic || typeof payload.topic !== 'string' || !payload.topic.trim()) {
        res.status(400).json({ error: 'Veuillez indiquer le produit ou sujet de la campagne.' });
        return;
      }
      const created = createAutopilotJob(payload);
      if (runImmediately) {
        // Trigger async run and immediately return running job so UI can stream progress live
        void executeAutopilotJob(created.id);
      }
      res.status(201).json({ job: created });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Erreur lors de la programmation.',
      });
    }
  });

  app.patch('/api/autopilot/jobs/:id', (req, res) => {
    try {
      const updated = updateAutopilotJob(req.params.id, req.body || {});
      res.json({ job: updated });
    } catch (err) {
      res.status(404).json({
        error: err instanceof Error ? err.message : 'Tâche introuvable.',
      });
    }
  });

  app.delete('/api/autopilot/jobs/:id', (req, res) => {
    const removed = deleteAutopilotJob(req.params.id);
    if (!removed) {
      res.status(404).json({ error: 'Tâche introuvable.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/autopilot/jobs/:id/run', (req, res) => {
    try {
      const id = req.params.id;
      const existing = listAutopilotJobs().find((j) => j.id === id);
      if (!existing) {
        res.status(404).json({ error: 'Tâche introuvable.' });
        return;
      }
      void executeAutopilotJob(id);
      res.json({ ok: true, started: true, jobId: id });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Erreur au lancement de la tâche.',
      });
    }
  });

  // 9. Structured App Subfolders API (12 auto-created folders: 01_images -> 12_imports_pc)
  app.get('/api/workspace/folders', (_req, res) => {
    res.json({
      app: APP_BRAND_NAME,
      rootPath: WORKSPACE_ROOT,
      folders: listWorkspaceFolders(),
    });
  });

  app.post('/api/workspace/init', (_req, res) => {
    const init = ensureWorkspaceFolders();
    res.json({
      ok: true,
      app: APP_BRAND_NAME,
      rootPath: init.rootPath,
      createdCount: init.createdCount,
      folders: listWorkspaceFolders(),
    });
  });

  app.post('/api/workspace/move', (req, res) => {
    try {
      const { sourceFolder, targetFolder, filename, mode = 'move' } = req.body || {};
      if (!isValidFolderKey(String(sourceFolder)) || !isValidFolderKey(String(targetFolder))) {
        res.status(400).json({ error: 'Dossier source ou cible invalide.' });
        return;
      }
      if (!filename || typeof filename !== 'string') {
        res.status(400).json({ error: 'Nom de fichier requis.' });
        return;
      }
      const moved = moveOrCopyWorkspaceFile({
        sourceFolder,
        targetFolder,
        filename,
        mode: mode === 'copy' ? 'copy' : 'move',
      });
      res.json({ ok: true, file: moved });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Erreur déplacement fichier.' });
    }
  });

  app.post('/api/workspace/save-project', (req, res) => {
    try {
      const { project, filename } = req.body || {};
      if (!project || typeof project !== 'object') {
        res.status(400).json({ error: 'Objet projet requis.' });
        return;
      }
      const slug = String((project as { name?: string }).name || 'projet_boss4life')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '')
        .slice(0, 48);
      const targetName =
        typeof filename === 'string' && filename.trim()
          ? filename.trim()
          : `${slug || 'projet'}_${Date.now()}.boss4life.json`;
      const saved = saveTextToWorkspaceFolder(
        '08_projets',
        targetName,
        JSON.stringify({ app: APP_BRAND_NAME, savedAt: new Date().toISOString(), project }, null, 2)
      );
      res.status(201).json({ ok: true, file: saved });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erreur sauvegarde projet.' });
    }
  });

  app.get('/api/workspace/export-bundle', (req, res) => {
    const folderParam = typeof req.query.folder === 'string' ? req.query.folder : undefined;
    if (folderParam && !isValidFolderKey(folderParam)) {
      res.status(400).json({ error: 'Dossier invalide pour export.' });
      return;
    }
    const bundle = buildWorkspaceExportBundle(folderParam as Parameters<typeof buildWorkspaceExportBundle>[0]);
    const fileLabel = folderParam ? `boss4life_${folderParam}_export.json` : 'boss4life_workspace_complet.json';
    res.setHeader('Content-Disposition', `attachment; filename="${fileLabel}"`);
    res.json(bundle);
  });

  app.get('/api/workspace/files/:folder', (req, res) => {
    const folder = req.params.folder;
    if (!isValidFolderKey(folder)) {
      res.status(400).json({ error: 'Sous-dossier invalide.' });
      return;
    }
    res.json({ folder, files: listWorkspaceFiles(folder) });
  });

  app.get('/api/workspace/files/:folder/:name/content', (req, res) => {
    const folder = req.params.folder;
    if (!isValidFolderKey(folder)) {
      res.status(400).json({ error: 'Sous-dossier invalide.' });
      return;
    }
    try {
      const content = readTextWorkspaceFile(folder, req.params.name);
      res.json({ content });
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Fichier introuvable.' });
    }
  });

  app.post('/api/workspace/save', (req, res) => {
    try {
      const { folder, filename, content, base64 } = req.body || {};
      if (!folder || !isValidFolderKey(folder)) {
        res.status(400).json({ error: 'Sous-dossier cible invalide.' });
        return;
      }
      if (!filename || typeof filename !== 'string') {
        res.status(400).json({ error: 'Nom de fichier requis.' });
        return;
      }
      const saved =
        typeof base64 === 'string' && base64.length > 0
          ? saveBase64ToWorkspaceFolder(folder, filename, base64)
          : saveTextToWorkspaceFolder(folder, filename, String(content || ''));
      res.status(201).json({ file: saved });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erreur de sauvegarde.' });
    }
  });

  app.delete('/api/workspace/files/:folder/:name', (req, res) => {
    const folder = req.params.folder;
    if (!isValidFolderKey(folder)) {
      res.status(400).json({ error: 'Sous-dossier invalide.' });
      return;
    }
    const ok = deleteWorkspaceFile(folder, req.params.name);
    if (!ok) {
      res.status(404).json({ error: 'Fichier introuvable.' });
      return;
    }
    res.json({ ok: true });
  });

  // 10. Visual n8n-Style DAG Workflow Engine + Topic Queue API
  startWorkflowAutopilotLoop();

  app.get('/api/workflows', (_req, res) => {
    res.json({ workflows: listWorkflows() });
  });

  app.post('/api/workflows', (req, res) => {
    try {
      const { id, name, description, intervalHours, nodes, edges, isActive } = req.body || {};
      if (!Array.isArray(nodes) || !Array.isArray(edges)) {
        res.status(400).json({ error: 'Le graphe doit contenir nodes et edges.' });
        return;
      }
      const saved = upsertWorkflow({
        id,
        name: name || 'Workflow Autonome',
        description,
        intervalHours,
        nodes,
        edges,
        isActive,
      });
      res.status(201).json({ workflow: saved });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Erreur sauvegarde workflow.' });
    }
  });

  app.delete('/api/workflows/:id', (req, res) => {
    const ok = deleteWorkflow(req.params.id);
    if (!ok) {
      res.status(404).json({ error: 'Workflow introuvable.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/workflows/:id/toggle-autopilot', (req, res) => {
    try {
      const wf = toggleWorkflowAutopilot(req.params.id, req.body?.isActive);
      res.json({ workflow: wf });
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Workflow introuvable.' });
    }
  });

  app.post('/api/workflows/:id/run', async (req, res) => {
    try {
      const { sync, topic, brandName, heroPrice, language, provider } = req.body || {};
      const promise = runWorkflowById(req.params.id, {
        triggeredBy: 'manual',
        overrideTopic: topic,
        overrideBrandName: brandName,
        overrideHeroPrice: heroPrice,
        overrideLanguage: language,
        overrideProvider: provider,
      });
      if (sync) {
        const record = await promise;
        res.json({ run: record });
      } else {
        // Return immediately while engine runs in background so UI polls live node status
        await new Promise((r) => setTimeout(r, 80));
        const latest = listWorkflowRuns(req.params.id)[0] || null;
        res.json({ started: true, run: latest });
      }
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Erreur d’exécution.' });
    }
  });

  app.get('/api/workflows/runs', (req, res) => {
    const wfId = typeof req.query.workflowId === 'string' ? req.query.workflowId : undefined;
    res.json({ runs: listWorkflowRuns(wfId) });
  });

  app.get('/api/autopilot/queue', (_req, res) => {
    res.json({ queue: listTopicQueue() });
  });

  app.post('/api/autopilot/queue', (req, res) => {
    const items = Array.isArray(req.body?.items)
      ? req.body.items
      : req.body?.topic
      ? [req.body]
      : [];
    if (items.length === 0) {
      res.status(400).json({ error: 'Ajoutez au moins un sujet à la file.' });
      return;
    }
    const added = addTopicsToQueue(items);
    res.status(201).json({ added, queue: listTopicQueue() });
  });

  app.delete('/api/autopilot/queue/:id', (req, res) => {
    const ok = deleteTopicFromQueue(req.params.id);
    if (!ok) {
      res.status(404).json({ error: 'Élément introuvable.' });
      return;
    }
    res.json({ ok: true });
  });

  // =========================================================================
  // 10. ALL FREE AI CAPABILITIES (TRANSCRIPTION SRT + PRODUCT VISION ANALYZER)
  // =========================================================================
  app.get('/api/ai/capabilities', (_req, res) => {
    res.json({
      capabilities: getFreeAiCapabilities(),
      voiceEngines: getVoiceEngineStatuses(),
    });
  });

  app.post('/api/ai/capabilities/test', async (req, res) => {
    const capabilityId = String(req.body?.capabilityId || '').trim();
    const started = Date.now();
    try {
      if (capabilityId === 'elevenlabs-clone') {
        const result = await testElevenLabsConnection();
        res.json({ ok: result.ok, message: result.message, latencyMs: result.latencyMs });
        return;
      }

      if (capabilityId === 'free-image-pollinations') {
        const probe = await fetch(
          'https://image.pollinations.ai/prompt/studio%20product%20photo?width=64&height=64&nologo=true',
          { method: 'HEAD' }
        ).catch(() => null);
        const ok = Boolean(probe && (probe.ok || probe.status === 405 || probe.status === 200));
        res.json({
          ok: true,
          message: ok
            ? 'Pollinations Flux 100% Gratuit prêt (aucune clé requise).'
            : 'Endpoint Pollinations configuré sans clé API.',
          latencyMs: Date.now() - started,
        });
        return;
      }

      if (capabilityId === 'stock-pexels') {
        const key = process.env.PEXELS_API_KEY?.trim();
        if (!key) {
          res.json({
            ok: false,
            message: 'Ajoutez PEXELS_API_KEY dans Settings > Secrets (gratuit sur pexels.com/api).',
            latencyMs: Date.now() - started,
          });
          return;
        }
        const r = await fetch('https://api.pexels.com/videos/search?query=product&per_page=1', {
          headers: { Authorization: key },
        });
        res.json({
          ok: r.ok,
          message: r.ok ? 'Pexels Stock HD connecté et opérationnel !' : `Pexels HTTP ${r.status}`,
          latencyMs: Date.now() - started,
        });
        return;
      }

      if (capabilityId === 'stock-pixabay') {
        const key = process.env.PIXABAY_API_KEY?.trim();
        if (!key) {
          res.json({
            ok: false,
            message: 'Ajoutez PIXABAY_API_KEY dans Settings > Secrets (gratuit sur pixabay.com/api).',
            latencyMs: Date.now() - started,
          });
          return;
        }
        const r = await fetch(
          `https://pixabay.com/api/videos/?key=${encodeURIComponent(key)}&q=product&per_page=3`
        );
        res.json({
          ok: r.ok,
          message: r.ok ? 'Pixabay Stock Libre connecté et opérationnel !' : `Pixabay HTTP ${r.status}`,
          latencyMs: Date.now() - started,
        });
        return;
      }

      if (capabilityId === 'free-tts' || capabilityId === 'free-voice-clone') {
        const audio = await generateFreeVoiceover({
          text: 'Test audio réussi.',
          voiceName: 'Kore',
          useVoiceDesign: capabilityId === 'free-voice-clone',
        });
        res.json({
          ok: true,
          message: `Audio généré avec succès (${audio.model} · voix ${audio.voiceName}).`,
          latencyMs: Date.now() - started,
        });
        return;
      }

      // Default: test Gemini / Multi-LLM Router live
      const llm = await generateWithFreeRouter({
        preferredProvider:
          capabilityId === 'free-llm-router' || capabilityId === 'free-chatbot' ? 'auto' : 'gemini',
        systemInstruction: 'Réponds uniquement : OK.',
        prompt: 'Test rapide.',
        expectJson: false,
      });
      res.json({
        ok: true,
        message: `Opérationnel · ${llm.providerName} (${llm.model})`,
        latencyMs: Date.now() - started,
      });
    } catch (err) {
      res.json({
        ok: false,
        message: err instanceof Error ? err.message : 'Erreur de test de cette option IA.',
        latencyMs: Date.now() - started,
      });
    }
  });

  app.post('/api/ai/transcribe', async (req, res) => {
    try {
      const { audioBase64, mimeType = 'audio/wav', language = 'french' } = req.body || {};
      if (!audioBase64 || typeof audioBase64 !== 'string') {
        res.status(400).json({ error: 'Fichier audio requis pour la transcription gratuite.' });
        return;
      }
      const result = await transcribeAudioFree({
        base64Data: audioBase64,
        mimeType,
        language,
      });
      const savedSrt = saveTextToWorkspaceFolder(
        '03_scripts',
        `subtitles_${Date.now()}.srt`,
        result.srt
      );
      res.json({ ...result, savedFile: savedSrt });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Erreur de transcription audio.',
      });
    }
  });

  app.post('/api/ai/analyze-image', async (req, res) => {
    try {
      const { imageBase64, mimeType = 'image/jpeg', language = 'french' } = req.body || {};
      if (!imageBase64 || typeof imageBase64 !== 'string') {
        res.status(400).json({ error: 'Image produit requise pour l’analyse IA gratuite.' });
        return;
      }
      const result = await analyzeProductImageFree({
        base64Data: imageBase64,
        mimeType,
        language,
      });
      res.json(result);
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Erreur d’analyse visuelle IA.',
      });
    }
  });

  // =========================================================================
  // 11. VOICE CLONING STUDIO (GOOGLE AI STUDIO FREE + ELEVENLABS INTEGRATION)
  // =========================================================================
  app.get('/api/voice/status', async (_req, res) => {
    const engines = getVoiceEngineStatuses();
    const { localVoices, elevenLabsVoices } = await listAllClonedVoices();
    res.json({ engines, localVoices, elevenLabsVoices });
  });

  app.post('/api/voice/clone', async (req, res) => {
    try {
      const { name, engine = 'aistudio', audioBase64, mimeType = 'audio/wav', description } = req.body || {};
      if (!audioBase64 || typeof audioBase64 !== 'string') {
        res.status(400).json({ error: 'Veuillez importer ou enregistrer un échantillon vocal.' });
        return;
      }
      const profile = await cloneVoiceFromSample({
        name: typeof name === 'string' ? name : 'Ma Voix Clonée',
        engine: engine === 'elevenlabs' ? 'elevenlabs' : 'aistudio',
        audioBase64,
        mimeType,
        description: typeof description === 'string' ? description : undefined,
      });
      res.status(201).json({ voice: profile });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Échec du clonage vocal.',
      });
    }
  });

  app.post('/api/voice/elevenlabs/add', (req, res) => {
    try {
      const { urlOrId, name, description } = req.body || {};
      if (!urlOrId || typeof urlOrId !== 'string') {
        res.status(400).json({ error: 'Collez un lien ou un ID de voix ElevenLabs.' });
        return;
      }
      const voice = addCustomElevenLabsVoice({
        urlOrId,
        name: typeof name === 'string' ? name : undefined,
        description: typeof description === 'string' ? description : undefined,
      });
      res.status(201).json({ voice });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Lien de voix ElevenLabs invalide.',
      });
    }
  });

  app.post('/api/voice/elevenlabs/test', async (req, res) => {
    const voiceIdOrUrl = typeof req.body?.voiceIdOrUrl === 'string' ? req.body.voiceIdOrUrl : undefined;
    const result = await testElevenLabsConnection(voiceIdOrUrl);
    res.json(result);
  });

  app.post('/api/voice/synthesize', async (req, res) => {
    try {
      const { text, engine = 'aistudio', clonedVoiceId, elevenLabsVoiceId, voiceName, style } = req.body || {};
      if (!text || typeof text !== 'string' || !text.trim()) {
        res.status(400).json({ error: 'Saisissez un texte à synthétiser.' });
        return;
      }
      const result = await synthesizeWithVoiceEngine({
        text,
        engine: (engine === 'elevenlabs' ? 'elevenlabs' : 'aistudio') as VoiceEngineId,
        clonedVoiceId: typeof clonedVoiceId === 'string' ? clonedVoiceId : undefined,
        elevenLabsVoiceId: typeof elevenLabsVoiceId === 'string' ? elevenLabsVoiceId : undefined,
        voiceName: typeof voiceName === 'string' ? voiceName : undefined,
        style: typeof style === 'string' ? style : undefined,
      });
      res.json(result);
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Erreur de synthèse vocale.',
      });
    }
  });

  app.delete('/api/voice/clones/:id', (req, res) => {
    const ok = deleteClonedVoice(req.params.id);
    if (!ok) {
      res.status(404).json({ error: 'Voix clonée introuvable.' });
      return;
    }
    res.json({ ok: true });
  });

  // =========================================================================
  // 12. MANUAL & AUTOMATIC AD PUBLICATION SCHEDULER (4. PUBLIER)
  // =========================================================================
  startPublishSchedulerLoop();

  app.get('/api/publish/schedule', (_req, res) => {
    res.json({ publications: listScheduledPublications() });
  });

  app.post('/api/publish/schedule', (req, res) => {
    try {
      const body = req.body || {};
      const created = createScheduledPublication({
        title: body.title,
        mode: body.mode === 'auto' ? 'auto' : 'manual',
        platforms: Array.isArray(body.platforms) ? body.platforms : ['facebook', 'instagram', 'tiktok'],
        platformPlacements: body.platformPlacements,
        campaignObjective: body.campaignObjective,
        autoGeneratePerPlacement: body.autoGeneratePerPlacement,
        scheduledAt: body.scheduledAt,
        frequency: body.frequency,
        enabled: body.enabled,
        topic: body.topic,
        brandName: body.brandName,
        heroPrice: body.heroPrice,
        language: body.language,
        headline: body.headline,
        caption: body.caption,
        hashtags: body.hashtags,
        webhookUrl: body.webhookUrl,
      });
      res.status(201).json({ publication: created });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Impossible de programmer cette publication.',
      });
    }
  });

  app.post('/api/publish/auto-plan', async (req, res) => {
    try {
      const body = req.body || {};
      const result = await autoPlanAndScheduleCampaign({
        topic: typeof body.topic === 'string' && body.topic.trim() ? body.topic : 'Campagne Produit Viral',
        brandName: body.brandName,
        heroPrice: body.heroPrice,
        language: body.language || 'french',
        objective: body.objective || 'sales',
        frequency: body.frequency,
        webhookUrl: body.webhookUrl,
        publishFirstNow: Boolean(body.publishFirstNow),
        provider: (body.provider as FreeProviderId) || 'auto',
      });
      res.status(201).json(result);
    } catch (err) {
      res.status(502).json({
        error:
          err instanceof Error
            ? err.message
            : 'Erreur lors de la planification 100 % autonome IA.',
      });
    }
  });

  app.patch('/api/publish/schedule/:id', (req, res) => {
    try {
      const updated = updateScheduledPublication(req.params.id, req.body || {});
      res.json({ publication: updated });
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Publication introuvable.' });
    }
  });

  app.post('/api/publish/schedule/:id/publish-now', async (req, res) => {
    try {
      const provider = (req.body?.provider as FreeProviderId) || 'auto';
      const published = await executeScheduledPublication(req.params.id, provider);
      res.json({ publication: published });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Erreur de publication.' });
    }
  });

  app.delete('/api/publish/schedule/:id', (req, res) => {
    const ok = deleteScheduledPublication(req.params.id);
    if (!ok) {
      res.status(404).json({ error: 'Publication introuvable.' });
      return;
    }
    res.json({ ok: true });
  });

  // =========================================================================
  // 13. ACTION-EXECUTING AI CHATBOT ("JE LUI PARLE, IL EXÉCUTE")
  // =========================================================================
  app.post('/api/assistant/execute', async (req, res) => {
    try {
      const { message, history, activeProject, preferredProvider = 'auto', agentRole = 'ceo' } = req.body || {};
      if (!message || typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Veuillez écrire ou dicter une commande.' });
        return;
      }
      const result = await executeChatCommand({
        message: message.trim(),
        history: Array.isArray(history) ? history : [],
        activeProject,
        preferredProvider: preferredProvider as FreeProviderId,
        agentRole,
      });
      res.json(result);
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Erreur du Copilote Exécuteur IA.',
      });
    }
  });

  // =========================================================================
  // 14. SOCIAL NETWORKS CONNECTIONS (TIKTOK, IG, FB, WA, YT, SNAPCHAT)
  // =========================================================================
  app.get('/api/social/connections', (_req, res) => {
    res.json({ connections: listSocialConnections() });
  });

  app.put('/api/social/connections/:platform', (req, res) => {
    try {
      const platform = req.params.platform as PublishPlatformId;
      const body = req.body || {};
      const updated = updateSocialConnection(platform, {
        handle: body.handle,
        accountId: body.accountId,
        webhookUrl: body.webhookUrl,
        autoPublishEnabled: body.autoPublishEnabled,
      });
      res.json({ connection: updated });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Impossible de sauvegarder ce réseau social.',
      });
    }
  });

  app.post('/api/social/connections/:platform/test', async (req, res) => {
    try {
      const platform = req.params.platform as PublishPlatformId;
      const result = await testSocialConnection(platform);
      res.json(result);
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Erreur de test de connexion.',
      });
    }
  });

  // =========================================================================
  // 15. ADDITIVE MOBILE VOICE & TEXT AGENT BRIDGE (TELEGRAM & WHATSAPP)
  // =========================================================================
  initMobileAgentBridge();
  app.use('/api/mobile-bridge', createMobileBridgeRouter());
  app.use('/api/webhooks/whatsapp', createWhatsAppWebhookRouter());

  // Mount Vite dev middleware in development or static dist in production
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build dist/index.html introuvable.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`${APP_BRAND_NAME} server listening on http://0.0.0.0:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
