import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Box,
  Briefcase,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  Coins,
  Crown,
  Eye,
  Film,
  Flame,
  Gamepad2,
  Globe,
  GraduationCap,
  Hammer,
  Headphones,
  Layers,
  Megaphone,
  Palette,
  Play,
  RotateCcw,
  ShoppingBag,
  Sliders,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  Volume2,
  Wand2,
  Zap,
} from 'lucide-react';
import {
  AdFormat,
  AdPacing,
  AdThemeId,
  BusinessCategoryProfile,
  CampaignProject,
} from '../types/campaign';

interface StepCategorySelectionProps {
  project: CampaignProject;
  onSelectCategory: (profile: BusinessCategoryProfile) => void;
  onSkip: () => void;
}

// -------------------------------------------------------------
// 1. STYLE VIBES (ADN CRÉATIF & TON DE VOIX)
// -------------------------------------------------------------
export interface StyleVibeOption {
  id: string;
  label: string;
  badge: string;
  desc: string;
  hookFormula: string;
  toneAdjectives: string;
  recommendedTheme: AdThemeId;
  accentColor: string;
  voiceStyle: string;
  sampleHook: string;
  sampleCta: string;
}

export const STYLE_VIBES: StyleVibeOption[] = [
  {
    id: 'cod_hard_selling',
    label: 'Hard Selling & Urgence COD',
    badge: 'Conversion Aiguë · Vente Flash',
    desc: 'Offre coup de poing, compte à rebours, stock limité, livraison gratuite et paiement à la livraison sécurisé.',
    hookFormula: 'Arrêtez tout ! Offre flash -50% aujourd’hui seulement sur le [Produit]',
    toneAdjectives: 'Percutant, ultra-urgent, direct, orienté bénéfice immédiat et réassurance',
    recommendedTheme: 'noir-rose',
    accentColor: '#E11D64',
    voiceStyle: 'Voix dynamique et persuasive (High-Energy Direct Response)',
    sampleHook: '🚨 Ne commandez rien avant d’avoir vu cette offre exclusive ! Stock presque épuisé.',
    sampleCta: '👉 Cliquez sur WhatsApp ci-dessous : Paiement à la livraison + Livraison 24h offerte !',
  },
  {
    id: 'quiet_luxury',
    label: 'Quiet Luxury & Élégance Feutrée',
    badge: 'Luxe · Épuré · Cinématographique',
    desc: 'Cadrages soignés, typographie dorée ou blanche minimaliste, silence maîtrisé et valorisation du prestige.',
    hookFormula: 'Quand l’excellence rencontre la simplicité : découvrez la nouvelle collection',
    toneAdjectives: 'Raffiné, intemporel, posé, confidentiel, statut social et esthétique pure',
    recommendedTheme: 'champagne',
    accentColor: '#E7C796',
    voiceStyle: 'Voix feutrée, calme, chaleureuse et articulée (Cinematic Storyteller)',
    sampleHook: 'Certaines créations n’ont pas besoin d’en faire trop pour captiver les regards.',
    sampleCta: 'Découvrez la pièce signature en édition limitée. Lien exclusif en bio.',
  },
  {
    id: 'viral_genz',
    label: 'Viral Gen-Z & TikTok Brainrot',
    badge: 'TikTok · 0.8s Cuts · Hyper-Énergie',
    desc: 'Rythme effréné, sound effects percutants, sous-titres animés néon, hooks 0-2s et memes tendance.',
    hookFormula: 'POV : Tu as découvert le hack que personne ne voulait te révéler...',
    toneAdjectives: 'Hyper-énergique, familier, drôle, rythmé, captivant et sans aucun temps mort',
    recommendedTheme: 'noir-rose',
    accentColor: '#EC4899',
    voiceStyle: 'Voix jeune, rythmée, enthousiaste et très expressive (TikTok Trendsetter)',
    sampleHook: 'Attends... personne ne m’avait prévenu que ce truc existait vraiment ? 😱',
    sampleCta: 'Like et commente ton avis ! Dispo au lien dans la bio avant rupture totale.',
  },
  {
    id: 'b2b_authority',
    label: 'Expert & Autorité B2B / SaaS',
    badge: 'ROAS · Données Chiffrées · Confiance',
    desc: 'Études de cas concrètes, métriques vérifiées, infographies claires et positionnement en leader de marché.',
    hookFormula: 'Comment cette méthode a permis de générer +145% de chiffre d’affaires en 30 jours',
    toneAdjectives: 'Professionnel, analytique, rassurant, mesuré, orienté retour sur investissement',
    recommendedTheme: 'cobalt-tech',
    accentColor: '#3B82F6',
    voiceStyle: 'Voix d’expert calme, autoritaire et pédagogique (Executive Consultant)',
    sampleHook: 'Voici l’audit qui a permis de transformer un tunnel de vente stagnant en machine à leads.',
    sampleCta: 'Réservez votre session stratégique de 20 minutes avec nos directeurs de compte.',
  },
  {
    id: 'cinematic_story',
    label: 'Storytelling Émotionnel Ciné',
    badge: 'Immersion · Tension · Récit',
    desc: 'Structure narrative captivante (défi initial, chute, déclic salvateur et triomphe éclatant).',
    hookFormula: 'Il y a 6 mois, tout semblait perdu... jusqu’au jour où tout a basculé.',
    toneAdjectives: 'Émouvant, immersif, sincère, captivant, héroïque et inspirant',
    recommendedTheme: 'champagne',
    accentColor: '#F59E0B',
    voiceStyle: 'Voix grave, narrative, posée et chargée d’émotion (Documentary Narrator)',
    sampleHook: 'On nous disait que c’était impossible. Voici ce qui s’est réellement passé.',
    sampleCta: 'Rejoignez l’aventure et découvrez toute l’histoire derrière le projet.',
  },
  {
    id: 'cyberpunk_gamer',
    label: 'Cyberpunk & Gaming Hardcore',
    badge: 'Twitch/Kick · Glitch · Néon',
    desc: 'Esthétique cyberpunk, glitch art, beats synthwave puissants, montages frags et réactivité maximale.',
    hookFormula: 'Le play le plus insane du stream : même le chat n’en croyait pas ses yeux !',
    toneAdjectives: 'Électrique, compétitif, gaming, immersif, spectaculaire et punchy',
    recommendedTheme: 'cobalt-tech',
    accentColor: '#06B6D4',
    voiceStyle: 'Voix radio gamer, dynamique, punchlineuse et rythmée (Esports Caster)',
    sampleHook: '1v4 en clutch avec 1 HP restant... regardez la fin pour comprendre la folie !',
    sampleCta: 'Rejoins le serveur Discord et viens voir les prochains lives en direct !',
  },
  {
    id: 'humorous_meme',
    label: 'Humoristique & Satirique',
    badge: 'Divertissement · Second Degré',
    desc: 'Scènes de la vie courante, autodérision, situations exagérées et forte viralité par le rire.',
    hookFormula: 'Moi quand j’ai essayé d’économiser vs quand j’ai vu ce produit...',
    toneAdjectives: 'Drôle, accessible, léger, complice, relatable et décalé',
    recommendedTheme: 'minimal-light',
    accentColor: '#10B981',
    voiceStyle: 'Voix chaleureuse, expressive, souriante et spontanée (Comedy Creator)',
    sampleHook: 'On est d’accord qu’on a tous déjà vécu ce moment gênant au moins une fois ? 😂',
    sampleCta: 'Envoie ça à un ami qui a désespérément besoin de ce conseil !',
  },
];

// -------------------------------------------------------------
// 2. AUDIENCE CIBLES & MARCHÉS
// -------------------------------------------------------------
export interface TargetAudienceOption {
  id: string;
  label: string;
  flag: string;
  region: string;
  desc: string;
  defaultLanguage: 'darija' | 'french' | 'english' | 'bilingual';
  currency: string;
  paymentMode: string;
}

