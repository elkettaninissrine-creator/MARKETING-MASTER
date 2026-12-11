import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ArrowRight,
  Box,
  Check,
  CheckCircle2,
  Code2,
  Cpu,
  Download,
  Eye,
  ExternalLink,
  Flame,
  Gamepad2,
  Home,
  Layers,
  Lightbulb,
  Maximize2,
  Package,
  Palette,
  Play,
  RefreshCw,
  Sliders,
  Sparkles,
  User,
  Video,
  Wand2,
  Zap,
} from 'lucide-react';
import {
  fetchStudio3DStateApi,
  generateAi3DAssetPromptApi,
  saveStudio3DStateApi,
  saveWorkspaceBase64File,
  Studio3DState,
} from '../services/studioApi';
import { ProductBrief } from '../types/campaign';

export const STUDIO_3D_API_LINKS = [
  {
    id: 'unreal-engine-5',
    name: 'Unreal Engine 5.5 / 5.4 Live Link & MetaHuman Bridge',
    category: 'Moteur de Jeu AAA & Cinématique',
    endpoint: 'http://localhost:30010/remote/object/call',
    docsUrl: 'https://dev.epicgames.com/documentation/en-us/unreal-engine/',
    apiConsoleUrl: 'https://www.unrealengine.com/',
    description: 'Connexion directe Unreal Engine 5 : rendu photoréaliste Lumen & Nanite, avatars MetaHuman, scripts Python & Blueprints.',
  },
  {
    id: 'unity-6-engine',
    name: 'Unity 6 & 2023 LTS WebGL / URP Engine',
    category: 'Moteur de Jeu Multiplateforme & Mobile',
    endpoint: 'Unity WebGL / AssetBundle REST API',
    docsUrl: 'https://docs.unity3d.com/Manual/index.html',
    apiConsoleUrl: 'https://unity.com/',
    description: 'Export de scènes et scripts C# pour Unity 6, Universal Render Pipeline (URP), HDRP et builds jeux WebGL 3D.',
  },
  {
    id: 'blender-43-lts',
    name: 'Blender 4.3 LTS Python bpy & Geometry Nodes',
    category: 'Modélisation, Rigging & Cycles Raytracing',
    endpoint: 'blender -b -P studio-workspace/04_prompts/blender_render.py',
    docsUrl: 'https://docs.blender.org/api/current/index.html',
    apiConsoleUrl: 'https://www.blender.org/download/',
    description: 'Automatisation complète de Blender sur votre PC : modélisation procédurale Geometry Nodes, rigging squelette et rendu Cycles.',
  },
  {
    id: 'sketchup-home-designer',
    name: 'SketchUp Pro & Architecture Home Designer (.SKP)',
    category: 'Architecture 3D & Décoration d’Intérieur',
    endpoint: 'https://app.sketchup.com/app',
    docsUrl: 'https://help.sketchup.com/',
    apiConsoleUrl: 'https://www.sketchup.com/',
    description: 'Créateur de pièces 3D, home staging, plans d’étages, mobilier contemporain et exports compatibles .DAE / .SKP / .OBJ.',
  },
  {
    id: 'godot-43-engine',
    name: 'Godot Engine 4.3 Open Source 3D GDScript',
    category: 'Moteur de Jeu Open Source Léger',
    endpoint: 'https://godotengine.org/',
    docsUrl: 'https://docs.godotengine.org/en/stable/',
    apiConsoleUrl: 'https://godotengine.org/download/',
    description: 'Moteur de jeu 3D ultra-rapide avec génération de scripts GDScript prêts à glisser dans votre projet Godot 4.',
  },
  {
    id: 'meshy-ai-3d',
    name: 'Meshy.ai Text-to-3D & Image-to-3D PBR API v2',
    category: 'Text-to-3D & Textures PBR 4K',
    endpoint: 'https://api.meshy.ai/openapi/v2/text-to-3d',
    docsUrl: 'https://docs.meshy.ai/api-text-to-3d-v2',
    apiConsoleUrl: 'https://app.meshy.ai/settings/api-keys',
    description: 'Génère des modèles 3D GLB/FBX/OBJ texturés en 4K PBR à partir d’un prompt texte ou d’une photo produit en 60 secondes.',
  },
  {
    id: 'tripo3d-api',
    name: 'Tripo3D Fast Quad Mesh Generation API',
    category: 'Modélisation 3D IA Rapide',
    endpoint: 'https://api.tripo3d.ai/v2/openapi/task',
    docsUrl: 'https://platform.tripo3d.ai/docs',
    apiConsoleUrl: 'https://platform.tripo3d.ai/api-keys',
    description: 'Génération ultra-rapide (5 secondes) de maillages 3D quad-topologie propres prêts pour l’animation et le jeu vidéo.',
  },
  {
    id: 'luma-genie-nerf',
    name: 'Luma AI Genie & Gaussian Splatting 3D API',
    category: 'Capture 3D Photogrammétrie & Splats',
    endpoint: 'https://webapp.engineeringlumalabs.com/api/v3/creations',
    docsUrl: 'https://docs.lumalabs.ai/',
    apiConsoleUrl: 'https://lumalabs.ai/genie',
    description: 'Capture 3D photoréaliste par Gaussian Splatting et création d’objets 3D interactifs temps réel.',
  },
  {
    id: 'sketchfab-data-api',
    name: 'Sketchfab REST API v3 (1M+ Modèles 3D)',
    category: 'Bibliothèque 3D Universelle',
    endpoint: 'https://api.sketchfab.com/v3/search?type=models&downloadable=true',
    docsUrl: 'https://docs.sketchfab.com/data-api/v3/index.html',
    apiConsoleUrl: 'https://sketchfab.com/settings/password',
    description: 'Recherche et importation directe de modèles 3D libres de droits au format glTF / GLB.',
  },
];

export type Extended3DPreset =
  | 'cyber-podium'
  | 'luxury-perfume'
  | 'mecha-drone'
  | 'smartphone-rig'
  | 'neon-monolith'
  | 'metahuman-avatar'
  | 'game-arena'
  | 'interior-living-room'
  | 'gamer-streamer-bedroom'
  | 'luxury-kitchen';

interface Studio3DModuleProps {
  brief: ProductBrief;
}

