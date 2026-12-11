import fs from 'fs';
import path from 'path';

export interface ComfyUiSceneInput {
  scene_id: string;
  duration_sec: number;
  narration_text: string;
  visual_search_query: string;
  comfyui_prompt: string;
  motion_effect: 'zoom_in' | 'pan_left' | 'ken_burns' | 'slide_up';
  caption_words: string[];
}

const DEFAULT_COMFYUI_URL = 'http://127.0.0.1:8188';

const FALLBACK_CINEMATIC_VIDEOS = [
  'https://assets.mixkit.co/videos/preview/mixkit-digital-animation-of-screens-and-lights-31932-large.mp4',
  'https://assets.mixkit.co/videos/preview/mixkit-hands-holding-a-smartphone-with-a-green-screen-41584-large.mp4',
  'https://assets.mixkit.co/videos/preview/mixkit-woman-shopping-online-with-a-credit-card-42353-large.mp4',
  'https://assets.mixkit.co/videos/preview/mixkit-set-of-plateaus-seen-from-the-sky-in-a-sunset-26070-large.mp4',
  'https://assets.mixkit.co/videos/preview/mixkit-rotating-world-map-animation-43805-large.mp4',
];

export async function checkComfyUiStatus(serverUrl = DEFAULT_COMFYUI_URL): Promise<{ online: boolean; version?: string }> {
  try {
    const res = await fetch(`${serverUrl}/system_stats`, { signal: AbortSignal.timeout(2500) });
    if (res.ok) {
      const data = (await res.json()) as any;
      return { online: true, version: data?.system?.comfyui_version || 'v0.3.x' };
    }
  } catch {
    // offline
  }
  return { online: false };
}

export async function searchPexelsVideo(query: string): Promise<string> {
  const pexelsKey = process.env.PEXELS_API_KEY?.trim();
  if (pexelsKey) {
    try {
      const res = await fetch(`https://api.pexels.com/videos/search?query=${encodeURIComponent(query || 'cinematic product')}&per_page=1`, {
        headers: { Authorization: pexelsKey },
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const data = (await res.json()) as any;
        const videoFiles = data?.videos?.[0]?.video_files;
        if (Array.isArray(videoFiles) && videoFiles.length > 0) {
          const hd = videoFiles.find((f: any) => f.quality === 'hd') || videoFiles[0];
          if (hd?.link) return hd.link;
        }
      }
    } catch {
      // fallback
    }
  }
  // Fallback to rotating curated cinematic stock
  const idx = Math.abs(query.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)) % FALLBACK_CINEMATIC_VIDEOS.length;
  return FALLBACK_CINEMATIC_VIDEOS[idx];
}

export async function generateComfyUiClip(
  prompt: string,
  serverUrl = DEFAULT_COMFYUI_URL,
  workflowJson?: any
): Promise<string | null> {
  try {
    const status = await checkComfyUiStatus(serverUrl);
    if (!status.online) return null;

    // Use default text-to-video / image-to-video API payload or custom workflow
    const payload = workflowJson || {
      client_id: 'heydern-ai-studio-' + Date.now(),
      prompt: {
        '3': {
          inputs: {
            text: prompt,
            clip: ['4', 1],
          },
          class_type: 'CLIPTextEncode',
        },
        '4': {
          inputs: {
            ckpt_name: 'v1-5-pruned-emaonly.safetensors',
          },
          class_type: 'CheckpointLoaderSimple',
        },
      },
    };

    const queueRes = await fetch(`${serverUrl}/prompt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(4000),
    });

    if (queueRes.ok) {
      const qData = (await queueRes.json()) as any;
      const promptId = qData?.prompt_id;
      if (promptId) {
        // Poll for history (max 10s)
        for (let i = 0; i < 5; i++) {
          await new Promise((r) => setTimeout(r, 2000));
          const histRes = await fetch(`${serverUrl}/history/${promptId}`);
          if (histRes.ok) {
            const hData = (await histRes.json()) as any;
            const outputs = hData?.[promptId]?.outputs;
            if (outputs) {
              for (const nodeKey of Object.keys(outputs)) {
                const nodeOut = outputs[nodeKey];
                const gifs = nodeOut?.gifs || nodeOut?.images || nodeOut?.videos;
                if (Array.isArray(gifs) && gifs.length > 0) {
                  const item = gifs[0];
                  const filename = item.filename;
                  const subfolder = item.subfolder || '';
                  const type = item.type || 'output';
                  return `${serverUrl}/view?filename=${encodeURIComponent(filename)}&subfolder=${encodeURIComponent(subfolder)}&type=${type}`;
                }
              }
            }
          }
        }
      }
    }
  } catch {
    // fallback
  }
  return null;
}

export async function resolveSceneMediaAsset(
  scene: ComfyUiSceneInput,
  mode: 'auto' | 'comfyui' | 'pexels' | 'local' = 'auto',
  comfyUrl = DEFAULT_COMFYUI_URL,
  customWorkflow?: any,
  localFilePool?: string[]
): Promise<{ mediaUrl: string; source: 'comfyui' | 'pexels' | 'local' | 'canvas' }> {
  // Priority 1: Local Files
  if ((mode === 'auto' || mode === 'local') && Array.isArray(localFilePool) && localFilePool.length > 0) {
    const idx = Math.abs(scene.scene_id.split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % localFilePool.length;
    return { mediaUrl: localFilePool[idx], source: 'local' };
  }

  // Priority 2: ComfyUI Local AI
  if (mode === 'auto' || mode === 'comfyui') {
    const comfyClip = await generateComfyUiClip(scene.comfyui_prompt, comfyUrl, customWorkflow);
    if (comfyClip) {
      return { mediaUrl: comfyClip, source: 'comfyui' };
    }
  }

  // Priority 3: Pexels Stock API
  if (mode === 'auto' || mode === 'pexels') {
    const pexelsUrl = await searchPexelsVideo(scene.visual_search_query);
    if (pexelsUrl) {
      return { mediaUrl: pexelsUrl, source: 'pexels' };
    }
  }

  // Priority 4: Fallback stock
  const fallbackUrl = await searchPexelsVideo(scene.visual_search_query || 'cinematic motion background');
  return { mediaUrl: fallbackUrl, source: 'pexels' };
}