export const TARGET_AUDIENCES: TargetAudienceOption[] = [
  {
    id: 'maghreb_cod',
    label: 'Maroc & Maghreb (COD)',
    flag: '🇲🇦',
    region: 'Maroc · Algérie · Tunisie',
    desc: 'Paiement à la livraison en espèces, contact WhatsApp direct, Darija marocaine et français local.',
    defaultLanguage: 'darija',
    currency: 'MAD / DZD',
    paymentMode: 'Paiement à la livraison (Cash on Delivery) + WhatsApp',
  },
  {
    id: 'france_europe',
    label: 'France & Europe (B2C/B2B)',
    flag: '🇫🇷',
    region: 'France · Belgique · Suisse',
    desc: 'Paiement CB / Apple Pay, livraison Colissimo / Mondial Relay, français impeccable et confiance RGPD.',
    defaultLanguage: 'french',
    currency: 'EUR (€)',
    paymentMode: 'Carte Bancaire / Stripe / Apple Pay',
  },
  {
    id: 'us_global',
    label: 'US & International (Scale)',
    flag: '🇺🇸',
    region: 'États-Unis · UK · Global',
    desc: 'E-commerce Shopify mondial, créatives en anglais natif, fast shipping et tunnels d’upsell 1-click.',
    defaultLanguage: 'english',
    currency: 'USD ($)',
    paymentMode: 'Shopify Checkout / PayPal / Stripe',
  },
  {
    id: 'gcc_gulf',
    label: 'Pays du Golfe & GCC',
    flag: '🇦🇪',
    region: 'Émirats (Dubaï) · Arabie Saoudite · Qatar',
    desc: 'Panier moyen très élevé (High AOV), luxe, arabe khaliji soigné et livraison VIP premium.',
    defaultLanguage: 'bilingual',
    currency: 'AED / SAR',
    paymentMode: 'Tabby / Tamara (4x) / Cartes VIP',
  },
];

// -------------------------------------------------------------
// 3. ARCHETYPES MÉTIERS COMPLETS (15 PROFILS)
// -------------------------------------------------------------
export interface ExtendedBusinessCategory extends BusinessCategoryProfile {
  desc: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  defaultVibeId: string;
  defaultAudienceId: string;
  idealPacing: AdPacing;
}