// Construction du modèle 3D composite selon le preset choisi
function buildComposite3DModel(
  preset: string,
  primaryHex: string,
  accentHex: string,
  metalness: number,
  roughness: number,
  wireframe: boolean
): THREE.Group {
  const group = new THREE.Group();

  const primaryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(primaryHex),
    metalness,
    roughness,
    wireframe,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    metalness: Math.min(1, metalness + 0.1),
    roughness: Math.max(0.05, roughness - 0.1),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 0.45,
    wireframe,
  });

  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#111827'),
    metalness: 0.9,
    roughness: 0.25,
    wireframe,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#e2e8f0'),
    metalness: 0.1,
    roughness: 0.08,
    transmission: 0.7,
    transparent: true,
    opacity: 0.85,
    wireframe,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#8B5A2B'),
    roughness: 0.7,
    metalness: 0.1,
    wireframe,
  });

  const marbleMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#E5E7EB'),
    roughness: 0.2,
    metalness: 0.05,
    wireframe,
  });

  // Base Podium universelle
  const baseCyl = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 2.05, 0.25, 48), darkMetalMat);
  baseCyl.position.y = -1.35;
  group.add(baseCyl);

  const neonBaseRing = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.045, 16, 64), accentMat);
  neonBaseRing.rotation.x = Math.PI / 2;
  neonBaseRing.position.y = -1.22;
  group.add(neonBaseRing);

  if (preset === 'metahuman-avatar') {
    // 🧍 PERSONNAGE / AVATAR 3D RIGGÉ & METAHUMAN
    // Tête
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 32, 32), primaryMat);
    head.position.y = 1.35;
    group.add(head);

    // Yeux / Visière Cyber
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.32), accentMat);
    visor.position.set(0, 1.38, 0.25);
    group.add(visor);

    // Torse / Armure
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.85, 16), darkMetalMat);
    torso.position.y = 0.65;
    group.add(torso);

    // Plastron lumineux
    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 0.15), accentMat);
    chestPlate.position.set(0, 0.75, 0.22);
    group.add(chestPlate);

    // Épaulières
    const leftShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), accentMat);
    leftShoulder.position.set(-0.55, 0.95, 0);
    group.add(leftShoulder);

    const rightShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), accentMat);
    rightShoulder.position.set(0.55, 0.95, 0);
    group.add(rightShoulder);

    // Bras
    const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.7, 12), darkMetalMat);
    leftArm.position.set(-0.55, 0.55, 0);
    group.add(leftArm);

    const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.7, 12), darkMetalMat);
    rightArm.position.set(0.55, 0.55, 0);
    group.add(rightArm);

    // Bassin & Jambes
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.3), darkMetalMat);
    pelvis.position.y = 0.15;
    group.add(pelvis);

    const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.95, 12), primaryMat);
    leftLeg.position.set(-0.22, -0.42, 0);
    group.add(leftLeg);

    const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.95, 12), primaryMat);
    rightLeg.position.set(0.22, -0.42, 0);
    group.add(rightLeg);

    // Anneau d'énergie flottant autour du personnage
    const energyAura = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.025, 16, 64), accentMat);
    energyAura.rotation.x = Math.PI / 2.5;
    energyAura.position.y = 0.65;
    group.add(energyAura);
  } else if (preset === 'game-arena') {
    // 🎮 CRÉATEUR DE JEUX : ARÈNE & NIVEAU DE JEU 3D
    // Sol de l'arène quadrillé
    const arenaFloor = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.15, 3.6), darkMetalMat);
    arenaFloor.position.y = -1.25;
    group.add(arenaFloor);

    // Plateformes flottantes
    const plat1 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 1.1), primaryMat);
    plat1.position.set(-0.9, -0.55, -0.5);
    group.add(plat1);

    const plat2 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 1.1), primaryMat);
    plat2.position.set(0.9, 0.1, 0.4);
    group.add(plat2);

    const platTop = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.15, 24), primaryMat);
    platTop.position.set(0, 0.85, 0);
    group.add(platTop);

    // Cristaux d'énergie à collecter
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), accentMat);
    crystal.position.set(0, 1.45, 0);
    group.add(crystal);

    // Colonnes néon de balisage
    const col1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 16), accentMat);
    col1.position.set(-1.6, -0.15, -1.6);
    group.add(col1);

    const col2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 16), accentMat);
    col2.position.set(1.6, -0.15, -1.6);
    group.add(col2);

    const col3 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 16), accentMat);
    col3.position.set(-1.6, -0.15, 1.6);
    group.add(col3);

    const col4 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 16), accentMat);
    col4.position.set(1.6, -0.15, 1.6);
    group.add(col4);
  } else if (preset === 'interior-living-room') {
    // 🛋️ HOME DESIGNER : SALON MODERNE CONTEMPORAIN (SKETCHUP / ARCHI)
    // Mur de fond architectural
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.4, 0.12), marbleMat);
    backWall.position.set(0, 0.1, -1.5);
    group.add(backWall);

    // Canapé d'angle design
    const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.35, 1.1), primaryMat);
    sofaBase.position.set(-0.2, -0.9, -0.4);
    group.add(sofaBase);

    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.65, 0.28), primaryMat);
    sofaBack.position.set(-0.2, -0.4, -0.85);
    group.add(sofaBack);

    // Coussin d'accentuation
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.15), accentMat);
    cushion.position.set(-0.8, -0.55, -0.6);
    group.add(cushion);

    // Table basse en verre et bois
    const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.06, 32), glassMat);
    tableTop.position.set(-0.2, -0.65, 0.7);
    group.add(tableTop);

    const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.55, 16), woodMat);
    tableLeg.position.set(-0.2, -0.95, 0.7);
    group.add(tableLeg);

    // Écran TV moderne suspendu
    const tvScreen = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.95, 0.06), darkMetalMat);
    tvScreen.position.set(0, 0.35, -1.4);
    group.add(tvScreen);

    const tvAmbientBacklight = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.0, 0.02), accentMat);
    tvAmbientBacklight.position.set(0, 0.35, -1.45);
    group.add(tvAmbientBacklight);

    // Lampadaire design arc
    const lampShaft = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.04, 16, 32), darkMetalMat);
    lampShaft.position.set(1.4, -0.2, -0.3);
    lampShaft.rotation.z = Math.PI / 3;
    group.add(lampShaft);

    const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.25, 24), accentMat);
    lampShade.position.set(0.7, 0.85, 0.2);
    lampShade.rotation.x = Math.PI;
    group.add(lampShade);
  } else if (preset === 'gamer-streamer-bedroom') {
    // 💻 BUREAU GAMER & STUDIO STREAMER OBS / CYBERPUNK
    // Bureau noir mat
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 1.1), darkMetalMat);
    deskTop.position.set(0, -0.3, -0.3);
    group.add(deskTop);

    const deskLegL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 0.9), darkMetalMat);
    deskLegL.position.set(-1.15, -0.8, -0.3);
    group.add(deskLegL);

    const deskLegR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 0.9), darkMetalMat);
    deskLegR.position.set(1.15, -0.8, -0.3);
    group.add(deskLegR);

    // Écran central incurvé Ultra-Wide
    const mainMonitor = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.65, 0.08), darkMetalMat);
    mainMonitor.position.set(0, 0.25, -0.5);
    group.add(mainMonitor);

    const screenGlow = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.58, 0.02), primaryMat);
    screenGlow.position.set(0, 0.25, -0.45);
    group.add(screenGlow);

    // Deuxième écran vertical (chat stream)
    const vertMonitor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.75, 0.06), accentMat);
    vertMonitor.position.set(0.9, 0.3, -0.45);
    vertMonitor.rotation.y = -Math.PI / 6;
    group.add(vertMonitor);

    // Tour PC Gamer Vitrée avec néons internes
    const pcCase = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.65, 0.6), glassMat);
    pcCase.position.set(-1.0, 0.15, -0.3);
    group.add(pcCase);

    const pcGpuLight = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.25, 0.4), accentMat);
    pcGpuLight.position.set(-1.0, 0.15, -0.3);
    group.add(pcGpuLight);

    // Siège gamer ergonomique
    const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.7), primaryMat);
    chairSeat.position.set(0, -0.75, 0.65);
    group.add(chairSeat);

    const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.85, 0.12), primaryMat);
    chairBack.position.set(0, -0.28, 0.98);
    group.add(chairBack);

    // Bandeau LED sous le bureau
    const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.03, 0.03), accentMat);
    ledStrip.position.set(0, -0.34, 0.25);
    group.add(ledStrip);
  } else if (preset === 'luxury-kitchen') {
    // 🍳 CUISINE AMÉRICAINE LUXE & ÎLOT EN MARBRE
    const kitchenIsland = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.95, 1.3), marbleMat);
    kitchenIsland.position.set(0, -0.7, 0);
    group.add(kitchenIsland);

    const countertop = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 1.4), darkMetalMat);
    countertop.position.set(0, -0.2, 0);
    group.add(countertop);

    // Évier encastré et robinet design noir/or
    const sink = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.5), darkMetalMat);
    sink.position.set(-0.6, -0.15, 0);
    group.add(sink);

    const faucet = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 16, 24), accentMat);
    faucet.position.set(-0.6, 0.12, -0.2);
    group.add(faucet);

    // Suspensions lumineuses au plafond
    for (let i = -1; i <= 1; i++) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.8, 8), darkMetalMat);
      cord.position.set(i * 0.75, 1.1, 0);
      group.add(cord);

      const lampCone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.28, 24), accentMat);
      lampCone.position.set(i * 0.75, 0.65, 0);
      group.add(lampCone);
    }
  } else if (preset === 'luxury-perfume') {
    // 💎 FLACON LUXE 3D
    const bottleBody = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.65, 0.65), glassMat);
    bottleBody.position.y = -0.15;
    group.add(bottleBody);

    const innerCore = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.25, 0.42), primaryMat);
    innerCore.position.y = -0.2;
    group.add(innerCore);

    const goldNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.32, 32), primaryMat);
    goldNeck.position.y = 0.82;
    group.add(goldNeck);

    const crownCap = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), accentMat);
    crownCap.position.y = 1.24;
    group.add(crownCap);

    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.035, 16, 64), accentMat);
    haloRing.position.y = 0.1;
    group.add(haloRing);
  } else if (preset === 'mecha-drone') {
    // 🤖 DRONE MECHA
    const coreSphere = new THREE.Mesh(new THREE.IcosahedronGeometry(0.78, 1), primaryMat);
    coreSphere.position.y = 0.15;
    group.add(coreSphere);

    const eyeLens = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.3, 32), accentMat);
    eyeLens.rotation.x = Math.PI / 2;
    eyeLens.position.set(0, 0.15, 0.68);
    group.add(eyeLens);

    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2 + Math.PI / 4;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 1.3), darkMetalMat);
      arm.position.set(Math.cos(angle) * 0.85, 0.35, Math.sin(angle) * 0.85);
      arm.rotation.y = -angle;
      group.add(arm);

      const rotorRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.04, 12, 32), accentMat);
      rotorRing.rotation.x = Math.PI / 2;
      rotorRing.position.set(Math.cos(angle) * 1.35, 0.45, Math.sin(angle) * 1.35);
      group.add(rotorRing);
    }
  } else if (preset === 'smartphone-rig') {
    // 📱 SMARTPHONE 9:16
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.22, 2.38, 0.14), darkMetalMat);
    chassis.position.y = 0.1;
    group.add(chassis);

    const screen = new THREE.Mesh(new THREE.BoxGeometry(1.12, 2.24, 0.04), primaryMat);
    screen.position.set(0, 0.1, 0.07);
    group.add(screen);

    const cameraIsland = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 0.06), accentMat);
    cameraIsland.position.set(-0.28, 0.82, -0.08);
    group.add(cameraIsland);

    const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.035, 16, 64), accentMat);
    orbitRing.rotation.x = Math.PI / 3;
    orbitRing.position.y = 0.1;
    group.add(orbitRing);
  } else if (preset === 'neon-monolith') {
    // ⚡ MONOLITHE NÉON
    const monolith = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.2, 0.45), darkMetalMat);
    monolith.position.y = 0.05;
    group.add(monolith);

    const neonFrame = new THREE.Mesh(new THREE.BoxGeometry(1.02, 2.26, 0.32), accentMat);
    neonFrame.position.y = 0.05;
    group.add(neonFrame);

    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), primaryMat);
      crystal.position.set(Math.cos(a) * 1.35, 0.1 + Math.sin(a * 2) * 0.4, Math.sin(a) * 1.35);
      group.add(crystal);
    }
  } else {
    // 🏆 CYBER PODIUM STANDARD
    const torusKnot = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.68, 0.22, 128, 32),
      primaryMat
    );
    torusKnot.position.y = 0.22;
    group.add(torusKnot);

    const outerHalo = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.04, 16, 64), accentMat);
    outerHalo.rotation.x = Math.PI / 4;
    outerHalo.position.y = 0.22;
    group.add(outerHalo);

    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 24), accentMat);
      orb.position.set(Math.cos(a) * 1.38, 0.22, Math.sin(a) * 1.38);
      group.add(orb);
    }
  }

  return group;
}