export const BUSINESS_CATEGORIES: ExtendedBusinessCategory[] = [
  {
    key: 'ecommerce',
    title: 'E-Commerce & COD Maghreb / Global',
    badge: 'COD · Boutique · Ventes Immédiates',
    desc: 'Produits gagnants, packs promo 1+1=3, vidéos démos avant/après, conversion WhatsApp direct et paiement à la livraison.',
    objective: 'Déclencher un maximum de commandes immédiates (Site & WhatsApp COD)',
    marketingTone: 'Persuasif, démonstratif, bénéfices concrets, urgence et livraison 24/48h',
    recommendedFormat: '9:16',
    recommendedTheme: 'noir-rose',
    recommendedPlatforms: ['TikTok', 'Instagram Reels', 'Facebook Reels', 'WhatsApp Business', 'Snapchat'],
    hookTemplates: [
      'Arrêtez de gaspiller votre argent : découvrez la solution validée par 10 000 clients.',
      'Offre flash aujourd’hui seulement : payez uniquement à la réception chez vous !',
      'Pourquoi tout le monde s’arrache ce produit cette semaine ? Démo en direct.',
    ],
    copilotDirective:
      'Adapte tout le studio pour un E-Commerçant COD : focalise sur le problème douloureux résolu en 3 secondes, l’offre irrésistible, la preuve sociale et le bouton WhatsApp direct.',
    crmFocus: 'Commandes en attente de confirmation, relances paniers abandonnés et suivi colis',
    icon: ShoppingBag,
    color: '#E11D64',
    defaultVibeId: 'cod_hard_selling',
    defaultAudienceId: 'maghreb_cod',
    idealPacing: 'fast',
  },
  {
    key: 'streamer',
    title: 'Streamer, Gamer & Live Creator',
    badge: 'Twitch/Kick · Clips · Highlights',
    desc: 'Clips Twitch / Kick / YouTube Gaming, annonces de lives, montages rythmés 9:16 & 16:9, overlays animés et RTMP.',
    objective: 'Exploser les vues Shorts/TikTok pour remplir les lives Twitch et Kick',
    marketingTone: 'Énergique, gaming, communautaire, réactions drôles et montage percutant',
    recommendedFormat: '9:16',
    recommendedTheme: 'cobalt-tech',
    recommendedPlatforms: ['Twitch', 'Kick', 'TikTok', 'YouTube Shorts', 'Discord'],
    hookTemplates: [
      'Le moment le plus fou du live à ne surtout pas rater ! Regardez le chat !',
      '1v4 impossible en clutch final : ma réaction en direct est collector !',
      'Ce soir à 21h : gros live événement avec tournoi et récompenses pour le chat !',
    ],
    copilotDirective:
      'Adapte tout pour un Streamer : privilégie les cuts highlights à la milliseconde, les sous-titres animés néon, les sound effects gaming et les liens vers le stream.',
    crmFocus: 'Sponsors gaming, marques de hardware, modérateurs et abonnés VIP',
    icon: Gamepad2,
    color: '#3B82F6',
    defaultVibeId: 'cyberpunk_gamer',
    defaultAudienceId: 'france_europe',
    idealPacing: 'fast',
  },
  {
    key: 'marketer',
    title: 'Marketer, Media Buyer & Growth',
    badge: 'ROAS · Ads Scaling · Funnels',
    desc: 'Créatives Meta Ads, TikTok Ads, UGC performance, A/B testing hooks 0-3s, funnels de conversion et reporting ROAS.',
    objective: 'Maximiser le CTR, le ROAS et le volume de prospects qualifiés',
    marketingTone: 'Direct-response, orienté métriques, preuves chiffrées et appels à l’action clairs',
    recommendedFormat: '9:16',
    recommendedTheme: 'noir-rose',
    recommendedPlatforms: ['Meta Ads (FB/IG)', 'TikTok Ads', 'YouTube Ads', 'Google Sheets'],
    hookTemplates: [
      'Arrêtez de brûler votre budget pub : voici l’angle créatif qui convertit à 4.8x ROAS.',
      '3 erreurs fatales qui tuent la rétention de vos vidéos publicitaires dès la 2e seconde.',
      'Comment scaler vos campagnes à 500€/jour sans voir votre CPA exploser.',
    ],
    copilotDirective:
      'Adapte tout pour un Media Buyer : applique les frameworks AIDA/PAS, génère des variantes de hooks A/B et optimise pour un taux de clic et conversion maximum.',
    crmFocus: 'Clients agence, budgets publicitaires gérés et rapports de rentabilité',
    icon: TrendingUp,
    color: '#F43F5E',
    defaultVibeId: 'cod_hard_selling',
    defaultAudienceId: 'france_europe',
    idealPacing: 'fast',
  },
  {
    key: 'model',
    title: 'Model, Mannequin & Luxe Influencer',
    badge: 'Éditorial · Lookbook · Prestige',
    desc: 'Reels lookbook 9:16 & 4:5, shootings mode/beauté, direction artistique cinématique, media kits et collabs marques.',
    objective: 'Développer son image de marque premium et signer des partenariats prestigieux',
    marketingTone: 'Élégant, éditorial, aspirationnel, feutré et esthétique haute couture',
    recommendedFormat: '4:5',
    recommendedTheme: 'champagne',
    recommendedPlatforms: ['Instagram Reels', 'Instagram Feed 4:5', 'TikTok', 'Pinterest'],
    hookTemplates: [
      'Get Ready With Me : shooting exclusif et coulisses d’une collection capsule.',
      '3 façons de styliser une pièce signature avec une élégance intemporelle.',
      'Behind the scenes : la lumière parfaite pour un rendu digne des magazines.',
    ],
    copilotDirective:
      'Adapte le studio pour le profil Luxe & Mode : privilégie les formats 4:5 et 9:16, typographies dorées et fines, transitions fluides et textes soignés.',
    crmFocus: 'Agences de mannequins, marques de luxe, contrats d’image et plannings shootings',
    icon: Star,
    color: '#D97706',
    defaultVibeId: 'quiet_luxury',
    defaultAudienceId: 'france_europe',
    idealPacing: 'extended',
  },
  {
    key: 'beauty',
    title: 'Beauté, Skincare & Cosmétique',
    badge: 'Avant/Après · Soin · Bien-Être',
    desc: 'Parfums, cosmétiques, instituts, skincare, rituels bien-être, résultats visibles et réservations.',
    objective: 'Générer des ventes de gammes de soins et remplir l’agenda de rendez-vous',
    marketingTone: 'Sensoriel, rassurant, éclatant, axé bienfaits visibles et confiance en soi',
    recommendedFormat: '9:16',
    recommendedTheme: 'champagne',
    recommendedPlatforms: ['Instagram Reels', 'TikTok', 'WhatsApp', 'Facebook'],
    hookTemplates: [
      'Le secret d’un teint lumineux dès la première application : regardez le résultat.',
      'Avant / Après spectaculaire en 15 minutes chrono : sans filtre ni retouche.',
      'Ne commettez plus cette erreur classique dans votre routine de soin quotidienne.',
    ],
    copilotDirective:
      'Adapte tout pour la Beauté : plans serrés sur les textures, arguments bien-être, preuves avant/après authentiques et réservation WhatsApp.',
    crmFocus: 'Clientes régulières, abonnements cures et relances soins saisonniers',
    icon: Sparkles,
    color: '#C084FC',
    defaultVibeId: 'quiet_luxury',
    defaultAudienceId: 'maghreb_cod',
    idealPacing: 'full',
  },
  {
    key: 'realestate',
    title: 'Immobilier de Prestige & Architecture',
    badge: 'Visites Villas · Luxe · Mandats',
    desc: 'Visites guidées de biens d’exception, plans drones cinématiques 16:9 & 9:16, captation d’acquéreurs qualifiés.',
    objective: 'Générer des visites d’acheteurs sérieux et des mandats exclusifs',
    marketingTone: 'Prestigieux, précis, digne de confiance, valorisant l’architecture et l’emplacement',
    recommendedFormat: '16:9',
    recommendedTheme: 'champagne',
    recommendedPlatforms: ['YouTube', 'Instagram Reels', 'LinkedIn', 'WhatsApp'],
    hookTemplates: [
      'Visite privée : découvrez cette villa d’architecte avec vue panoramique imprenable.',
      'Ne signez aucun achat immobilier avant d’avoir vérifié ces 3 points cruciaux.',
      'Rare sur le marché : une propriété d’exception disponible en exclusivité.',
    ],
    copilotDirective:
      'Adapte le studio pour l’Immobilier : cadrages amples, mention soignée des surfaces et atouts du quartier, propositions de prestige et contacts directs.',
    crmFocus: 'Acquéreurs à fort patrimoine, propriétaires vendeurs et visites programmées',
    icon: Building2,
    color: '#10B981',
    defaultVibeId: 'quiet_luxury',
    defaultAudienceId: 'france_europe',
    idealPacing: 'extended',
  },
  {
    key: 'b2b',
    title: 'Services B2B, SaaS & Agences',
    badge: 'Leads Qualifiés · Consulting · ROI',
    desc: 'Logiciels SaaS, agences marketing, consulting stratégique, études de cas et génération d’appels découverte qualifiés.',
    objective: 'Décrocher des rendez-vous avec des décideurs et signer des contrats récurrents',
    marketingTone: 'Expert, méthodique, structuré, axé sur les résultats chiffrés et l’efficacité',
    recommendedFormat: '16:9',
    recommendedTheme: 'cobalt-tech',
    recommendedPlatforms: ['LinkedIn', 'YouTube', 'Google Docs', 'Google Sheets'],
    hookTemplates: [
      'Comment les entreprises à forte croissance automatisent 80% de leurs opérations.',
      'Étude de cas : comment nous avons réduit les coûts d’acquisition de 42% en 60 jours.',
      'Votre processus actuel vous fait perdre des opportunités : voici le système éprouvé.',
    ],
    copilotDirective:
      'Adapte tout pour le B2B : argumentaire rationnel, preuves ROI, propositions formelles en .docx et synchronisation pipeline CRM.',
    crmFocus: 'Comptes entreprises clés, décideurs (CEO/CMO) et contrats annuels',
    icon: Briefcase,
    color: '#6366F1',
    defaultVibeId: 'b2b_authority',
    defaultAudienceId: 'france_europe',
    idealPacing: 'full',
  },
  {
    key: 'creator',
    title: 'YouTuber, Réacteur & Storyteller',
    badge: 'YouTube 16:9 · Shorts · Rétention',
    desc: 'Vidéos longues 16:9, podcasts, formats réaction, découpage auto en Shorts/Reels et miniatures accrocheuses.',
    objective: 'Exploser le temps de visionnage (Watch Time), fidéliser et développer les sponsors',
    marketingTone: 'Captivant, suspense, storytelling immersif et interaction forte avec l’audience',
    recommendedFormat: '16:9',
    recommendedTheme: 'noir-rose',
    recommendedPlatforms: ['YouTube', 'YouTube Shorts', 'TikTok', 'X (Twitter)'],
    hookTemplates: [
      'J’ai infiltré ce milieu pendant 30 jours... ce que j’ai découvert dépasse tout ce qu’on croit.',
      'Personne n’ose aborder la face cachée de ce sujet. Aujourd’hui, on dit tout.',
      'Voici pourquoi 99% des créateurs font fausse route dès le départ.',
    ],
    copilotDirective:
      'Adapte le studio pour un Créateur YouTube : structure classique Accroche-Intrigue-Révélation, chapitrage automatique et export multi-formats.',
    crmFocus: 'Partenariats sponsors, marques collaboratrices et invités d’émissions',
    icon: Camera,
    color: '#F59E0B',
    defaultVibeId: 'cinematic_story',
    defaultAudienceId: 'france_europe',
    idealPacing: 'full',
  },
  {
    key: 'food',
    title: 'Restauration, Food & Commerce Local',
    badge: 'Local · Gourmandise · Drive',
    desc: 'Restaurants, dark kitchens, cafés, plats signatures, vidéos alléchantes et commandes en livraison express.',
    objective: 'Remplir les tables du restaurant et multiplier les commandes en livraison',
    marketingTone: 'Gourmand, chaleureux, irrésistible, géolocalisé et appel immédiat à goûter',
    recommendedFormat: '9:16',
    recommendedTheme: 'noir-rose',
    recommendedPlatforms: ['Instagram Reels', 'TikTok', 'Facebook Local', 'WhatsApp'],
    hookTemplates: [
      'Le nouveau spot gourmand dont tout le quartier parle en ce moment !',
      'Regardez la préparation de notre burger signature avec fromage fondu minute.',
      'Offre spéciale ce soir : 1 menu complet acheté = dessert artisanal offert !',
    ],
    copilotDirective:
      'Adapte tout pour la Restauration : gros plans alléchants sur les plats, sonorités ASMR gourmandes, adresse bien en évidence et lien de commande rapide.',
    crmFocus: 'Clients fidèles, réservations de groupe et livraisons récurrentes',
    icon: ChefHat,
    color: '#EF4444',
    defaultVibeId: 'cod_hard_selling',
    defaultAudienceId: 'france_europe',
    idealPacing: 'fast',
  },
  {
    key: 'education',
    title: 'Infoproduits, Coaching & Académie',
    badge: 'Formations · Masterclass · Éveil',
    desc: 'Formations en ligne, coaching individuel, programmes d’accompagnement, webinaires et masterclasses.',
    objective: 'Remplir les événements en ligne et vendre les programmes de transformation',
    marketingTone: 'Pédagogique, inspirant, structuré, bienveillant et orienté résultats concrets',
    recommendedFormat: '16:9',
    recommendedTheme: 'cobalt-tech',
    recommendedPlatforms: ['YouTube', 'Instagram Reels', 'TikTok', 'Telegram'],
    hookTemplates: [
      'La méthode pas à pas pour maîtriser cette compétence même en partant de zéro.',
      'Arrêtez d’apprendre dans le désordre : voici la feuille de route exacte en 4 étapes.',
      'Masterclass exclusive : découvrez comment nos élèves ont atteint leurs premiers résultats.',
    ],
    copilotDirective:
      'Adapte tout pour l’Éducation : discours de valeur ajoutée gratuite, clarté pédagogique, preuves de transformation d’élèves et appel vers l’inscription.',
    crmFocus: 'Inscrits aux webinaires, participants aux sessions de coaching et anciens élèves',
    icon: GraduationCap,
    color: '#06B6D4',
    defaultVibeId: 'b2b_authority',
    defaultAudienceId: 'france_europe',
    idealPacing: 'full',
  },
  {
    key: 'finance',
    title: 'Trader, Finance & Crypto SMC',
    badge: 'Graphiques · Signaux Quant · SMC',
    desc: 'Analyses techniques de marché, chandeliers japonais, stratégies Smart Money Concepts (SMC) et trading discipliné.',
    objective: 'Partager des analyses de marché précises et attirer des membres dans son club privé',
    marketingTone: 'Analytique, rigoureux, sans promesses faciles, axé sur la gestion du risque et le calcul',
    recommendedFormat: '16:9',
    recommendedTheme: 'cobalt-tech',
    recommendedPlatforms: ['YouTube', 'Telegram', 'X (Twitter)', 'TradingView'],
    hookTemplates: [
      'Analyse de la cassure de structure SMC sur Bitcoin avant la prochaine annonce macro.',
      'La seule stratégie de gestion de risque qui protège réellement votre capital.',
      'Voici pourquoi la plupart des débutants se font liquider sur ces niveaux clés.',
    ],
    copilotDirective:
      'Adapte tout pour la Finance : graphiques nets, termes précis (Order Block, Fair Value Gap, Liquidity Sweep), avertissement sur les risques et sobriété.',
    crmFocus: 'Membres du canal privé, abonnements premium et alertes en temps réel',
    icon: Coins,
    color: '#10B981',
    defaultVibeId: 'b2b_authority',
    defaultAudienceId: 'france_europe',
    idealPacing: 'full',
  },
  {
    key: 'studio3d',
    title: 'Artiste 3D, VFX & Motion Design',
    badge: 'Three.js · Rendu 3D · Spatiale',
    desc: 'Animations 3D de produits, rendus réalistes Three.js / Blender, scènes immersives et portfolios interactifs.',
    objective: 'Sublimer des lancements de produits avec des visuels 3D époustouflants',
    marketingTone: 'Visuel, avant-gardiste, technique, cinématographique et impressionnant',
    recommendedFormat: '9:16',
    recommendedTheme: 'cobalt-tech',
    recommendedPlatforms: ['Instagram Reels', 'TikTok', 'Behance', 'LinkedIn'],
    hookTemplates: [
      'Découvrez le rendu 3D interactif du nouveau produit : chaque détail a été sculpté.',
      'Behind the scenes : comment cette animation 3D a été créée de zéro en 48h.',
      'Le futur de la présentation produit : quand la 3D remplace complètement la photo classique.',
    ],
    copilotDirective:
      'Adapte tout pour la Création 3D : valorise les textures PBR, les éclairages studio réalistes, les rotations d’objets et les exports haute fidélité.',
    crmFocus: 'Marques clientes pour animations produits, agences publicitaires et directeurs artistiques',
    icon: Box,
    color: '#8B5CF6',
    defaultVibeId: 'cyberpunk_gamer',
    defaultAudienceId: 'france_europe',
    idealPacing: 'full',
  },
  {
    key: 'callcenter',
    title: 'Call Center, Closing & Téléphonie IA',
    badge: 'Téléphonie · Scripts d’Appels · Closing',
    desc: 'Agents vocaux multilingues, qualification de prospects par téléphone, gestion des objections et closing de ventes.',
    objective: 'Qualifier instantanément chaque lead entrant et convertir en vente confirmée',
    marketingTone: 'Chaleureux, rassurant, à l’écoute, structuré et orienté prise de décision immédiate',
    recommendedFormat: '9:16',
    recommendedTheme: 'cobalt-tech',
    recommendedPlatforms: ['WhatsApp Business', 'Téléphone', 'CRM Hub', 'Google Sheets'],
    hookTemplates: [
      'Bonjour ! Je vous appelle suite à votre demande d’information pour votre projet.',
      'Une réponse à vos questions en 2 minutes chrono avec notre spécialiste dédié.',
      'Votre commande est prête pour validation : vérifions ensemble vos coordonnées.',
    ],
    copilotDirective:
      'Adapte tout pour le Call Center : traitement fluide des objections courantes, discours chaleureux, reformulation et confirmation immédiate des commandes.',
    crmFocus: 'Appels programmés, leads chauds, enregistrements d’appels et statuts de livraison',
    icon: Headphones,
    color: '#0284C7',
    defaultVibeId: 'b2b_authority',
    defaultAudienceId: 'maghreb_cod',
    idealPacing: 'full',
  },
  {
    key: 'artisan',
    title: 'Artisan, Bâtiment & Travaux Locaux',
    badge: 'Chantiers · Savoir-Faire · Devis',
    desc: 'Rénovations, artisans, menuiserie, plomberie, électricité, chantiers avant/après et devis rapides sous 24h.',
    objective: 'Inspirer une confiance totale et générer des demandes de devis sur sa zone géographique',
    marketingTone: 'Honnête, robuste, transparent sur les tarifs, fier du travail bien fait et réactif',
    recommendedFormat: '9:16',
    recommendedTheme: 'champagne',
    recommendedPlatforms: ['Facebook Local', 'Instagram Reels', 'WhatsApp', 'Google Maps'],
    hookTemplates: [
      'Transformation complète de ce chantier en 3 jours : découvrez le résultat final.',
      'Ne choisissez pas votre artisan au hasard : voici ce qu’il faut impérativement vérifier.',
      'Intervention rapide et devis gratuit sous 24h dans toute la région.',
    ],
    copilotDirective:
      'Adapte tout pour l’Artisanat : mise en avant de la qualité des finitions, transparence des devis, proximité géographique et contact simple par téléphone ou WhatsApp.',
    crmFocus: 'Devis envoyés, visites sur chantier, chantiers en cours et factures clients',
    icon: Hammer,
    color: '#D97706',
    defaultVibeId: 'cod_hard_selling',
    defaultAudienceId: 'france_europe',
    idealPacing: 'full',
  },
];

// -------------------------------------------------------------
// COMPOSANT MAÎTRE
// -------------------------------------------------------------
export function StepCategorySelection({
  project,
  onSelectCategory,
  onSkip,
}: StepCategorySelectionProps) {
  // Navigation interne de catégorisation
  const [activeStepTab, setActiveStepTab] = useState<'profile' | 'vibe' | 'audience' | 'preview'>('profile');

  // État local de la sélection
  const [selectedCategoryKey, setSelectedCategoryKey] = useState<string>(
    project.businessProfile?.key || 'ecommerce'
  );
  const [selectedVibeId, setSelectedVibeId] = useState<string>(
    project.businessProfile?.styleVibe || 'cod_hard_selling'
  );
  const [selectedAudienceId, setSelectedAudienceId] = useState<string>(
    project.businessProfile?.targetAudience || 'maghreb_cod'
  );
  const [selectedPacing, setSelectedPacing] = useState<AdPacing>(
    project.businessProfile?.editingPacing || project.pacing || 'fast'
  );
  const [selectedFormat, setSelectedFormat] = useState<AdFormat>(
    project.businessProfile?.recommendedFormat || project.format || '9:16'
  );
  const [automationLevel, setAutomationLevel] = useState<'auto' | 'hybrid' | 'pro'>(
    project.businessProfile?.automationLevel || 'auto'
  );

  // Recherche & filtres
  const [searchQuery, setSearchQuery] = useState('');
  const [aiAssistantInput, setAiAssistantInput] = useState('');
  const [aiDiagnosticNotice, setAiDiagnosticNotice] = useState<string | null>(null);

  // Formulaire personnalisé
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customObjective, setCustomObjective] = useState('');
  const [customTone, setCustomTone] = useState('Persuasif, chaleureux et orienté conversion rapide');

  // Trouver l'archétype sélectionné
  const currentCategory = useMemo(() => {
    return BUSINESS_CATEGORIES.find((c) => c.key === selectedCategoryKey) || BUSINESS_CATEGORIES[0];
  }, [selectedCategoryKey]);

  // Trouver le vibe sélectionné
  const currentVibe = useMemo(() => {
    return STYLE_VIBES.find((v) => v.id === selectedVibeId) || STYLE_VIBES[0];
  }, [selectedVibeId]);

  // Trouver l'audience sélectionnée
  const currentAudience = useMemo(() => {
    return TARGET_AUDIENCES.find((a) => a.id === selectedAudienceId) || TARGET_AUDIENCES[0];
  }, [selectedAudienceId]);

  // Filtrer les catégories
  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return BUSINESS_CATEGORIES;
    const q = searchQuery.toLowerCase();
    return BUSINESS_CATEGORIES.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.badge.toLowerCase().includes(q) ||
        c.desc.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  // Quand on clique sur une catégorie, on pré-configure le vibe et l'audience par défaut
  const handleSelectArchetype = (cat: ExtendedBusinessCategory) => {
    setSelectedCategoryKey(cat.key);
    setSelectedVibeId(cat.defaultVibeId);
    setSelectedAudienceId(cat.defaultAudienceId);
    setSelectedPacing(cat.idealPacing);
    setSelectedFormat(cat.recommendedFormat);
  };

  // Diagnostic IA intelligent (analyse l'activité et configure instantanément)
  const handleRunAiDiagnostic = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = (aiAssistantInput || project.name || '').toLowerCase();
    if (!query) return;

    let matchedCat = BUSINESS_CATEGORIES[0]; // fallback
    let matchedVibe = STYLE_VIBES[0];
    let matchedAudience = TARGET_AUDIENCES[0];

    if (query.includes('stream') || query.includes('twitch') || query.includes('kick') || query.includes('game') || query.includes('jeu')) {
      matchedCat = BUSINESS_CATEGORIES.find((c) => c.key === 'streamer')!;
      matchedVibe = STYLE_VIBES.find((v) => v.id === 'cyberpunk_gamer')!;
      matchedAudience = TARGET_AUDIENCES.find((a) => a.id === 'france_europe')!;
    } else if (query.includes('luxe') || query.includes('mode') || query.includes('mannequin') || query.includes('bijou')) {
      matchedCat = BUSINESS_CATEGORIES.find((c) => c.key === 'model')!;
      matchedVibe = STYLE_VIBES.find((v) => v.id === 'quiet_luxury')!;
      matchedAudience = TARGET_AUDIENCES.find((a) => a.id === 'france_europe')!;
    } else if (query.includes('immo') || query.includes('villa') || query.includes('appartement') || query.includes('maison')) {
      matchedCat = BUSINESS_CATEGORIES.find((c) => c.key === 'realestate')!;
      matchedVibe = STYLE_VIBES.find((v) => v.id === 'quiet_luxury')!;
    } else if (query.includes('b2b') || query.includes('saas') || query.includes('agence') || query.includes('consult')) {
      matchedCat = BUSINESS_CATEGORIES.find((c) => c.key === 'b2b')!;
      matchedVibe = STYLE_VIBES.find((v) => v.id === 'b2b_authority')!;
    } else if (query.includes('crypto') || query.includes('trading') || query.includes('finance') || query.includes('bourse')) {
      matchedCat = BUSINESS_CATEGORIES.find((c) => c.key === 'finance')!;
      matchedVibe = STYLE_VIBES.find((v) => v.id === 'b2b_authority')!;
    } else if (query.includes('beauté') || query.includes('cosmetique') || query.includes('parfum') || query.includes('soin')) {
      matchedCat = BUSINESS_CATEGORIES.find((c) => c.key === 'beauty')!;
      matchedVibe = STYLE_VIBES.find((v) => v.id === 'quiet_luxury')!;
    } else if (query.includes('food') || query.includes('resto') || query.includes('manger') || query.includes('burger')) {
      matchedCat = BUSINESS_CATEGORIES.find((c) => c.key === 'food')!;
      matchedVibe = STYLE_VIBES.find((v) => v.id === 'cod_hard_selling')!;
    } else {
      matchedCat = BUSINESS_CATEGORIES.find((c) => c.key === 'ecommerce')!;
      matchedVibe = STYLE_VIBES.find((v) => v.id === 'cod_hard_selling')!;
    }

    handleSelectArchetype(matchedCat);
    setSelectedVibeId(matchedVibe.id);
    setSelectedAudienceId(matchedAudience.id);
    setAiDiagnosticNotice(
      `Profil IA détecté : « ${matchedCat.title} » avec le style « ${matchedVibe.label} » pour le marché « ${matchedAudience.label} ». Tous les paramètres ont été synchronisés !`
    );
  };

  // Soumission & Sauvegarde globale pour l'app
  const handleApplyAllSettings = () => {
    const finalProfile: BusinessCategoryProfile = {
      key: currentCategory.key,
      title: currentCategory.title,
      objective: currentCategory.objective,
      marketingTone: `${currentVibe.toneAdjectives} — Style : ${currentVibe.label}`,
      recommendedFormat: selectedFormat,
      recommendedTheme: currentVibe.recommendedTheme || currentCategory.recommendedTheme,
      recommendedPlatforms: currentCategory.recommendedPlatforms,
      hookTemplates: [currentVibe.sampleHook, ...currentCategory.hookTemplates],
      copilotDirective: `ADAPTATION STYLE DU COPILOTE :\nProfil : ${currentCategory.title}\nObjectif Stratégique : ${currentCategory.objective}\nADN de Style : ${currentVibe.label} (${currentVibe.toneAdjectives})\nMarché Cible : ${currentAudience.label} (${currentAudience.paymentMode})\nRythme de Montage : ${selectedPacing}\nFormat Vidéo Recommandé : ${selectedFormat}\nFormule de Hook : ${currentVibe.hookFormula}\nDirective IA : ${currentCategory.copilotDirective}`,
      crmFocus: currentCategory.crmFocus,
      styleVibe: selectedVibeId,
      targetAudience: selectedAudienceId,
      editingPacing: selectedPacing,
      automationLevel,
      accentColor: currentVibe.accentColor,
      voiceStyle: currentVibe.voiceStyle,
      socialPriority: currentCategory.recommendedPlatforms[0],
      selectedPersonaLabel: `${currentCategory.title} (${currentVibe.label})`,
    };

    onSelectCategory(finalProfile);
  };

  // Profil sur-mesure
  const handleSaveCustomProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;

    const customProfile: BusinessCategoryProfile = {
      key: 'custom',
      title: customTitle.trim(),
      objective: customObjective.trim() || `Développer l'activité ${customTitle.trim()}`,
      marketingTone: customTone.trim() || currentVibe.toneAdjectives,
      recommendedFormat: selectedFormat,
      recommendedTheme: currentVibe.recommendedTheme,
      recommendedPlatforms: ['TikTok', 'Instagram Reels', 'Facebook', 'WhatsApp', 'YouTube'],
      hookTemplates: [
        `Découvrez comment ${customTitle.trim()} fait toute la différence dès aujourd'hui !`,
        `Voici le secret de ${customTitle.trim()} que vos concurrents ne veulent pas voir.`,
      ],
      copilotDirective: `Adapte l'intégralité du studio pour le profil sur-mesure "${customTitle.trim()}" avec pour objectif "${customObjective.trim() || 'croissance et conversion'}" et style "${currentVibe.label}".`,
      crmFocus: `Clients, partenaires et opportunités de ${customTitle.trim()}`,
      styleVibe: selectedVibeId,
      targetAudience: selectedAudienceId,
      editingPacing: selectedPacing,
      automationLevel,
      accentColor: currentVibe.accentColor,
      voiceStyle: currentVibe.voiceStyle,
    };

    onSelectCategory(customProfile);
  };

  return (
    <div className="space-y-8 max-w-[1360px] mx-auto pb-12">
      {/* -------------------------------------------------------- */}
      {/* BANDEAU SUPÉRIEUR & TITRE */}
      {/* -------------------------------------------------------- */}
      <div className="rounded-3xl border border-white/10 bg-gradient-to-b from-[#1E1218] via-[#140F12] to-[#0D0B0E] p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        {/* Glow décoratif */}
        <div
          className="absolute -top-24 -right-24 w-96 h-96 rounded-full blur-3xl opacity-20 pointer-events-none"
          style={{ background: currentVibe.accentColor }}
        />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E7C796]/40 bg-[#1B1418] px-3.5 py-1 text-xs font-semibold text-[#E7C796]">
              <Crown className="h-3.5 w-3.5 text-[#E7C796]" />
              <strong className="text-white font-black tracking-widest uppercase">QUI ÊTES-VOUS ?</strong>
              <span>· Étape 0 : Adaptation Globale de l’Application, des Réglages &amp; du Copilote</span>
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-black uppercase tracking-tight text-white">
              <span className="text-[#E11D64] font-black">QUI ÊTES-VOUS ?</span> — CHOISISSEZ VOTRE CATÉGORIE MÉTIER
            </h1>
            <p className="text-xs sm:text-sm text-[#B7A6AF] leading-relaxed">
              Sélectionnez votre profil (<strong className="text-white">Streamer</strong>, <strong className="text-white">Marketer</strong>, <strong className="text-white">Model</strong>, <strong className="text-white">E-Commerce</strong>, Beauté, Immobilier, B2B, YouTuber ou Personnalisé). <strong className="text-[#E7C796]">HEYDERN</strong> (<em>AI Video, Streaming &amp; Business Studio</em>) règle automatiquement son Copilote IA, ses formats vidéo, ses thèmes, ses hooks, ses agents et son CRM selon votre objectif.
            </p>

            {/* FONCTION INTERACTIVE RAPIDE : QUI ÊTES-VOUS ? */}
            <div className="pt-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-[#E7C796] flex items-center gap-1.5 mb-2">
                <Target className="h-3.5 w-3.5 text-[#E11D64]" />
                <strong className="text-white font-black text-xs">FONCTION RAPIDE : QUI ÊTES-VOUS ?</strong> (Cliquez pour configurer l’app en 1 seconde) :
              </span>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { key: 'ecommerce', label: '🛍️ E-COMMERÇANT COD' },
                    { key: 'streamer', label: '🎮 STREAMER / GAMER' },
                    { key: 'marketer', label: '📈 MEDIA BUYER ROAS' },
                    { key: 'model', label: '⭐ MODEL / LUXE INFLUENCE' },
                    { key: 'beauty', label: '✨ BEAUTÉ & SKINCARE' },
                    { key: 'realestate', label: '🏢 IMMOBILIER DE PRESTIGE' },
                    { key: 'b2b', label: '💼 AGENCE B2B & SAAS' },
                    { key: 'creator', label: '📹 CRÉATEUR YOUTUBE' },
                    { key: 'finance', label: '📈 TRADER & FINANCE QUANT' },
                    { key: 'studio3d', label: '🧊 ARTISTE 3D & JEUX' },
                  ] as const
                ).map((item) => {
                  const isSel = selectedCategoryKey === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        const found = BUSINESS_CATEGORIES.find((c) => c.key === item.key);
                        if (found) handleSelectArchetype(found);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                        isSel
                          ? 'bg-[#E11D64] text-white shadow-lg ring-2 ring-[#E11D64]/60 scale-105'
                          : 'border border-white/12 bg-[#0D0B0E] text-[#D6C6CE] hover:border-[#E7C796] hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleApplyAllSettings}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#E11D64] px-6 text-xs font-bold text-white shadow-lg shadow-[#E11D64]/25 hover:bg-[#C81757] transition-all cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4" />
              <span>Valider &amp; Adapter l’App</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onSkip}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/12 bg-[#1B1418] px-4 text-xs font-semibold text-[#D6C6CE] hover:text-white hover:border-white/25 transition-all cursor-pointer"
            >
              <span>Passer au Copilote</span>
            </button>
          </div>
        </div>

        {/* -------------------------------------------------------- */}
        {/* DIAGNOSTIC RAPIDE PAR IA (ASSISTANT INTELLIGENT) */}
        {/* -------------------------------------------------------- */}
        <form
          onSubmit={handleRunAiDiagnostic}
          className="mt-6 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center gap-3"
        >
          <div className="relative flex-1 w-full">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#A896A0]">
              <Wand2 className="h-4 w-4 text-[#E7C796]" />
            </div>
            <input
              type="text"
              value={aiAssistantInput}
              onChange={(e) => setAiAssistantInput(e.target.value)}
              placeholder="Décrivez votre activité en une phrase (Ex : Je vends des cosmétiques bio à Casablanca avec livraison rapide...)"
              className="w-full h-10 pl-10 pr-4 rounded-xl border border-white/15 bg-[#0D0B0E]/90 text-xs text-white placeholder-[#8F7D86] focus:border-[#E11D64] focus:outline-none transition-colors"
            />
          </div>
          <button
            type="submit"
            className="w-full sm:w-auto h-10 inline-flex items-center justify-center gap-2 rounded-xl border border-[#E7C796]/50 bg-[#1B1418] px-5 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 transition-colors cursor-pointer shrink-0"
          >
            <Bot className="h-4 w-4" />
            <span>Diagnostic IA Express</span>
          </button>
        </form>

        {aiDiagnosticNotice && (
          <div className="mt-3.5 rounded-xl border border-emerald-500/40 bg-emerald-950/20 px-4 py-2.5 text-xs text-emerald-200 flex items-center justify-between gap-3 animate-fadeIn">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>{aiDiagnosticNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setAiDiagnosticNotice(null)}
              className="text-[11px] text-emerald-400/80 hover:text-white cursor-pointer underline"
            >
              Fermer
            </button>
          </div>
        )}

        {/* -------------------------------------------------------- */}
        {/* BANNER DU PROFIL ACTIF & RÉSUMÉ EN DIRECT */}
        {/* -------------------------------------------------------- */}
        <div className="mt-6 rounded-2xl border border-white/10 bg-[#0D0B0E]/80 p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div className="p-2.5 rounded-xl bg-[#140F12] border border-white/6">
            <span className="text-[10px] uppercase font-semibold text-[#8F7D86] block mb-1">
              Archétype Métier
            </span>
            <p className="font-bold text-white truncate">{currentCategory.title}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#140F12] border border-white/6">
            <span className="text-[10px] uppercase font-semibold text-[#8F7D86] block mb-1">
              ADN &amp; Ton
            </span>
            <p className="font-bold text-[#E7C796] truncate">{currentVibe.label}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#140F12] border border-white/6">
            <span className="text-[10px] uppercase font-semibold text-[#8F7D86] block mb-1">
              Marché Cible
            </span>
            <p className="font-bold text-white truncate">
              {currentAudience.flag} {currentAudience.label}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#140F12] border border-white/6">
            <span className="text-[10px] uppercase font-semibold text-[#8F7D86] block mb-1">
              Format &amp; Ratio
            </span>
            <p className="font-bold text-white tabular-nums">{selectedFormat}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#140F12] border border-white/6">
            <span className="text-[10px] uppercase font-semibold text-[#8F7D86] block mb-1">
              Rythme Pacing
            </span>
            <p className="font-bold text-white capitalize">{selectedPacing}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#140F12] border border-white/6">
            <span className="text-[10px] uppercase font-semibold text-[#8F7D86] block mb-1">
              Niveau IA
            </span>
            <p className="font-bold text-emerald-400 capitalize">
              {automationLevel === 'auto' ? '100% Autonome' : automationLevel === 'hybrid' ? 'Copilote Hybride' : 'Studio Expert'}
            </p>
          </div>
        </div>
      </div>

      {/* -------------------------------------------------------- */}
      {/* ONGLETS DE PERSONNALISATION STRATÉGIQUE */}
      {/* -------------------------------------------------------- */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/8 pb-4">
        <div className="flex flex-wrap items-center gap-2 p-1 bg-[#140F12] border border-white/10 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveStepTab('profile')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeStepTab === 'profile'
                ? 'bg-[#E11D64] text-white shadow-md'
                : 'text-[#A896A0] hover:text-white'
            }`}
          >
            <Briefcase className="h-3.5 w-3.5" />
            <span>1. Métier &amp; Rôle (15 Profils)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveStepTab('vibe')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeStepTab === 'vibe'
                ? 'bg-[#E11D64] text-white shadow-md'
                : 'text-[#A896A0] hover:text-white'
            }`}
          >
            <Palette className="h-3.5 w-3.5" />
            <span>2. Style Créatif &amp; Ton de Voix (7 Vibe)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveStepTab('audience')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeStepTab === 'audience'
                ? 'bg-[#E11D64] text-white shadow-md'
                : 'text-[#A896A0] hover:text-white'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            <span>3. Audience, Pacing &amp; Format</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveStepTab('preview')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeStepTab === 'preview'
                ? 'bg-[#E11D64] text-white shadow-md'
                : 'text-[#A896A0] hover:text-white'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>4. Simulateur de Style en Direct</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowCustomModal(true)}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E7C796]/40 bg-[#1B1418] px-3.5 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 transition-colors cursor-pointer"
        >
          <Sliders className="h-3.5 w-3.5" />
          <span>Créer un Profil Sur-Mesure</span>
        </button>
      </div>

      {/* -------------------------------------------------------- */}
      {/* CONTENU ONGLET 1 : LES 15 ARCHETYPES MÉTIERS */}
      {/* -------------------------------------------------------- */}
      {activeStepTab === 'profile' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white">Sélectionnez votre Archétype Métier</h2>
              <p className="text-xs text-[#9B8992] mt-0.5">
                Cliquez sur votre profil pour pré-configurer automatiquement l’intelligence de l’application.
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filtrer les métiers..."
                className="w-full h-9 px-3 rounded-lg border border-white/12 bg-[#140F12] text-xs text-white placeholder-[#786971] focus:border-[#E11D64] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {filteredCategories.map((cat) => {
              const Icon = cat.icon;
              const isSelected = selectedCategoryKey === cat.key;
              return (
                <div
                  key={cat.key}
                  onClick={() => handleSelectArchetype(cat)}
                  className={`flex flex-col rounded-2xl border p-5 text-left transition-all hover:scale-[1.015] cursor-pointer group relative ${
                    isSelected
                      ? 'border-[#E11D64] bg-[#1E1218] ring-2 ring-[#E11D64]/60 shadow-xl'
                      : 'border-white/10 bg-[#140F12] hover:border-[#E11D64]/50 hover:bg-[#1A1317]'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute top-3 right-3 flex h-5 w-5 items-center justify-center rounded-full bg-[#E11D64] text-white">
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                  )}

                  <div className="flex items-center gap-3 mb-3.5">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-md transition-transform group-hover:scale-105"
                      style={{ background: cat.color }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-[#E7C796] truncate">
                        {cat.badge}
                      </span>
                      <span className="inline-block rounded border border-white/10 bg-[#0D0B0E] px-1.5 py-0.2 text-[9px] font-mono text-[#A896A0]">
                        Format {cat.recommendedFormat}
                      </span>
                    </div>
                  </div>

                  <h3 className="text-sm font-bold text-white mb-1.5 line-clamp-1">{cat.title}</h3>
                  <p className="text-[11px] text-[#A896A0] leading-relaxed mb-3 flex-1 line-clamp-3">
                    {cat.desc}
                  </p>

                  <div className="mt-auto space-y-2 pt-2 border-t border-white/6">
                    <p className="text-[10px] text-[#D6C6CE] line-clamp-1">
                      <strong className="text-white">Objectif :</strong> {cat.objective}
                    </p>
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#E7C796] group-hover:text-white">
                      <span>{isSelected ? 'Sélectionné ✓' : 'Sélectionner ce profil'}</span>
                      <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* -------------------------------------------------------- */}
      {/* CONTENU ONGLET 2 : STYLE CRÉATIF & ADN (7 VIBES) */}
      {/* -------------------------------------------------------- */}
      {activeStepTab === 'vibe' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-bold text-white">Personnalisation du Style Créatif &amp; Ton de Voix</h2>
            <p className="text-xs text-[#9B8992] mt-0.5">
              Choisissez l’ADN dans lequel le Copilote rédige vos hooks, calibre la voix-off et découpe les vidéos.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {STYLE_VIBES.map((vibe) => {
              const isSelected = selectedVibeId === vibe.id;
              return (
                <div
                  key={vibe.id}
                  onClick={() => setSelectedVibeId(vibe.id)}
                  className={`rounded-2xl border p-5 transition-all cursor-pointer group flex flex-col justify-between ${
                    isSelected
                      ? 'border-[#E11D64] bg-[#1E1218] ring-2 ring-[#E11D64]/60 shadow-xl'
                      : 'border-white/10 bg-[#140F12] hover:border-white/25 hover:bg-[#1A1317]'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ background: vibe.accentColor }}
                        />
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#E7C796]">
                          {vibe.badge}
                        </span>
                      </div>
                      {isSelected && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#E11D64] text-white">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-white">{vibe.label}</h3>
                    <p className="text-xs text-[#A896A0] leading-relaxed">{vibe.desc}</p>

                    <div className="rounded-xl bg-[#0D0B0E] p-3 border border-white/6 space-y-1.5">
                      <span className="text-[10px] uppercase font-semibold text-[#8F7D86] block">
                        Exemple d’Accroche (Hook 0-3s) :
                      </span>
                      <p className="text-xs font-medium text-white italic">« {vibe.sampleHook} »</p>
                    </div>

                    <div className="space-y-1 text-[11px] text-[#C8B7C0]">
                      <p>
                        <strong className="text-white">Ton IA :</strong> {vibe.toneAdjectives}
                      </p>
                      <p>
                        <strong className="text-white">Voix recommandée :</strong> {vibe.voiceStyle}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 mt-4 border-t border-white/6 flex items-center justify-between text-xs font-semibold">
                    <span className={isSelected ? 'text-[#E11D64]' : 'text-[#8F7D86] group-hover:text-white'}>
                      {isSelected ? 'Style Activé ✓' : 'Appliquer ce Style'}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#E7C796] transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* -------------------------------------------------------- */}
      {/* CONTENU ONGLET 3 : AUDIENCE, RYTHME & AUTOMATISATION */}
      {/* -------------------------------------------------------- */}
      {activeStepTab === 'audience' && (
        <div className="space-y-8">
          {/* Section Audience & Marchés */}
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-white">Marché Cible &amp; Zone Géographique</h2>
              <p className="text-xs text-[#9B8992] mt-0.5">
                Adapte les devises, la langue par défaut (Darija / Français / Anglais) et les modalités de paiement.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {TARGET_AUDIENCES.map((aud) => {
                const isSelected = selectedAudienceId === aud.id;
                return (
                  <div
                    key={aud.id}
                    onClick={() => setSelectedAudienceId(aud.id)}
                    className={`rounded-2xl border p-4 cursor-pointer transition-all ${
                      isSelected
                        ? 'border-[#E11D64] bg-[#1E1218] ring-2 ring-[#E11D64]/60'
                        : 'border-white/10 bg-[#140F12] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-2xl">{aud.flag}</span>
                      <span className="text-[10px] font-mono font-bold text-[#E7C796]">
                        {aud.currency}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-white">{aud.label}</h3>
                    <p className="text-[11px] text-[#A896A0] mt-1 leading-relaxed">{aud.desc}</p>
                    <div className="mt-3 pt-2.5 border-t border-white/6 text-[10px] text-[#8F7D86]">
                      {aud.paymentMode}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section Format & Pacing */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-white/8">
            {/* Format Préféré */}
            <div className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Film className="h-4 w-4 text-[#E7C796]" />
                <h3 className="text-sm font-bold text-white">Format d’Écran Principal</h3>
              </div>
              <p className="text-[11px] text-[#8F7D86]">
                Choisissez le ratio de référence sur lequel vous produisez vos vidéos.
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                {(
                  [
                    { id: '9:16', label: '9:16 Vertical (TikTok/Reels)' },
                    { id: '16:9', label: '16:9 Cinéma (YouTube/PC)' },
                    { id: '4:5', label: '4:5 Feed (Instagram/Meta)' },
                    { id: '1:1', label: '1:1 Carré (Carrousel/LinkedIn)' },
                  ] as const
                ).map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setSelectedFormat(fmt.id)}
                    className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                      selectedFormat === fmt.id
                        ? 'border-[#E11D64] bg-[#1E1218] text-white font-bold'
                        : 'border-white/8 bg-[#0D0B0E] text-[#A896A0] hover:text-white'
                    }`}
                  >
                    <span className="block text-xs">{fmt.id}</span>
                    <span className="text-[10px] text-[#8F7D86] line-clamp-1">{fmt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Rythme de Montage (Pacing) */}
            <div className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#E7C796]" />
                <h3 className="text-sm font-bold text-white">Rythme de Montage (Pacing)</h3>
              </div>
              <p className="text-[11px] text-[#8F7D86]">
                Règle la vitesse des transitions et des coupes dans la timeline.
              </p>
              <div className="space-y-2 pt-1">
                {(
                  [
                    {
                      id: 'fast',
                      label: 'Ultra-Rapide (15s · Cuts <1s)',
                      desc: 'Parfait pour TikTok Ads, UGC et e-commerce agressif.',
                    },
                    {
                      id: 'full',
                      label: 'Standard Dynamique (30s · Cuts 2-3s)',
                      desc: 'Idéal pour présentations produits et storytelling.',
                    },
                    {
                      id: 'extended',
                      label: 'Posé Cinéma (60s+ · Plans contemplatifs)',
                      desc: 'Idéal pour le Luxe, l’Immobilier et les documentaires.',
                    },
                  ] as const
                ).map((pc) => (
                  <button
                    key={pc.id}
                    type="button"
                    onClick={() => setSelectedPacing(pc.id as AdPacing)}
                    className={`w-full p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                      selectedPacing === pc.id
                        ? 'border-[#E11D64] bg-[#1E1218] text-white font-bold'
                        : 'border-white/8 bg-[#0D0B0E] text-[#A896A0] hover:text-white'
                    }`}
                  >
                    <span className="block text-xs">{pc.label}</span>
                    <span className="text-[10px] text-[#8F7D86]">{pc.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Niveau d'Automatisation */}
            <div className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#E7C796]" />
                <h3 className="text-sm font-bold text-white">Niveau d’Automatisation IA</h3>
              </div>
              <p className="text-[11px] text-[#8F7D86]">
                Déterminez le degré d’intervention que vous souhaitez dans l’app.
              </p>
              <div className="space-y-2 pt-1">
                {(
                  [
                    {
                      id: 'auto',
                      label: '100% Autonome (1-Clic)',
                      desc: 'L’IA génère scripts, voix et montages sans intervention.',
                    },
                    {
                      id: 'hybrid',
                      label: 'Copilote Hybride (Recommandé)',
                      desc: 'L’IA propose et prépare, vous validez et personnalisez.',
                    },
                    {
                      id: 'pro',
                      label: 'Mode Studio Pro / Expert',
                      desc: 'Contrôle absolu : pistes vidéo, nodes n8n, DaVinci et code.',
                    },
                  ] as const
                ).map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setAutomationLevel(lvl.id)}
                    className={`w-full p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                      automationLevel === lvl.id
                        ? 'border-[#E11D64] bg-[#1E1218] text-white font-bold'
                        : 'border-white/8 bg-[#0D0B0E] text-[#A896A0] hover:text-white'
                    }`}
                  >
                    <span className="block text-xs">{lvl.label}</span>
                    <span className="text-[10px] text-[#8F7D86]">{lvl.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------- */}
      {/* CONTENU ONGLET 4 : SIMULATEUR DE STYLE EN DIRECT */}
      {/* -------------------------------------------------------- */}
      {activeStepTab === 'preview' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-bold text-white">Simulateur &amp; Validation du Style en Direct</h2>
            <p className="text-xs text-[#9B8992] mt-0.5">
              Voici exactement comment HEYDERN adaptera ses créations selon vos choix avant d’entrer dans le Copilote.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Carte Mockup Preview Réseaux Sociaux */}
            <div className="lg:col-span-5 rounded-3xl border border-white/12 bg-[#140F12] p-6 shadow-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-white/8 pb-3">
                <div className="flex items-center gap-2">
                  <span
                    className="w-3.5 h-3.5 rounded-full"
                    style={{ background: currentVibe.accentColor }}
                  />
                  <span className="text-xs font-bold text-white uppercase tracking-wider">
                    Aperçu Publicitaire ({selectedFormat})
                  </span>
                </div>
                <span className="text-[10px] font-mono text-[#E7C796] bg-[#0D0B0E] px-2 py-0.5 rounded-full border border-white/8">
                  Style : {currentVibe.label}
                </span>
              </div>

              {/* Simulation Smartphone / Player */}
              <div className="rounded-2xl border border-white/10 bg-[#0D0B0E] p-4 space-y-3 relative overflow-hidden">
                <div className="flex items-center justify-between text-xs text-[#8F7D86]">
                  <span>@votre_marque</span>
                  <span className="text-[10px]">{currentAudience.flag} {currentAudience.region}</span>
                </div>

                <div className="rounded-xl border border-white/6 bg-[#1A1317] p-4 text-center space-y-2">
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white uppercase tracking-wider bg-[#E11D64]">
                    Hook 0-3s en direct
                  </span>
                  <p className="text-sm font-extrabold text-white leading-snug">
                    « {currentVibe.sampleHook} »
                  </p>
                  <p className="text-[11px] text-[#A896A0]">
                    Vidéo calibrée en rythme <strong className="text-white capitalize">{selectedPacing}</strong> pour un impact maximal.
                  </p>
                </div>

                <div className="rounded-xl bg-[#140F12] p-3 text-xs text-[#D6C6CE] space-y-1">
                  <span className="text-[10px] font-semibold text-[#8F7D86] block">Légende &amp; CTA générés :</span>
                  <p className="text-[11px] leading-relaxed">{currentVibe.sampleCta}</p>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {currentCategory.recommendedPlatforms.map((pl) => (
                    <span
                      key={pl}
                      className="text-[9px] font-semibold text-[#E7C796] bg-[#1E1218] border border-white/8 rounded-md px-2 py-0.5"
                    >
                      {pl}
                    </span>
                  ))}
                </div>
              </div>

              {/* Scoring Prévisionnel */}
              <div className="rounded-2xl border border-white/8 bg-[#0D0B0E] p-4 space-y-2">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Flame className="h-4 w-4 text-[#E11D64]" />
                  Indicateurs de Performance Estimés
                </span>
                <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs">
                  <div className="p-2 rounded-lg bg-[#140F12]">
                    <span className="text-[10px] text-[#8F7D86] block">Potentiel Viral</span>
                    <span className="font-extrabold text-emerald-400">96 / 100</span>
                  </div>
                  <div className="p-2 rounded-lg bg-[#140F12]">
                    <span className="text-[10px] text-[#8F7D86] block">Taux de Rétention</span>
                    <span className="font-extrabold text-[#E7C796]">84 %</span>
                  </div>
                  <div className="p-2 rounded-lg bg-[#140F12]">
                    <span className="text-[10px] text-[#8F7D86] block">Alignement Style</span>
                    <span className="font-extrabold text-[#E11D64]">100 %</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Directive Copilote & Fiche d'Adaptation Globale */}
            <div className="lg:col-span-7 rounded-3xl border border-white/12 bg-[#140F12] p-6 space-y-6">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Bot className="h-4 w-4 text-[#E7C796]" />
                  Fiche Directive Globale transmise au Copilote &amp; aux Modules
                </h3>
                <p className="text-xs text-[#8F7D86] mt-0.5">
                  Voici le prompt système et la configuration qui s’injecte dans l’assistant et les éditeurs.
                </p>
              </div>

              <div className="space-y-3">
                <div className="p-3.5 rounded-xl border border-white/8 bg-[#0D0B0E] space-y-1">
                  <span className="text-[10px] uppercase font-bold text-[#8F7D86]">Profil &amp; Rôle :</span>
                  <p className="text-xs font-bold text-white">{currentCategory.title}</p>
                  <p className="text-[11px] text-[#A896A0]">{currentCategory.desc}</p>
                </div>

                <div className="p-3.5 rounded-xl border border-white/8 bg-[#0D0B0E] space-y-1">
                  <span className="text-[10px] uppercase font-bold text-[#8F7D86]">Ton &amp; Vocabulaire IA :</span>
                  <p className="text-xs font-bold text-[#E7C796]">{currentVibe.label}</p>
                  <p className="text-[11px] text-[#A896A0]">{currentVibe.toneAdjectives}</p>
                </div>

                <div className="p-3.5 rounded-xl border border-white/8 bg-[#0D0B0E] space-y-1">
                  <span className="text-[10px] uppercase font-bold text-[#8F7D86]">Formule d’Accroche (Hook Engine) :</span>
                  <p className="text-xs text-emerald-300 font-mono italic">« {currentVibe.hookFormula} »</p>
                </div>

                <div className="p-3.5 rounded-xl border border-white/8 bg-[#0D0B0E] space-y-1">
                  <span className="text-[10px] uppercase font-bold text-[#8F7D86]">Directive Spécifique Copilote :</span>
                  <p className="text-xs text-[#D6C6CE] leading-relaxed">{currentCategory.copilotDirective}</p>
                </div>

                <div className="p-3.5 rounded-xl border border-white/8 bg-[#0D0B0E] space-y-1">
                  <span className="text-[10px] uppercase font-bold text-[#8F7D86]">Configuration CRM &amp; Ventes :</span>
                  <p className="text-xs text-[#D6C6CE]">{currentCategory.crmFocus}</p>
                </div>
              </div>

              {/* Bouton d'application immédiate */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
                <span className="text-xs text-[#8F7D86]">
                  Prêt à lancer le studio adapté à votre style ?
                </span>
                <button
                  type="button"
                  onClick={handleApplyAllSettings}
                  className="w-full sm:w-auto inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#E11D64] px-6 text-xs font-bold text-white shadow-lg shadow-[#E11D64]/25 hover:bg-[#C81757] transition-all cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Appliquer &amp; Ouvrir le Studio</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------- */}
      {/* MODAL / FORMULAIRE PROFIL SUR-MESURE */}
      {/* -------------------------------------------------------- */}
      {showCustomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-3xl border border-white/15 bg-[#140F12] p-6 shadow-2xl space-y-5 animate-scaleUp">
            <div className="flex items-center justify-between border-b border-white/8 pb-3">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-[#E7C796]" />
                <h3 className="text-base font-bold text-white">Créer votre Catégorie Métier Sur-Mesure</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="text-xs text-[#8F7D86] hover:text-white cursor-pointer"
              >
                ✕ Fermer
              </button>
            </div>

            <form onSubmit={handleSaveCustomProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-white mb-1">
                  Titre de votre métier / activité *
                </label>
                <input
                  type="text"
                  required
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="Ex : Bijouterie Haute Joaillerie, Coach Sportif..."
                  className="w-full h-10 px-3 rounded-xl border border-white/15 bg-[#0D0B0E] text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-white mb-1">
                  Objectif commercial principal
                </label>
                <input
                  type="text"
                  value={customObjective}
                  onChange={(e) => setCustomObjective(e.target.value)}
                  placeholder="Ex : Vendre 100 bagues par mois via Instagram et WhatsApp..."
                  className="w-full h-10 px-3 rounded-xl border border-white/15 bg-[#0D0B0E] text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-white mb-1">
                  Ton &amp; Personnalité souhaitée
                </label>
                <input
                  type="text"
                  value={customTone}
                  onChange={(e) => setCustomTone(e.target.value)}
                  placeholder="Ex : Élégant, exclusif, chaleureux et orienté prestige..."
                  className="w-full h-10 px-3 rounded-xl border border-white/15 bg-[#0D0B0E] text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCustomModal(false)}
                  className="h-10 px-4 rounded-xl border border-white/12 text-xs font-semibold text-[#A896A0] hover:text-white cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl bg-[#E11D64] text-xs font-bold text-white hover:bg-[#C81757] cursor-pointer"
                >
                  Activer ce Profil Métier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