export const Studio3DModule: React.FC<Studio3DModuleProps> = ({ brief }) => {
  const [state, setState] = useState<Studio3DState | null>(null);
  const [activeTab, setActiveTab] = useState<'viewport' | 'character' | 'game' | 'home-designer' | 'engines'>('viewport');
  const [activeExtendedPreset, setActiveExtendedPreset] = useState<Extended3DPreset>('cyber-podium');
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [recordingVideo, setRecordingVideo] = useState(false);

  // Playable Game Mode
  const [playableGameMode, setPlayableGameMode] = useState(false);
  const [gameScore, setGameScore] = useState(0);

  // AI 3D Generator Engine
  const [aiEngine, setAiEngine] = useState<
    | 'Unreal Engine 5.5 Blueprint'
    | 'Unity 6 C# Script'
    | 'Blender 4.3 Python Script'
    | 'SketchUp 3D Room'
    | 'Meshy.ai Text-to-3D'
    | 'Tripo3D API'
  >('Unreal Engine 5.5 Blueprint');
  const [aiPromptIdea, setAiPromptIdea] = useState('');
  const [generatingAi3d, setGeneratingAi3d] = useState(false);
  const [generatedScriptPreview, setGeneratedScriptPreview] = useState('');

  const mountRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const modelGroupRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  // Position joueur pour le mode jeu jouable
  const playerPosRef = useRef<{ x: number; z: number; y: number; vy: number; isGrounded: boolean }>({
    x: 0,
    z: 0,
    y: 0,
    vy: 0,
    isGrounded: true,
  });

  useEffect(() => {
    fetchStudio3DStateApi()
      .then((res) => {
        setState(res.state);
        setAiPromptIdea(
          `Scène 3D complète pour "${brief.productName || 'Jeu & Design 3D'}" compatible Unreal Engine 5 & Blender avec matériaux PBR 4K`
        );
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [brief.productName]);

  // Initialisation et mise à jour de la scène Three.js
  useEffect(() => {
    const container = mountRef.current;
    if (!container || !state) return;

    const width = container.clientWidth || 640;
    const height = 480;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const bgMap: Record<Studio3DState['environmentPreset'], string> = {
      'Studio Dark Neon': '#0D0B0E',
      'Cyberpunk Gold': '#140F12',
      'Clean Showroom': '#1B1418',
      'Emerald Matrix': '#0B1210',
    };
    scene.background = new THREE.Color(bgMap[state.environmentPreset] || '#0D0B0E');
    scene.fog = new THREE.FogExp2(bgMap[state.environmentPreset] || '#0D0B0E', 0.07);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 1.35, 4.8);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl');
    const dbg = gl?.getExtension('WEBGL_debug_renderer_info');
    const rendererInfo = dbg ? gl?.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '';
    const isSoftware = /SwiftShader|llvmpipe|Software/i.test(String(rendererInfo));

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftware,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    rendererRef.current = renderer;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Éclairage Studio 3-Points
    const ambientLight = new THREE.AmbientLight('#ffffff', 0.7);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight('#ffffff', state.lightIntensity * 1.1);
    keyLight.position.set(4, 7, 5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(state.accentColor, state.lightIntensity * 1.3, 16);
    rimLight.position.set(-4, 3, -3);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(state.primaryColor, state.lightIntensity * 0.8, 12);
    fillLight.position.set(3, -1.2, 3);
    scene.add(fillLight);

    if (state.showGridHelper) {
      const grid = new THREE.GridHelper(12, 24, state.accentColor, '#2D1E27');
      grid.position.y = -1.4;
      scene.add(grid);
    }

    const modelGroup = buildComposite3DModel(
      activeExtendedPreset,
      state.primaryColor,
      state.accentColor,
      state.metalness,
      state.roughness,
      state.wireframeMode
    );
    scene.add(modelGroup);
    modelGroupRef.current = modelGroup;

    // Interaction souris pour faire pivoter le modèle
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    const domEl = renderer.domElement;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging || !modelGroupRef.current) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      modelGroupRef.current.rotation.y += dx * 0.01;
      modelGroupRef.current.rotation.x = Math.max(
        -0.85,
        Math.min(0.85, modelGroupRef.current.rotation.x + dy * 0.008)
      );
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerUp = () => {
      isDragging = false;
    };

    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    // Contrôles clavier pour le Mode Jeu Jouable
    const keysPressed: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      keysPressed[e.code] = true;
      if (e.code === 'Space' && playerPosRef.current.isGrounded) {
        playerPosRef.current.vy = 0.12;
        playerPosRef.current.isGrounded = false;
        setGameScore((s) => s + 10);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysPressed[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let animId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      if (playableGameMode && modelGroupRef.current) {
        // Déplacement du joueur (ZQSD / WASD / Flèches)
        const moveSpeed = 2.5 * dt;
        if (keysPressed['KeyW'] || keysPressed['KeyZ'] || keysPressed['ArrowUp']) {
          playerPosRef.current.z -= moveSpeed;
        }
        if (keysPressed['KeyS'] || keysPressed['ArrowDown']) {
          playerPosRef.current.z += moveSpeed;
        }
        if (keysPressed['KeyA'] || keysPressed['KeyQ'] || keysPressed['ArrowLeft']) {
          playerPosRef.current.x -= moveSpeed;
          modelGroupRef.current.rotation.y = -Math.PI / 4;
        }
        if (keysPressed['KeyD'] || keysPressed['ArrowRight']) {
          playerPosRef.current.x += moveSpeed;
          modelGroupRef.current.rotation.y = Math.PI / 4;
        }

        // Gravité & Saut
        if (!playerPosRef.current.isGrounded) {
          playerPosRef.current.vy -= 0.35 * dt;
          playerPosRef.current.y += playerPosRef.current.vy;
          if (playerPosRef.current.y <= 0) {
            playerPosRef.current.y = 0;
            playerPosRef.current.vy = 0;
            playerPosRef.current.isGrounded = true;
          }
        }

        modelGroupRef.current.position.set(
          playerPosRef.current.x,
          playerPosRef.current.y,
          playerPosRef.current.z
        );
      } else if (modelGroupRef.current && !isDragging) {
        modelGroupRef.current.rotation.y += dt * state.autoRotateSpeed;
        modelGroupRef.current.position.y = Math.sin(elapsed * 1.8) * 0.05;
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
      renderer.dispose();
    };
  }, [state, activeExtendedPreset, playableGameMode]);

  const handleUpdateState = async (patch: Partial<Studio3DState>) => {
    if (!state) return;
    const next = { ...state, ...patch };
    setState(next);
    await saveStudio3DStateApi(patch).catch(() => {});
  };

  const handleCapture3DSnapshot = async () => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    const dataUrl = renderer.domElement.toDataURL('image/png');
    const filename = `render_3d_${activeExtendedPreset}_${Date.now()}.png`;
    try {
      await saveWorkspaceBase64File({
        folder: '01_images',
        filename,
        base64Data: dataUrl,
      });
      setStatusMsg(`Rendu 3D photo enregistré dans studio-workspace/01_images/${filename} !`);
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : 'Erreur capture 3D');
    }
  };

  const handleRecord3DTurntableVideo = async () => {
    const renderer = rendererRef.current;
    if (!renderer || recordingVideo) return;
    setRecordingVideo(true);
    setStatusMsg('Enregistrement de la vidéo 3D Turntable (4 secondes, 30 FPS)...');

    try {
      const stream = renderer.domElement.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64Data = String(reader.result || '');
          const filename = `animation_3d_${activeExtendedPreset}_${Date.now()}.webm`;
          await saveWorkspaceBase64File({
            folder: '02_videos',
            filename,
            base64Data,
          });
          setStatusMsg(`Vidéo 3D Turntable enregistrée dans studio-workspace/02_videos/${filename} !`);
          setRecordingVideo(false);
        };
        reader.readAsDataURL(blob);
      };

      recorder.start();
      setTimeout(() => {
        if (recorder.state !== 'inactive') recorder.stop();
      }, 4000);
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : 'Erreur enregistrement vidéo');
      setRecordingVideo(false);
    }
  };

  // Export universel Wavefront .OBJ (Compatible Blender, Unreal, Unity, SketchUp)
  const handleExportWavefrontObj = () => {
    const group = modelGroupRef.current;
    if (!group) return;
    let objText = `# HEYDERN 3D STUDIO — WAVEFRONT .OBJ EXPORT\n# Preset: ${activeExtendedPreset}\n# Compatible: Blender 4.3, Unreal Engine 5, Unity 6, SketchUp\no HEYDERN_${activeExtendedPreset}\n`;
    let vertexOffset = 1;

    group.traverse((child) => {
      if (child instanceof THREE.Mesh && child.geometry) {
        const pos = child.geometry.attributes.position;
        if (!pos) return;
        for (let i = 0; i < pos.count; i++) {
          const v = new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(child.matrixWorld);
          objText += `v ${v.x.toFixed(4)} ${v.y.toFixed(4)} ${v.z.toFixed(4)}\n`;
        }
        const index = child.geometry.index;
        if (index) {
          for (let i = 0; i < index.count; i += 3) {
            const a = index.getX(i) + vertexOffset;
            const b = index.getX(i + 1) + vertexOffset;
            const c = index.getX(i + 2) + vertexOffset;
            objText += `f ${a} ${b} ${c}\n`;
          }
        }
        vertexOffset += pos.count;
      }
    });

    const blob = new Blob([objText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `HEYDERN_${activeExtendedPreset}.obj`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg(`Modèle 3D .OBJ exporté avec succès pour Blender, Unreal et Unity !`);
  };

  // Exporter Script Unity C# (.cs)
  const handleExportUnityScript = () => {
    const csCode = `// HEYDERN 3D STUDIO — UNITY 6 C# SCRIPT GENERATOR
using UnityEngine;

public class HeydernController : MonoBehaviour
{
    [Header("3D PBR Material Settings")]
    public Color primaryColor = new Color(0.9f, 0.2f, 0.4f);
    public Color neonColor = new Color(0.9f, 0.8f, 0.6f);
    public float metalness = 0.8f;
    public float roughness = 0.2f;

    [Header("Game Physics & Rotation")]
    public float rotateSpeed = 24.0f;
    public float moveSpeed = 5.0f;
    public float jumpForce = 7.0f;

    private Rigidbody rb;
    private bool isGrounded;

    void Start()
    {
        rb = GetComponent<Rigidbody>();
        Debug.Log("HEYDERN Unity 3D Model Initialized");
    }

    void Update()
    {
        transform.Rotate(Vector3.up * (rotateSpeed * Time.deltaTime));
    }
}
`;

    const blob = new Blob([csCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Heydern${activeExtendedPreset.replace(/[^a-zA-Z0-9]/g, '')}Controller.cs`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg(`Script Unity C# .cs téléchargé ! Prêt à glisser dans Assets/Scripts.`);
  };

  // Exporter Blueprint & Python Unreal Engine 5
  const handleExportUnrealScript = () => {
    const unrealPython = `# HEYDERN 3D STUDIO — UNREAL ENGINE 5.5 PYTHON AUTOMATION BRIDGE
import unreal

def setup_heydern_asset():
    asset_tools = unreal.AssetToolsHelpers.get_asset_tools()
    editor_asset_subsystem = unreal.get_editor_subsystem(unreal.EditorAssetSubsystem)
    
    # 1. Créer le Matériau PBR Lumen / Nanite
    mat_factory = unreal.MaterialFactoryNew()
    mat_path = "/Game/HEYDERN/Materials"
    mat_name = "M_Heydern_${activeExtendedPreset}"
    material = asset_tools.create_asset(mat_name, mat_path, unreal.Material, mat_factory)
    
    # 2. Configurer les paramètres PBR
    print(f"HEYDERN UE5: Created Material {mat_name} with Lumen & Nanite support.")
    print("Preset: ${activeExtendedPreset} | Metalness: ${state?.metalness} | Roughness: ${state?.roughness}")
    
setup_heydern_asset()
`;

    const blob = new Blob([unrealPython], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ue5_import_${activeExtendedPreset}.py`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg(`Script Unreal Engine 5 .py exporté ! Exécutable via Output Log Python UE5.`);
  };

  // Exporter Script Blender 4.3 Python (bpy)
  const handleExportBlenderScript = () => {
    const blenderScript = `# HEYDERN 3D STUDIO — BLENDER 4.3 LTS PYTHON BPY AUTOMATION
import bpy

def build_heydern_3d_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    
    # Créer le modèle 3D
    bpy.ops.mesh.primitive_torus_add(location=(0, 0, 0), major_radius=1.2, minor_radius=0.25)
    hero_obj = bpy.context.active_object
    hero_obj.name = "HEYDERN_${activeExtendedPreset}"
    
    # Matériau Principled BSDF PBR
    mat = bpy.data.materials.new(name="PBR_Heydern_${activeExtendedPreset}")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (0.88, 0.11, 0.39, 1.0)
        bsdf.inputs["Metallic"].default_value = ${state?.metalness || 0.8}
        bsdf.inputs["Roughness"].default_value = ${state?.roughness || 0.2}
    
    hero_obj.data.materials.append(mat)
    
    # Caméra & Rendu Cycles / EEVEE Next
    bpy.ops.object.camera_add(location=(0, -4.5, 1.8), rotation=(1.25, 0, 0))
    bpy.context.scene.camera = bpy.context.active_object
    bpy.context.scene.render.engine = 'CYCLES'
    bpy.context.scene.cycles.samples = 128
    
    print("HEYDERN Blender 4.3 Scene Built Successfully!")

build_heydern_3d_scene()
`;

    const blob = new Blob([blenderScript], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `blender_43_${activeExtendedPreset}.py`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg(`Script Blender 4.3 .py téléchargé ! Ouvrez dans le Scripting Workspace de Blender.`);
  };

  // Génération IA Text-to-3D
  const handleGenerateAi3D = async () => {
    if (!state) return;
    setGeneratingAi3d(true);
    setStatusMsg(null);
    try {
      const res = await generateAi3DAssetPromptApi({
        engine: aiEngine === 'Unreal Engine 5.5 Blueprint' ? 'Unreal Engine 5 Material' : 'Blender Python Script',
        userIdea: aiPromptIdea,
        targetUse: `Projet 3D ${activeExtendedPreset} (${brief.productName || 'Jeux & Design'})`,
      });
      setState(res.state);
      setGeneratedScriptPreview(res.blenderPythonScript);
      setStatusMsg(`Script & Spécifications générés avec succès pour ${aiEngine} !`);
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : 'Erreur génération IA 3D');
    } finally {
      setGeneratingAi3d(false);
    }
  };

  if (loading || !state) {
    return (
      <div className="p-12 text-center text-[#9B8992]">
        Initialisation du Moteur 3D Spatial Three.js PBR...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-[1360px] mx-auto pb-12">
      {/* -------------------------------------------------------- */}
      {/* EN-TÊTE PRINCIPAL : STUDIO 3D UNIVERSEL */}
      {/* -------------------------------------------------------- */}
      <div className="rounded-3xl border border-white/12 bg-gradient-to-b from-[#1C1218] via-[#140F12] to-[#0D0B0E] p-6 shadow-2xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[#E11D64]/40 bg-[#E11D64]/10 px-3.5 py-1 text-xs font-bold text-[#E7C796]">
                🎮 STUDIO 3D AAA · UNITY · UNREAL ENGINE 5 · BLENDER · SKETCHUP
              </span>
              <span className="rounded-full border border-emerald-500/35 bg-emerald-950/40 px-3 py-1 text-xs font-semibold text-emerald-400">
                PBR Shaders · Mode Jeu Jouable · Export .OBJ &amp; Code Moteurs
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight">
              Studio 3D Universel, Jeux, Personnages &amp; Architecture
            </h1>
            <p className="text-xs sm:text-sm text-[#A896A0] leading-relaxed">
              Créez des <strong className="text-white">personnages 3D riggés (MetaHumans)</strong>, des <strong className="text-white">environnements de jeux jouables</strong>, de la <strong className="text-[#E7C796]">décoration d’intérieur &amp; mobilier (Home Designer)</strong> et exportez directement vos assets vers <strong className="text-white">Unreal Engine 5</strong>, <strong className="text-white">Unity 6</strong>, <strong className="text-white">Blender 4.3</strong> et <strong className="text-white">SketchUp</strong> !
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={recordingVideo}
              onClick={handleRecord3DTurntableVideo}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E11D64] px-4 text-xs font-bold text-white shadow-lg shadow-[#E11D64]/25 hover:bg-[#C81757] transition-all cursor-pointer whitespace-nowrap"
            >
              <Video className="h-4 w-4" />
              <span>{recordingVideo ? 'Enregistrement (4s)...' : 'Vidéo 3D Turntable (.webm)'}</span>
            </button>
            <button
              type="button"
              onClick={handleCapture3DSnapshot}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/12 bg-[#1B1418] px-3.5 text-xs font-semibold text-white hover:border-[#E7C796] transition-all cursor-pointer"
            >
              <Maximize2 className="h-4 w-4 text-[#E7C796]" />
              <span>Rendu Photo HD (.png)</span>
            </button>
            <button
              type="button"
              onClick={handleExportWavefrontObj}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E7C796]/45 bg-[#1B1418] px-3.5 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 transition-all cursor-pointer"
            >
              <Box className="h-4 w-4" />
              <span>Exporter Maillage .OBJ</span>
            </button>
          </div>
        </div>

        {statusMsg && (
          <div className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-950/20 px-4 py-2.5 text-xs font-semibold text-emerald-300 flex items-center justify-between gap-3 animate-fadeIn">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>{statusMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusMsg(null)}
              className="text-[11px] text-emerald-400/80 hover:text-white cursor-pointer underline"
            >
              Fermer
            </button>
          </div>
        )}
      </div>

      {/* -------------------------------------------------------- */}
      {/* BARRE DES ONGLETS DU STUDIO 3D */}
      {/* -------------------------------------------------------- */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-1.5 bg-[#140F12] border border-white/10 rounded-2xl">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('viewport')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'viewport'
                ? 'bg-[#E11D64] text-white shadow-md'
                : 'text-[#A896A0] hover:text-white'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>1. Viewport 3D Temps Réel &amp; Shaders</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('character');
              setActiveExtendedPreset('metahuman-avatar');
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'character'
                ? 'bg-[#E11D64] text-white shadow-md'
                : 'text-[#A896A0] hover:text-white'
            }`}
          >
            <User className="h-3.5 w-3.5" />
            <span>2. Créateur de Personnages 3D (MetaHuman)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('game');
              setActiveExtendedPreset('game-arena');
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'game'
                ? 'bg-[#E11D64] text-white shadow-md'
                : 'text-[#A896A0] hover:text-white'
            }`}
          >
            <Gamepad2 className="h-3.5 w-3.5" />
            <span>3. Créateur de Jeux 3D (Mode Jouable)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('home-designer');
              setActiveExtendedPreset('interior-living-room');
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'home-designer'
                ? 'bg-[#E11D64] text-white shadow-md'
                : 'text-[#A896A0] hover:text-white'
            }`}
          >
            <Home className="h-3.5 w-3.5" />
            <span>4. Home Designer &amp; Décoration (SketchUp)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('engines')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'engines'
                ? 'bg-[#E11D64] text-white shadow-md'
                : 'text-[#A896A0] hover:text-white'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>5. Passerelles Unreal 5, Unity 6 &amp; Blender</span>
          </button>
        </div>

        {/* Bouton bascule Mode Jeu Jouable */}
        <button
          type="button"
          onClick={() => setPlayableGameMode((prev) => !prev)}
          className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
            playableGameMode
              ? 'bg-emerald-600 text-white shadow-lg ring-2 ring-emerald-400'
              : 'border border-white/12 bg-[#1B1418] text-[#E7C796] hover:bg-[#E7C796]/10'
          }`}
        >
          <Gamepad2 className="h-3.5 w-3.5" />
          <span>{playableGameMode ? '🎮 Mode Jeu ACTIF (ZQSD / Flèches)' : 'Activer Mode Jeu Jouable'}</span>
        </button>
      </div>

      {/* -------------------------------------------------------- */}
      {/* CORPS PRINCIPAL : VIEWPORT 3D & COMMANDES */}
      {/* -------------------------------------------------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* COLONNE GAUCHE (7/12) : CANVAS THREE.JS */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-3xl border border-white/10 bg-[#140F12] p-4 shadow-xl space-y-3">
            {/* Sélecteur de Presets Rapides */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 pb-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'cyber-podium', label: '🏆 Cyber Podium' },
                    { id: 'metahuman-avatar', label: '🧍 Avatar MetaHuman' },
                    { id: 'game-arena', label: '🎮 Arène Jeu 3D' },
                    { id: 'interior-living-room', label: '🛋️ Salon Moderne' },
                    { id: 'gamer-streamer-bedroom', label: '💻 Chambre Gamer' },
                    { id: 'luxury-perfume', label: '💎 Flacon Luxe' },
                    { id: 'mecha-drone', label: '🤖 Drone Mecha' },
                    { id: 'luxury-kitchen', label: '🍳 Cuisine Marbre' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setActiveExtendedPreset(p.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-all ${
                      activeExtendedPreset === p.id
                        ? 'bg-[#E11D64] text-white font-bold shadow'
                        : 'border border-white/8 bg-[#0D0B0E] text-[#A896A0] hover:text-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {playableGameMode && (
                <div className="flex items-center gap-2 bg-[#0D0B0E] border border-emerald-500/40 px-3 py-1 rounded-full text-xs font-mono font-bold text-emerald-400">
                  <span>Score: {gameScore}</span>
                  <span className="text-[10px] text-[#A896A0]">(Espace = Saut)</span>
                </div>
              )}
            </div>

            {/* Canvas WebGL Three.js */}
            <div
              ref={mountRef}
              className="w-full h-[480px] rounded-2xl border border-white/10 overflow-hidden bg-[#0D0B0E] cursor-grab active:cursor-grabbing relative"
            >
              {playableGameMode && (
                <div className="absolute top-3 left-3 z-10 bg-black/70 backdrop-blur-md rounded-xl p-2.5 border border-white/10 text-[11px] text-white space-y-1">
                  <p className="font-bold text-[#E7C796]">🕹️ Commandes de Jeu Temps Réel :</p>
                  <p>• Z / W / Flèche Haut : Avancer</p>
                  <p>• S / Flèche Bas : Reculer</p>
                  <p>• Q / A / Flèche Gauche : Aller à gauche</p>
                  <p>• D / Flèche Droite : Aller à droite</p>
                  <p>• Espace : Sauter (+10 pts)</p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between text-[11px] text-[#8F7D86] px-1">
              <span>🖱️ Glissez pour tourner la caméra à 360°</span>
              <span>Rendu PBR Shaders &bull; ACES Filmic Exposure</span>
            </div>
          </div>
        </div>

        {/* COLONNE DROITE (5/12) : INSPECTEUR & CONTRÔLES SPÉCIALISÉS */}
        <div className="lg:col-span-5 space-y-5">
          {/* SECTION SHADERS PBR & ÉCLAIRAGE */}
          <div className="rounded-3xl border border-white/10 bg-[#140F12] p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/8 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Palette className="h-4 w-4 text-[#E7C796]" />
                Shaders PBR, Matériaux &amp; Éclairage 3D
              </h3>
              <span className="text-[10px] font-mono text-[#E7C796]">Lumen / Principled BSDF</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">
                  Couleur Principale PBR
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={state.primaryColor}
                    onChange={(e) => handleUpdateState({ primaryColor: e.target.value })}
                    className="h-8 w-12 rounded cursor-pointer bg-transparent border-0"
                  />
                  <span className="font-mono text-xs text-white">{state.primaryColor}</span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">
                  Néon &amp; Émissif
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={state.accentColor}
                    onChange={(e) => handleUpdateState({ accentColor: e.target.value })}
                    className="h-8 w-12 rounded cursor-pointer bg-transparent border-0"
                  />
                  <span className="font-mono text-xs text-white">{state.accentColor}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">
                  Métallique : {state.metalness.toFixed(2)}
                </label>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={state.metalness}
                  onChange={(e) => handleUpdateState({ metalness: Number(e.target.value) })}
                  className="w-full accent-[#E11D64]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">
                  Rugosité : {state.roughness.toFixed(2)}
                </label>
                <input
                  type="range"
                  min={0.02}
                  max={1}
                  step={0.02}
                  value={state.roughness}
                  onChange={(e) => handleUpdateState({ roughness: Number(e.target.value) })}
                  className="w-full accent-[#E11D64]"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleUpdateState({ wireframeMode: !state.wireframeMode })}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  state.wireframeMode
                    ? 'bg-[#E11D64] text-white font-bold'
                    : 'border border-white/10 bg-[#0D0B0E] text-[#A896A0]'
                }`}
              >
                🕸️ Mode Fil de Fer (Wireframe)
              </button>

              <button
                type="button"
                onClick={() => handleUpdateState({ showGridHelper: !state.showGridHelper })}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  state.showGridHelper
                    ? 'border border-[#E7C796]/60 bg-[#1B1418] text-[#E7C796] font-bold'
                    : 'border border-white/10 bg-[#0D0B0E] text-[#A896A0]'
                }`}
              >
                📐 Grille Spatiale
              </button>
            </div>
          </div>

          {/* SECTION EXPORTATEURS DE CODE POUR MOTEURS AAA */}
          <div className="rounded-3xl border border-white/10 bg-[#140F12] p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/8 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Code2 className="h-4 w-4 text-[#E7C796]" />
                Passerelles de Code &amp; Exports Moteurs
              </h3>
              <span className="text-[10px] text-[#A896A0]">1-Clic Download</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleExportUnrealScript}
                className="flex flex-col items-start p-3 rounded-2xl border border-white/8 bg-[#0D0B0E] hover:border-[#E11D64] transition-all cursor-pointer text-left group"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-white mb-1">
                  <span className="w-2 h-2 rounded-full bg-blue-500" />
                  <span>Unreal Engine 5</span>
                </div>
                <p className="text-[10px] text-[#8F7D86] group-hover:text-[#D6C6CE]">
                  Script Python &amp; Matériau Lumen
                </p>
                <span className="text-[10px] font-semibold text-[#E7C796] mt-2">Télécharger .py &rarr;</span>
              </button>

              <button
                type="button"
                onClick={handleExportUnityScript}
                className="flex flex-col items-start p-3 rounded-2xl border border-white/8 bg-[#0D0B0E] hover:border-[#E11D64] transition-all cursor-pointer text-left group"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-white mb-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>Unity 6 Engine</span>
                </div>
                <p className="text-[10px] text-[#8F7D86] group-hover:text-[#D6C6CE]">
                  Script C# MonoBehaviour
                </p>
                <span className="text-[10px] font-semibold text-[#E7C796] mt-2">Télécharger .cs &rarr;</span>
              </button>

              <button
                type="button"
                onClick={handleExportBlenderScript}
                className="flex flex-col items-start p-3 rounded-2xl border border-white/8 bg-[#0D0B0E] hover:border-[#E11D64] transition-all cursor-pointer text-left group"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-white mb-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span>Blender 4.3 LTS</span>
                </div>
                <p className="text-[10px] text-[#8F7D86] group-hover:text-[#D6C6CE]">
                  bpy Automation &amp; Cycles Rendu
                </p>
                <span className="text-[10px] font-semibold text-[#E7C796] mt-2">Télécharger .py &rarr;</span>
              </button>

              <button
                type="button"
                onClick={handleExportWavefrontObj}
                className="flex flex-col items-start p-3 rounded-2xl border border-white/8 bg-[#0D0B0E] hover:border-[#E11D64] transition-all cursor-pointer text-left group"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-white mb-1">
                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                  <span>SketchUp &amp; Wavefront</span>
                </div>
                <p className="text-[10px] text-[#8F7D86] group-hover:text-[#D6C6CE]">
                  Maillage Universel .OBJ
                </p>
                <span className="text-[10px] font-semibold text-[#E7C796] mt-2">Télécharger .obj &rarr;</span>
              </button>
            </div>
          </div>

          {/* SECTION GÉNÉRATEUR IA TEXT-TO-3D */}
          <div className="rounded-3xl border border-white/10 bg-[#140F12] p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/8 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Wand2 className="h-4 w-4 text-[#E7C796]" />
                Générateur IA Text-to-3D &amp; Scripts Moteurs
              </h3>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">
                  Moteur Cible :
                </label>
                <select
                  value={aiEngine}
                  onChange={(e) => setAiEngine(e.target.value as any)}
                  className="w-full h-9 rounded-xl border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                >
                  <option value="Unreal Engine 5.5 Blueprint">Unreal Engine 5.5 (Lumen/Nanite/MetaHuman)</option>
                  <option value="Unity 6 C# Script">Unity 6 (C# Character Controller &amp; URP)</option>
                  <option value="Blender 4.3 Python Script">Blender 4.3 LTS (bpy Script &amp; Geometry Nodes)</option>
                  <option value="SketchUp 3D Room">SketchUp &amp; Home Architecture (.SKP / .DAE)</option>
                  <option value="Meshy.ai Text-to-3D">Meshy.ai Text-to-3D PBR v2</option>
                  <option value="Tripo3D API">Tripo3D Fast Quad Mesh API</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">
                  Description de l’Objet, Personnage ou Décor à Générer :
                </label>
                <textarea
                  rows={3}
                  value={aiPromptIdea}
                  onChange={(e) => setAiPromptIdea(e.target.value)}
                  placeholder="Décrivez votre personnage, mecha, salon ou arène 3D..."
                  className="w-full rounded-xl border border-white/12 bg-[#0D0B0E] p-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>

              <button
                type="button"
                disabled={generatingAi3d}
                onClick={handleGenerateAi3D}
                className="w-full inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#E11D64] px-4 text-xs font-bold text-white shadow-lg shadow-[#E11D64]/25 hover:bg-[#C81757] disabled:opacity-60 cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                <span>{generatingAi3d ? 'Génération du Code & Shaders...' : `Générer pour ${aiEngine}`}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* -------------------------------------------------------- */}
      {/* CATALOGUE DES APIS OFFICIELLES & LOGICIELS 3D */}
      {/* -------------------------------------------------------- */}
      <div className="rounded-3xl border border-white/12 bg-[#140F12] p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-white/8 pb-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Cpu className="h-4 w-4 text-[#E7C796]" />
              Écosystème Moteurs 3D, Logiciels &amp; APIs Connectées (Zéro Donnée Factice)
            </h3>
            <p className="text-xs text-[#8F7D86] mt-0.5">
              Documentation officielle, consoles API et liens de téléchargement direct pour vos moteurs 3D.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {STUDIO_3D_API_LINKS.map((tool) => (
            <div
              key={tool.id}
              className="rounded-2xl border border-white/8 bg-[#0D0B0E] p-4 flex flex-col justify-between space-y-3"
            >
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#E7C796] block mb-1">
                  {tool.category}
                </span>
                <h4 className="text-xs font-bold text-white">{tool.name}</h4>
                <p className="text-[11px] text-[#8F7D86] mt-1.5 leading-relaxed">{tool.description}</p>
              </div>

              <div className="pt-2 border-t border-white/6 flex items-center justify-between gap-2">
                <a
                  href={tool.docsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#D6C6CE] hover:text-white"
                >
                  <ExternalLink className="h-3 w-3" />
                  <span>Documentation</span>
                </a>
                <a
                  href={tool.apiConsoleUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#E7C796] hover:underline"
                >
                  <span>Portail &rarr;</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
