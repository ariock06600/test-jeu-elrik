import type {
  BiomeId,
  Checkpoint,
  Enemy,
  EnemyKind,
  Hazard,
  LevelDef,
  Pickup,
  Platform,
  PlatformKind,
  SwingAnchor,
} from './types';

interface LevelMeta {
  id: number;
  name: string;
  subtitle: string;
  isBoss?: boolean;
  bossKind?: 'goblin' | 'hunter' | 'frost' | 'scorpion' | 'trex' | 'venomshark' | 'dragon' | 'zeus' | 'hedgehog';
  segments: number;
  gapScale: number;
  verticality: number;
  enemyDensity: number;
  movingRatio: number;
  crumbleRatio: number;
  hazardRatio: number;
  swingHeavy: boolean;
  parTime: number;
}

export const LEVEL_METADATA: LevelMeta[] = [
  // MONDE 1 : LA VILLE (Niveaux 1 à 10)
  {
    id: 1,
    name: 'Les Toits de Manhattan',
    subtitle: 'Première patrouille au crépuscule',
    segments: 7,
    gapScale: 0.72,
    verticality: 0.45,
    enemyDensity: 0.45,
    movingRatio: 0,
    crumbleRatio: 0,
    hazardRatio: 0,
    swingHeavy: false,
    parTime: 48,
  },
  {
    id: 2,
    name: "L'Avenue des Grues",
    subtitle: 'Ascenseurs d’acier et balanciers',
    segments: 8,
    gapScale: 0.85,
    verticality: 0.6,
    enemyDensity: 0.55,
    movingRatio: 0.25,
    crumbleRatio: 0,
    hazardRatio: 0.1,
    swingHeavy: true,
    parTime: 56,
  },
  {
    id: 3,
    name: "Le Château d'Eau",
    subtitle: 'Montée entre les façades de brique',
    segments: 8,
    gapScale: 0.82,
    verticality: 0.85,
    enemyDensity: 0.6,
    movingRatio: 0.15,
    crumbleRatio: 0.1,
    hazardRatio: 0.15,
    swingHeavy: false,
    parTime: 60,
  },
  {
    id: 4,
    name: 'Sauts de Gratte-Ciel',
    subtitle: 'Enchaîne les toiles dans le vent',
    segments: 9,
    gapScale: 1.05,
    verticality: 0.65,
    enemyDensity: 0.6,
    movingRatio: 0.15,
    crumbleRatio: 0.1,
    hazardRatio: 0.1,
    swingHeavy: true,
    parTime: 64,
  },
  {
    id: 5,
    name: 'Le Pont Suspendu',
    subtitle: 'Drones en formation au-dessus du vide',
    segments: 9,
    gapScale: 0.95,
    verticality: 0.55,
    enemyDensity: 0.78,
    movingRatio: 0.28,
    crumbleRatio: 0.12,
    hazardRatio: 0.2,
    swingHeavy: true,
    parTime: 68,
  },
  {
    id: 6,
    name: 'Les Enseignes Rouges',
    subtitle: 'Évite les câbles haute tension',
    segments: 10,
    gapScale: 0.92,
    verticality: 0.75,
    enemyDensity: 0.8,
    movingRatio: 0.2,
    crumbleRatio: 0.18,
    hazardRatio: 0.36,
    swingHeavy: false,
    parTime: 72,
  },
  {
    id: 7,
    name: 'Le Quartier des Docks',
    subtitle: 'Échafaudages fragiles et tourelles',
    segments: 10,
    gapScale: 0.98,
    verticality: 0.7,
    enemyDensity: 0.9,
    movingRatio: 0.22,
    crumbleRatio: 0.3,
    hazardRatio: 0.28,
    swingHeavy: true,
    parTime: 76,
  },
  {
    id: 8,
    name: 'Course du Crépuscule',
    subtitle: 'Vitesse maximale sur les toiles',
    segments: 11,
    gapScale: 1.12,
    verticality: 0.8,
    enemyDensity: 0.85,
    movingRatio: 0.26,
    crumbleRatio: 0.18,
    hazardRatio: 0.25,
    swingHeavy: true,
    parTime: 78,
  },
  {
    id: 9,
    name: "La Tour de l'Horloge",
    subtitle: 'Dernière ligne droite avant le Bouffon',
    segments: 11,
    gapScale: 1.05,
    verticality: 0.95,
    enemyDensity: 1.0,
    movingRatio: 0.28,
    crumbleRatio: 0.25,
    hazardRatio: 0.35,
    swingHeavy: true,
    parTime: 86,
  },
  {
    id: 10,
    name: 'Arène du Bouffon Noir',
    subtitle: 'Boss du Monde 1 · La Ville',
    isBoss: true,
    bossKind: 'goblin',
    segments: 1,
    gapScale: 0,
    verticality: 0,
    enemyDensity: 0,
    movingRatio: 0,
    crumbleRatio: 0,
    hazardRatio: 0,
    swingHeavy: true,
    parTime: 90,
  },

  // MONDE 2 : LA JUNGLE URBAINE DE NUIT (Niveaux 11 à 20)
  {
    id: 11,
    name: "L'Entrée du Dôme Vert",
    subtitle: 'La nature reprend la ville endormie',
    segments: 8,
    gapScale: 0.88,
    verticality: 0.65,
    enemyDensity: 0.72,
    movingRatio: 0.15,
    crumbleRatio: 0.12,
    hazardRatio: 0.2,
    swingHeavy: true,
    parTime: 62,
  },
  {
    id: 12,
    name: 'Les Lianes de Métro',
    subtitle: 'Balance-toi sous la voûte lunaire',
    segments: 9,
    gapScale: 1.02,
    verticality: 0.75,
    enemyDensity: 0.78,
    movingRatio: 0.22,
    crumbleRatio: 0.12,
    hazardRatio: 0.25,
    swingHeavy: true,
    parTime: 68,
  },
  {
    id: 13,
    name: 'La Cathédrale de Mousse',
    subtitle: 'Ruines vertigineuses baignées de brume',
    segments: 10,
    gapScale: 0.96,
    verticality: 0.95,
    enemyDensity: 0.84,
    movingRatio: 0.2,
    crumbleRatio: 0.24,
    hazardRatio: 0.26,
    swingHeavy: false,
    parTime: 74,
  },
  {
    id: 14,
    name: 'Brume et Chasseurs',
    subtitle: 'Des rôdeurs bondissent dans l’ombre',
    segments: 10,
    gapScale: 1.0,
    verticality: 0.75,
    enemyDensity: 0.96,
    movingRatio: 0.22,
    crumbleRatio: 0.18,
    hazardRatio: 0.3,
    swingHeavy: true,
    parTime: 78,
  },
  {
    id: 15,
    name: 'Les Serres Suspendues',
    subtitle: 'Bassins acides et passerelles mouvantes',
    segments: 11,
    gapScale: 1.02,
    verticality: 0.85,
    enemyDensity: 0.92,
    movingRatio: 0.34,
    crumbleRatio: 0.22,
    hazardRatio: 0.38,
    swingHeavy: true,
    parTime: 84,
  },
  {
    id: 16,
    name: 'Le Viaduc Sauvage',
    subtitle: 'Grandes traversées nocturnes',
    segments: 11,
    gapScale: 1.15,
    verticality: 0.8,
    enemyDensity: 0.95,
    movingRatio: 0.25,
    crumbleRatio: 0.2,
    hazardRatio: 0.3,
    swingHeavy: true,
    parTime: 86,
  },
  {
    id: 17,
    name: 'La Canopée Brisée',
    subtitle: 'Béton friable et embuscades',
    segments: 12,
    gapScale: 1.05,
    verticality: 0.9,
    enemyDensity: 1.0,
    movingRatio: 0.26,
    crumbleRatio: 0.34,
    hazardRatio: 0.35,
    swingHeavy: true,
    parTime: 90,
  },
  {
    id: 18,
    name: "L'Allée des Lucioles",
    subtitle: 'Voltige sous les spores lumineuses',
    segments: 12,
    gapScale: 1.15,
    verticality: 0.88,
    enemyDensity: 1.02,
    movingRatio: 0.28,
    crumbleRatio: 0.25,
    hazardRatio: 0.38,
    swingHeavy: true,
    parTime: 94,
  },
  {
    id: 19,
    name: 'Les Racines du Nid',
    subtitle: 'Dernier rempart avant le Chasseur',
    segments: 12,
    gapScale: 1.12,
    verticality: 0.96,
    enemyDensity: 1.1,
    movingRatio: 0.3,
    crumbleRatio: 0.28,
    hazardRatio: 0.42,
    swingHeavy: true,
    parTime: 98,
  },
  {
    id: 20,
    name: 'Le Nid du Chasseur Venimeux',
    subtitle: 'Boss du Monde 2 · Jungle de Nuit',
    isBoss: true,
    bossKind: 'hunter',
    segments: 1,
    gapScale: 0,
    verticality: 0,
    enemyDensity: 0,
    movingRatio: 0,
    crumbleRatio: 0,
    hazardRatio: 0,
    swingHeavy: true,
    parTime: 110,
  },

  // MONDE 3 : LA MÉTROPOLE ENNEIGÉE (Niveaux 21 à 30)
  {
    id: 21,
    name: 'Premier Blizzard',
    subtitle: 'La neige recouvre les gratte-ciel',
    segments: 9,
    gapScale: 0.92,
    verticality: 0.65,
    enemyDensity: 0.85,
    movingRatio: 0.16,
    crumbleRatio: 0.12,
    hazardRatio: 0.24,
    swingHeavy: true,
    parTime: 70,
  },
  {
    id: 22,
    name: 'Les Toits Gelés',
    subtitle: 'Attention aux plaques de glace glissantes',
    segments: 10,
    gapScale: 1.0,
    verticality: 0.72,
    enemyDensity: 0.9,
    movingRatio: 0.22,
    crumbleRatio: 0.18,
    hazardRatio: 0.3,
    swingHeavy: true,
    parTime: 76,
  },
  {
    id: 23,
    name: 'La Patinoire Céleste',
    subtitle: 'Enchaîne les glissades et les toiles',
    segments: 10,
    gapScale: 1.08,
    verticality: 0.78,
    enemyDensity: 0.92,
    movingRatio: 0.24,
    crumbleRatio: 0.16,
    hazardRatio: 0.32,
    swingHeavy: true,
    parTime: 80,
  },
  {
    id: 24,
    name: 'Le Port Pris par les Glaces',
    subtitle: 'Drones givrés et passerelles mouvantes',
    segments: 11,
    gapScale: 1.02,
    verticality: 0.82,
    enemyDensity: 1.0,
    movingRatio: 0.3,
    crumbleRatio: 0.22,
    hazardRatio: 0.35,
    swingHeavy: true,
    parTime: 86,
  },
  {
    id: 25,
    name: 'La Flèche de Cristal',
    subtitle: 'Ascension glacée dans la bourrasque',
    segments: 11,
    gapScale: 1.0,
    verticality: 0.96,
    enemyDensity: 1.0,
    movingRatio: 0.25,
    crumbleRatio: 0.25,
    hazardRatio: 0.34,
    swingHeavy: false,
    parTime: 90,
  },
  {
    id: 26,
    name: 'Le Pont de Givre',
    subtitle: 'Grandes traversées au-dessus du fleuve gelé',
    segments: 12,
    gapScale: 1.16,
    verticality: 0.8,
    enemyDensity: 1.02,
    movingRatio: 0.26,
    crumbleRatio: 0.24,
    hazardRatio: 0.35,
    swingHeavy: true,
    parTime: 94,
  },
  {
    id: 27,
    name: 'Les Stalactites du Nord',
    subtitle: 'Précision requise entre les pics de glace',
    segments: 12,
    gapScale: 1.08,
    verticality: 0.9,
    enemyDensity: 1.06,
    movingRatio: 0.28,
    crumbleRatio: 0.3,
    hazardRatio: 0.44,
    swingHeavy: true,
    parTime: 98,
  },
  {
    id: 28,
    name: 'Rafale Boréale',
    subtitle: 'Course effrénée sous la tempête blanche',
    segments: 12,
    gapScale: 1.18,
    verticality: 0.88,
    enemyDensity: 1.08,
    movingRatio: 0.3,
    crumbleRatio: 0.26,
    hazardRatio: 0.4,
    swingHeavy: true,
    parTime: 100,
  },
  {
    id: 29,
    name: 'La Citadelle Blanche',
    subtitle: 'Dernière épreuve avant le Colosse de Givre',
    segments: 13,
    gapScale: 1.15,
    verticality: 0.96,
    enemyDensity: 1.15,
    movingRatio: 0.32,
    crumbleRatio: 0.3,
    hazardRatio: 0.44,
    swingHeavy: true,
    parTime: 106,
  },
  {
    id: 30,
    name: 'Le Trône du Colosse de Givre',
    subtitle: 'Boss du Monde 3 · La Neige',
    isBoss: true,
    bossKind: 'frost',
    segments: 1,
    gapScale: 0,
    verticality: 0,
    enemyDensity: 0,
    movingRatio: 0,
    crumbleRatio: 0,
    hazardRatio: 0,
    swingHeavy: true,
    parTime: 120,
  },

  // MONDE 4 : LE DÉSERT BRÛLANT (Niveaux 31 à 40)
  {
    id: 31,
    name: 'Les Dunes de Feu',
    subtitle: 'Le sable brûlant s’étend à l’horizon',
    segments: 10,
    gapScale: 0.98,
    verticality: 0.65,
    enemyDensity: 0.95,
    movingRatio: 0.18,
    crumbleRatio: 0.15,
    hazardRatio: 0.28,
    swingHeavy: true,
    parTime: 78,
  },
  {
    id: 32,
    name: 'Le Canyon des Vautours',
    subtitle: 'Parois ocre et vents ascendants',
    segments: 10,
    gapScale: 1.05,
    verticality: 0.8,
    enemyDensity: 1.0,
    movingRatio: 0.22,
    crumbleRatio: 0.2,
    hazardRatio: 0.32,
    swingHeavy: true,
    parTime: 82,
  },
  {
    id: 33,
    name: "L'Oasis Oubliée",
    subtitle: 'Obélisques anciens et embuscades',
    segments: 11,
    gapScale: 1.04,
    verticality: 0.78,
    enemyDensity: 1.04,
    movingRatio: 0.24,
    crumbleRatio: 0.18,
    hazardRatio: 0.34,
    swingHeavy: true,
    parTime: 88,
  },
  {
    id: 34,
    name: 'La Piste des Mirages',
    subtitle: 'Plateformes fragiles sous le soleil de plomb',
    segments: 11,
    gapScale: 1.1,
    verticality: 0.82,
    enemyDensity: 1.06,
    movingRatio: 0.26,
    crumbleRatio: 0.28,
    hazardRatio: 0.36,
    swingHeavy: true,
    parTime: 92,
  },
  {
    id: 35,
    name: 'Les Arches de Grès',
    subtitle: 'Enchaîne les bannières au-dessus du vide',
    segments: 12,
    gapScale: 1.16,
    verticality: 0.88,
    enemyDensity: 1.08,
    movingRatio: 0.25,
    crumbleRatio: 0.24,
    hazardRatio: 0.36,
    swingHeavy: true,
    parTime: 96,
  },
  {
    id: 36,
    name: 'La Tempête de Sable',
    subtitle: 'Précision entre les pics du désert',
    segments: 12,
    gapScale: 1.14,
    verticality: 0.9,
    enemyDensity: 1.1,
    movingRatio: 0.28,
    crumbleRatio: 0.26,
    hazardRatio: 0.44,
    swingHeavy: true,
    parTime: 100,
  },
  {
    id: 37,
    name: 'Les Ruines du Pharaon',
    subtitle: 'Ascension vertigineuse en plein midi',
    segments: 12,
    gapScale: 1.12,
    verticality: 0.96,
    enemyDensity: 1.12,
    movingRatio: 0.3,
    crumbleRatio: 0.28,
    hazardRatio: 0.42,
    swingHeavy: false,
    parTime: 104,
  },
  {
    id: 38,
    name: 'La Caravane Blindée',
    subtitle: 'Drones et rôdeurs en plein désert',
    segments: 13,
    gapScale: 1.18,
    verticality: 0.88,
    enemyDensity: 1.16,
    movingRatio: 0.32,
    crumbleRatio: 0.26,
    hazardRatio: 0.44,
    swingHeavy: true,
    parTime: 108,
  },
  {
    id: 39,
    name: 'Les Portes de la Citadelle',
    subtitle: 'Dernier sprint avant le Scorpion de Sable',
    segments: 13,
    gapScale: 1.2,
    verticality: 0.96,
    enemyDensity: 1.2,
    movingRatio: 0.32,
    crumbleRatio: 0.3,
    hazardRatio: 0.46,
    swingHeavy: true,
    parTime: 112,
  },
  {
    id: 40,
    name: 'La Citadelle du Scorpion',
    subtitle: 'Boss du Monde 4 · Le Désert',
    isBoss: true,
    bossKind: 'scorpion',
    segments: 1,
    gapScale: 0,
    verticality: 0,
    enemyDensity: 0,
    movingRatio: 0,
    crumbleRatio: 0,
    hazardRatio: 0,
    swingHeavy: true,
    parTime: 130,
  },

  // MONDE 5 : LE JURASSIQUE (Niveaux 41 à 50)
  {
    id: 41,
    name: 'La Vallée des Fougères',
    subtitle: 'Un monde perdu s’éveille sous les volcans',
    segments: 11,
    gapScale: 1.0,
    verticality: 0.72,
    enemyDensity: 1.02,
    movingRatio: 0.2,
    crumbleRatio: 0.16,
    hazardRatio: 0.3,
    swingHeavy: true,
    parTime: 84,
  },
  {
    id: 42,
    name: 'Les Ossements Géants',
    subtitle: 'Bondis sur les fossiles au-dessus de la brume',
    segments: 11,
    gapScale: 1.08,
    verticality: 0.82,
    enemyDensity: 1.06,
    movingRatio: 0.24,
    crumbleRatio: 0.2,
    hazardRatio: 0.34,
    swingHeavy: true,
    parTime: 88,
  },
  {
    id: 43,
    name: 'La Rivière de Lave',
    subtitle: 'Prends de la hauteur sur les branches anciennes',
    segments: 12,
    gapScale: 1.1,
    verticality: 0.84,
    enemyDensity: 1.1,
    movingRatio: 0.26,
    crumbleRatio: 0.22,
    hazardRatio: 0.4,
    swingHeavy: true,
    parTime: 94,
  },
  {
    id: 44,
    name: 'Le Marais des Brontosaures',
    subtitle: 'Passerelles instables et embuscades féroces',
    segments: 12,
    gapScale: 1.12,
    verticality: 0.8,
    enemyDensity: 1.12,
    movingRatio: 0.28,
    crumbleRatio: 0.28,
    hazardRatio: 0.38,
    swingHeavy: true,
    parTime: 98,
  },
  {
    id: 45,
    name: 'Les Falaises Volcaniques',
    subtitle: 'Ascension au cœur des cendres brûlantes',
    segments: 12,
    gapScale: 1.14,
    verticality: 0.96,
    enemyDensity: 1.14,
    movingRatio: 0.28,
    crumbleRatio: 0.24,
    hazardRatio: 0.4,
    swingHeavy: false,
    parTime: 102,
  },
  {
    id: 46,
    name: 'La Jungle des Prédateurs',
    subtitle: 'Rôdeurs rapides et tourelles cachées',
    segments: 13,
    gapScale: 1.16,
    verticality: 0.88,
    enemyDensity: 1.18,
    movingRatio: 0.3,
    crumbleRatio: 0.26,
    hazardRatio: 0.42,
    swingHeavy: true,
    parTime: 106,
  },
  {
    id: 47,
    name: 'Le Nid des Œufs Dorés',
    subtitle: 'Évite les coulées de magma incandescentes',
    segments: 13,
    gapScale: 1.15,
    verticality: 0.92,
    enemyDensity: 1.2,
    movingRatio: 0.3,
    crumbleRatio: 0.28,
    hazardRatio: 0.46,
    swingHeavy: true,
    parTime: 110,
  },
  {
    id: 48,
    name: 'Le Cratère Fumant',
    subtitle: 'Voltige extrême au-dessus de la faille',
    segments: 13,
    gapScale: 1.2,
    verticality: 0.94,
    enemyDensity: 1.22,
    movingRatio: 0.32,
    crumbleRatio: 0.3,
    hazardRatio: 0.46,
    swingHeavy: true,
    parTime: 114,
  },
  {
    id: 49,
    name: 'Les Portes de la Préhistoire',
    subtitle: 'Dernier sprint avant le Roi T-Rex',
    segments: 14,
    gapScale: 1.22,
    verticality: 0.98,
    enemyDensity: 1.25,
    movingRatio: 0.34,
    crumbleRatio: 0.3,
    hazardRatio: 0.48,
    swingHeavy: true,
    parTime: 120,
  },
  {
    id: 50,
    name: 'La Vallée du T-Rex',
    subtitle: 'Boss du Monde 5 · Le Jurassique',
    isBoss: true,
    bossKind: 'trex',
    segments: 1,
    gapScale: 0,
    verticality: 0,
    enemyDensity: 0,
    movingRatio: 0,
    crumbleRatio: 0,
    hazardRatio: 0,
    swingHeavy: true,
    parTime: 140,
  },

  // MONDE 6 : LA CITÉ AQUATIQUE (Niveaux 51 à 60)
  {
    id: 51,
    name: 'La Plongée Turquoise',
    subtitle: 'Une métropole engloutie brille sous les vagues',
    segments: 11,
    gapScale: 1.02,
    verticality: 0.74,
    enemyDensity: 1.05,
    movingRatio: 0.22,
    crumbleRatio: 0.16,
    hazardRatio: 0.3,
    swingHeavy: true,
    parTime: 88,
  },
  {
    id: 52,
    name: 'Les Récifs Coralliens',
    subtitle: 'Balance-toi entre les bouées sous-marines',
    segments: 12,
    gapScale: 1.08,
    verticality: 0.8,
    enemyDensity: 1.08,
    movingRatio: 0.25,
    crumbleRatio: 0.18,
    hazardRatio: 0.34,
    swingHeavy: true,
    parTime: 92,
  },
  {
    id: 53,
    name: 'La Forêt de Kelp',
    subtitle: 'Évite les méduses électriques dans les courants',
    segments: 12,
    gapScale: 1.1,
    verticality: 0.84,
    enemyDensity: 1.12,
    movingRatio: 0.26,
    crumbleRatio: 0.2,
    hazardRatio: 0.4,
    swingHeavy: true,
    parTime: 96,
  },
  {
    id: 54,
    name: 'Les Arches d’Atlantide',
    subtitle: 'Passerelles de corail et embuscades abyssales',
    segments: 12,
    gapScale: 1.12,
    verticality: 0.82,
    enemyDensity: 1.14,
    movingRatio: 0.28,
    crumbleRatio: 0.26,
    hazardRatio: 0.38,
    swingHeavy: true,
    parTime: 100,
  },
  {
    id: 55,
    name: 'La Fosse aux Bulles',
    subtitle: 'Ascension vertigineuse vers la surface dorée',
    segments: 13,
    gapScale: 1.14,
    verticality: 0.96,
    enemyDensity: 1.16,
    movingRatio: 0.28,
    crumbleRatio: 0.24,
    hazardRatio: 0.4,
    swingHeavy: false,
    parTime: 104,
  },
  {
    id: 56,
    name: 'L’Épave du Métro',
    subtitle: 'Drones aquatiques et rôdeurs des profondeurs',
    segments: 13,
    gapScale: 1.18,
    verticality: 0.88,
    enemyDensity: 1.18,
    movingRatio: 0.3,
    crumbleRatio: 0.26,
    hazardRatio: 0.42,
    swingHeavy: true,
    parTime: 108,
  },
  {
    id: 57,
    name: 'Les Jardins d’Anémones',
    subtitle: 'Fraye-toi un chemin entre les tentacules',
    segments: 13,
    gapScale: 1.16,
    verticality: 0.92,
    enemyDensity: 1.22,
    movingRatio: 0.3,
    crumbleRatio: 0.28,
    hazardRatio: 0.46,
    swingHeavy: true,
    parTime: 112,
  },
  {
    id: 58,
    name: 'Le Courant du Léviathan',
    subtitle: 'Voltige effrénée au-dessus du grand bleu',
    segments: 14,
    gapScale: 1.2,
    verticality: 0.94,
    enemyDensity: 1.24,
    movingRatio: 0.32,
    crumbleRatio: 0.3,
    hazardRatio: 0.46,
    swingHeavy: true,
    parTime: 116,
  },
  {
    id: 59,
    name: 'Les Portes des Abysses',
    subtitle: 'Dernier sprint avant le Requin Venom',
    segments: 14,
    gapScale: 1.22,
    verticality: 0.98,
    enemyDensity: 1.28,
    movingRatio: 0.34,
    crumbleRatio: 0.3,
    hazardRatio: 0.48,
    swingHeavy: true,
    parTime: 124,
  },
  {
    id: 60,
    name: 'Les Abysses du Requin Venom',
    subtitle: 'Boss du Monde 6 · Aquatique',
    isBoss: true,
    bossKind: 'venomshark',
    segments: 1,
    gapScale: 0,
    verticality: 0,
    enemyDensity: 0,
    movingRatio: 0,
    crumbleRatio: 0,
    hazardRatio: 0,
    swingHeavy: true,
    parTime: 150,
  },

  // MONDE 7 : LE MONDE DU VOLCAN (Niveaux 61 à 70)
  {
    id: 61,
    name: 'Les Flancs de Basalte',
    subtitle: 'La lave rugit sous les falaises d’obsidienne',
    segments: 12,
    gapScale: 1.04,
    verticality: 0.78,
    enemyDensity: 1.08,
    movingRatio: 0.24,
    crumbleRatio: 0.18,
    hazardRatio: 0.34,
    swingHeavy: true,
    parTime: 92,
  },
  {
    id: 62,
    name: 'Les Chaînes du Magma',
    subtitle: 'Balance-toi au-dessus des rivières incandescentes',
    segments: 12,
    gapScale: 1.1,
    verticality: 0.84,
    enemyDensity: 1.12,
    movingRatio: 0.26,
    crumbleRatio: 0.2,
    hazardRatio: 0.38,
    swingHeavy: true,
    parTime: 96,
  },
  {
    id: 63,
    name: 'Le Pont de Cendres',
    subtitle: 'Passerelles brûlantes et braises tourbillonnantes',
    segments: 13,
    gapScale: 1.12,
    verticality: 0.86,
    enemyDensity: 1.15,
    movingRatio: 0.28,
    crumbleRatio: 0.24,
    hazardRatio: 0.42,
    swingHeavy: true,
    parTime: 100,
  },
  {
    id: 64,
    name: 'Les Geysers de Feu',
    subtitle: 'Esquive les jets de lave et les drones ardents',
    segments: 13,
    gapScale: 1.14,
    verticality: 0.88,
    enemyDensity: 1.18,
    movingRatio: 0.3,
    crumbleRatio: 0.26,
    hazardRatio: 0.44,
    swingHeavy: true,
    parTime: 104,
  },
  {
    id: 65,
    name: 'La Cheminée d’Obsidienne',
    subtitle: 'Ascension verticale vers la caldeira',
    segments: 13,
    gapScale: 1.15,
    verticality: 0.98,
    enemyDensity: 1.2,
    movingRatio: 0.3,
    crumbleRatio: 0.26,
    hazardRatio: 0.42,
    swingHeavy: false,
    parTime: 108,
  },
  {
    id: 66,
    name: 'La Forge du Cratère',
    subtitle: 'Rôdeurs volcaniques et tourelles de basalte',
    segments: 14,
    gapScale: 1.18,
    verticality: 0.9,
    enemyDensity: 1.22,
    movingRatio: 0.32,
    crumbleRatio: 0.28,
    hazardRatio: 0.46,
    swingHeavy: true,
    parTime: 112,
  },
  {
    id: 67,
    name: 'Les Colonnes de Soufre',
    subtitle: 'Précision extrême entre les flèches de lave',
    segments: 14,
    gapScale: 1.18,
    verticality: 0.94,
    enemyDensity: 1.24,
    movingRatio: 0.32,
    crumbleRatio: 0.3,
    hazardRatio: 0.48,
    swingHeavy: true,
    parTime: 116,
  },
  {
    id: 68,
    name: 'La Tempête de Braises',
    subtitle: 'Enfourche ton Dragon Araignée à travers les flammes',
    segments: 14,
    gapScale: 1.22,
    verticality: 0.94,
    enemyDensity: 1.26,
    movingRatio: 0.34,
    crumbleRatio: 0.3,
    hazardRatio: 0.48,
    swingHeavy: true,
    parTime: 120,
  },
  {
    id: 69,
    name: 'L’Antre de la Caldeira',
    subtitle: 'Dernier sprint avant le Dragon de Lave',
    segments: 15,
    gapScale: 1.24,
    verticality: 0.98,
    enemyDensity: 1.3,
    movingRatio: 0.34,
    crumbleRatio: 0.32,
    hazardRatio: 0.5,
    swingHeavy: true,
    parTime: 128,
  },
  {
    id: 70,
    name: 'Le Trône du Dragon',
    subtitle: 'Boss du Monde 7 · Le Volcan',
    isBoss: true,
    bossKind: 'dragon',
    segments: 1,
    gapScale: 0,
    verticality: 0,
    enemyDensity: 0,
    movingRatio: 0,
    crumbleRatio: 0,
    hazardRatio: 0,
    swingHeavy: true,
    parTime: 155,
  },
  // MONDE 8 : LE ROYAUME DES NUAGES (Niveaux 71 à 80)
  {
    id: 71,
    name: 'L’Escalier des Nuages',
    subtitle: 'Première ascension vers l’Olympe doré',
    segments: 13,
    gapScale: 1.15,
    verticality: 0.9,
    enemyDensity: 1.16,
    movingRatio: 0.3,
    crumbleRatio: 0.24,
    hazardRatio: 0.38,
    swingHeavy: true,
    parTime: 108,
  },
  {
    id: 72,
    name: 'Les Jardins de Marbre',
    subtitle: 'Colonnes antiques suspendues dans le ciel',
    segments: 13,
    gapScale: 1.16,
    verticality: 0.92,
    enemyDensity: 1.18,
    movingRatio: 0.3,
    crumbleRatio: 0.26,
    hazardRatio: 0.4,
    swingHeavy: true,
    parTime: 110,
  },
  {
    id: 73,
    name: 'Le Pont des Éclairs',
    subtitle: 'Balance-toi entre les anneaux de tonnerre',
    segments: 14,
    gapScale: 1.2,
    verticality: 0.94,
    enemyDensity: 1.2,
    movingRatio: 0.32,
    crumbleRatio: 0.26,
    hazardRatio: 0.42,
    swingHeavy: true,
    parTime: 114,
  },
  {
    id: 74,
    name: 'La Galerie des Vents',
    subtitle: 'Plateformes mouvantes au-dessus des cumulonimbus',
    segments: 14,
    gapScale: 1.2,
    verticality: 0.96,
    enemyDensity: 1.22,
    movingRatio: 0.36,
    crumbleRatio: 0.26,
    hazardRatio: 0.42,
    swingHeavy: true,
    parTime: 116,
  },
  {
    id: 75,
    name: 'Le Sanctuaire de la Foudre',
    subtitle: 'Arcs électriques et gardiens célestes',
    segments: 14,
    gapScale: 1.22,
    verticality: 0.96,
    enemyDensity: 1.24,
    movingRatio: 0.34,
    crumbleRatio: 0.28,
    hazardRatio: 0.46,
    swingHeavy: true,
    parTime: 118,
  },
  {
    id: 76,
    name: 'Les Arches Célestes',
    subtitle: 'Voltige haute altitude sur les nuages dorés',
    segments: 14,
    gapScale: 1.22,
    verticality: 0.98,
    enemyDensity: 1.26,
    movingRatio: 0.34,
    crumbleRatio: 0.3,
    hazardRatio: 0.48,
    swingHeavy: true,
    parTime: 120,
  },
  {
    id: 77,
    name: 'Le Parvis des Tempêtes',
    subtitle: 'Tourelles et éclairs enchaînés',
    segments: 15,
    gapScale: 1.24,
    verticality: 0.98,
    enemyDensity: 1.28,
    movingRatio: 0.36,
    crumbleRatio: 0.3,
    hazardRatio: 0.5,
    swingHeavy: true,
    parTime: 124,
  },
  {
    id: 78,
    name: 'La Voie du Mouton Éclair',
    subtitle: 'Traverse la mer de nuages à pleine vitesse',
    segments: 15,
    gapScale: 1.26,
    verticality: 1.0,
    enemyDensity: 1.3,
    movingRatio: 0.36,
    crumbleRatio: 0.3,
    hazardRatio: 0.5,
    swingHeavy: true,
    parTime: 126,
  },
  {
    id: 79,
    name: 'Les Marches de l’Olympe',
    subtitle: 'Ultime ascension avant le Trône de Zeus',
    segments: 15,
    gapScale: 1.28,
    verticality: 1.02,
    enemyDensity: 1.32,
    movingRatio: 0.36,
    crumbleRatio: 0.32,
    hazardRatio: 0.52,
    swingHeavy: true,
    parTime: 132,
  },
  {
    id: 80,
    name: 'Le Trône de Zeus',
    subtitle: 'Boss du Monde 8 · Les Nuages',
    isBoss: true,
    bossKind: 'zeus',
    segments: 1,
    gapScale: 0,
    verticality: 0,
    enemyDensity: 0,
    movingRatio: 0,
    crumbleRatio: 0,
    hazardRatio: 0,
    swingHeavy: true,
    parTime: 165,
  },
  // MONDE 9 : LA FORÊT ENCHANTÉE (Niveaux 81 à 90)
  {
    id: 81,
    name: 'La Lisière des Lucioles',
    subtitle: 'Les premiers arbres lumineux s’éveillent',
    segments: 13,
    gapScale: 1.15,
    verticality: 0.88,
    enemyDensity: 1.18,
    movingRatio: 0.28,
    crumbleRatio: 0.2,
    hazardRatio: 0.36,
    swingHeavy: true,
    parTime: 108,
  },
  {
    id: 82,
    name: 'Le Sentier des Champignons Géants',
    subtitle: 'Rebondis sur les chapeaux lumineux',
    segments: 13,
    gapScale: 1.18,
    verticality: 0.92,
    enemyDensity: 1.2,
    movingRatio: 0.3,
    crumbleRatio: 0.22,
    hazardRatio: 0.38,
    swingHeavy: true,
    parTime: 112,
  },
  {
    id: 83,
    name: 'La Clairière des Fées',
    subtitle: 'Lianes magiques et lanternes flottantes',
    segments: 14,
    gapScale: 1.2,
    verticality: 0.94,
    enemyDensity: 1.22,
    movingRatio: 0.3,
    crumbleRatio: 0.24,
    hazardRatio: 0.4,
    swingHeavy: true,
    parTime: 116,
  },
  {
    id: 84,
    name: 'Le Pont de Mousse Ancienne',
    subtitle: 'Ronces enchantées et pierres runiques',
    segments: 14,
    gapScale: 1.22,
    verticality: 0.96,
    enemyDensity: 1.24,
    movingRatio: 0.32,
    crumbleRatio: 0.26,
    hazardRatio: 0.42,
    swingHeavy: true,
    parTime: 120,
  },
  {
    id: 85,
    name: 'La Voûte d’Émeraude',
    subtitle: 'Sauts vertigineux entre les racines dorées',
    segments: 14,
    gapScale: 1.24,
    verticality: 0.98,
    enemyDensity: 1.26,
    movingRatio: 0.32,
    crumbleRatio: 0.26,
    hazardRatio: 0.44,
    swingHeavy: true,
    parTime: 124,
  },
  {
    id: 86,
    name: 'Le Jardin du Sac Fleur',
    subtitle: 'Pollen étincelant et vents parfumés',
    segments: 15,
    gapScale: 1.25,
    verticality: 1.0,
    enemyDensity: 1.28,
    movingRatio: 0.34,
    crumbleRatio: 0.28,
    hazardRatio: 0.46,
    swingHeavy: true,
    parTime: 126,
  },
  {
    id: 87,
    name: 'Le Nid du Faucon',
    subtitle: 'Surplombe la canopée lumineuse',
    segments: 15,
    gapScale: 1.26,
    verticality: 1.02,
    enemyDensity: 1.3,
    movingRatio: 0.36,
    crumbleRatio: 0.28,
    hazardRatio: 0.48,
    swingHeavy: true,
    parTime: 130,
  },
  {
    id: 88,
    name: 'La Source de la Licorne',
    subtitle: 'Poussière d’étoiles et reflets nacrés',
    segments: 15,
    gapScale: 1.28,
    verticality: 1.04,
    enemyDensity: 1.32,
    movingRatio: 0.36,
    crumbleRatio: 0.3,
    hazardRatio: 0.5,
    swingHeavy: true,
    parTime: 134,
  },
  {
    id: 89,
    name: 'Les Arches des Épines',
    subtitle: 'Ultime traversée avant le Bosquet',
    segments: 16,
    gapScale: 1.3,
    verticality: 1.04,
    enemyDensity: 1.35,
    movingRatio: 0.38,
    crumbleRatio: 0.32,
    hazardRatio: 0.52,
    swingHeavy: true,
    parTime: 138,
  },
  {
    id: 90,
    name: 'Le Bosquet du Hérisson',
    subtitle: 'Boss Final · Monde 9 · Forêt Enchantée',
    isBoss: true,
    bossKind: 'hedgehog',
    segments: 1,
    gapScale: 0,
    verticality: 0,
    enemyDensity: 0,
    movingRatio: 0,
    crumbleRatio: 0,
    hazardRatio: 0,
    swingHeavy: true,
    parTime: 170,
  },
];

function createSeededRandom(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeEnemy(
  id: string,
  kind: EnemyKind,
  x: number,
  y: number,
  patrolMinX: number,
  patrolMaxX: number,
  difficulty: number
): Enemy {
  const hpBonus = difficulty >= 11 ? 1 : 0;
  const spec =
    kind === 'drone'
      ? { w: 40, h: 32, hp: 2 + hpBonus, vx: 82 + difficulty * 3 }
      : kind === 'turret'
      ? { w: 38, h: 42, hp: 3 + hpBonus, vx: 0 }
      : kind === 'stalker'
      ? { w: 42, h: 46, hp: 3 + hpBonus, vx: 125 + difficulty * 3 }
      : { w: 36, h: 52, hp: 3 + hpBonus, vx: 70 + difficulty * 2 };

  return {
    id,
    kind,
    x,
    y,
    w: spec.w,
    h: spec.h,
    vx: spec.vx,
    vy: 0,
    hp: spec.hp,
    maxHp: spec.hp,
    patrolMinX,
    patrolMaxX,
    baseY: y,
    facing: 1,
    state: 'patrol',
    stateTimer: 0,
    webbedTimer: 0,
    attackCooldown: 1.2 + Math.random() * 0.9,
    flashTimer: 0,
    alive: true,
    animTime: Math.random() * 6,
  };
}

function getWorldAndBiome(levelId: number): {
  world: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
  biome: BiomeId;
} {
  const world: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 =
    levelId <= 10
      ? 1
      : levelId <= 20
      ? 2
      : levelId <= 30
      ? 3
      : levelId <= 40
      ? 4
      : levelId <= 50
      ? 5
      : levelId <= 60
      ? 6
      : levelId <= 70
      ? 7
      : levelId <= 80
      ? 8
      : 9;
  const biome: BiomeId =
    world === 1
      ? 'city'
      : world === 2
      ? 'jungle'
      : world === 3
      ? 'snow'
      : world === 4
      ? 'desert'
      : world === 5
      ? 'jurassic'
      : world === 6
      ? 'aquatic'
      : world === 7
      ? 'volcano'
      : world === 8
      ? 'cloud'
      : 'forest';
  return { world, biome };
}

function getBiomePalette(biome: BiomeId): {
  solidKind: PlatformKind;
  ledgeKind: PlatformKind;
  anchorKind: SwingAnchor['kind'];
  anchorKindAlt: SwingAnchor['kind'];
  hazardKind: (rand: () => number) => Hazard['kind'];
  decors: Platform['decor'][];
  accentDecor: Platform['decor'];
  checkpointDecor: Platform['decor'];
} {
  if (biome === 'city') {
    return {
      solidKind: 'roof',
      ledgeKind: 'steel',
      anchorKind: 'beam',
      anchorKindAlt: 'lamp',
      hazardKind: () => 'electric',
      decors: ['watertower', 'antenna', 'billboard', 'crane', 'none'],
      accentDecor: 'antenna',
      checkpointDecor: 'billboard',
    };
  }
  if (biome === 'jungle') {
    return {
      solidKind: 'ruin',
      ledgeKind: 'moss',
      anchorKind: 'vine',
      anchorKindAlt: 'vine',
      hazardKind: (r) => (r() < 0.5 ? 'thorns' : 'acid'),
      decors: ['vines', 'mushrooms', 'lantern', 'none'],
      accentDecor: 'mushrooms',
      checkpointDecor: 'lantern',
    };
  }
  if (biome === 'snow') {
    return {
      solidKind: 'snowroof',
      ledgeKind: 'ice',
      anchorKind: 'icicle',
      anchorKindAlt: 'icicle',
      hazardKind: () => 'icicles',
      decors: ['pine', 'snowman', 'lampost', 'none'],
      accentDecor: 'snowman',
      checkpointDecor: 'lampost',
    };
  }
  if (biome === 'desert') {
    return {
      solidKind: 'sandstone',
      ledgeKind: 'dune',
      anchorKind: 'banner',
      anchorKindAlt: 'banner',
      hazardKind: () => 'spikes',
      decors: ['cactus', 'obelisk', 'banner', 'none'],
      accentDecor: 'cactus',
      checkpointDecor: 'banner',
    };
  }
  if (biome === 'jurassic') {
    return {
      solidKind: 'fossil',
      ledgeKind: 'fern',
      anchorKind: 'branch',
      anchorKindAlt: 'branch',
      hazardKind: () => 'lava',
      decors: ['fern', 'volcano_rock', 'dino_egg', 'none'],
      accentDecor: 'fern',
      checkpointDecor: 'dino_egg',
    };
  }
  if (biome === 'aquatic') {
    return {
      solidKind: 'coral',
      ledgeKind: 'kelp',
      anchorKind: 'buoy',
      anchorKindAlt: 'buoy',
      hazardKind: () => 'jellyfish',
      decors: ['coral', 'shell', 'seaweed', 'none'],
      accentDecor: 'seaweed',
      checkpointDecor: 'shell',
    };
  }
  if (biome === 'volcano') {
    return {
      solidKind: 'obsidian',
      ledgeKind: 'basalt',
      anchorKind: 'chain',
      anchorKindAlt: 'chain',
      hazardKind: () => 'lava',
      decors: ['obsidian_spire', 'volcano_vent', 'ember_pot', 'none'],
      accentDecor: 'volcano_vent',
      checkpointDecor: 'ember_pot',
    };
  }
  if (biome === 'cloud') {
    return {
      solidKind: 'cloud',
      ledgeKind: 'marble',
      anchorKind: 'thunder_ring',
      anchorKindAlt: 'thunder_ring',
      hazardKind: () => 'lightning_arc',
      decors: ['pillar', 'cloud_puff', 'lightning_rod', 'none'],
      accentDecor: 'lightning_rod',
      checkpointDecor: 'cloud_puff',
    };
  }
  return {
    solidKind: 'mossy_wood',
    ledgeKind: 'mushroom_cap',
    anchorKind: 'magic_vine',
    anchorKindAlt: 'magic_vine',
    hazardKind: () => 'bramble',
    decors: ['glow_shroom', 'fairy_lantern', 'rune_stone', 'none'],
    accentDecor: 'glow_shroom',
    checkpointDecor: 'fairy_lantern',
  };
}

function buildBossLevel(meta: LevelMeta): LevelDef {
  const { world, biome } = getWorldAndBiome(meta.id);
  const pal = getBiomePalette(biome);
  const floorY = 660;
  const arenaW = 1320;
  const moveSpd = 0.95 + (world - 1) * 0.11;

  // 3-Tier Vertical Boss Arena: Ground + Mid Balconies + High Perches + Moving Sky Bridge + Vertical Lift
  const platforms: Platform[] = [
    {
      id: 'boss-floor',
      x: 0,
      y: floorY,
      w: arenaW,
      h: 260,
      kind: pal.solidKind,
      baseX: 0,
      baseY: floorY,
      decor: pal.decors[0],
    },
    {
      id: 'boss-left-wall',
      x: -44,
      y: -260,
      w: 60,
      h: floorY + 420,
      kind: biome === 'city' ? 'steel' : pal.solidKind,
      baseX: -44,
      baseY: -260,
      decor: 'none',
    },
    {
      id: 'boss-right-wall',
      x: arenaW - 16,
      y: -260,
      w: 60,
      h: floorY + 420,
      kind: biome === 'city' ? 'steel' : pal.solidKind,
      baseX: arenaW - 16,
      baseY: -260,
      decor: 'none',
    },
    // Tier 1: Mid-level flanking ledges (one-way pass-through)
    {
      id: 'boss-ledge-l',
      x: 96,
      y: floorY - 135,
      w: 220,
      h: 26,
      kind: pal.ledgeKind,
      baseX: 96,
      baseY: floorY - 135,
      decor: pal.accentDecor,
    },
    {
      id: 'boss-ledge-r',
      x: arenaW - 316,
      y: floorY - 135,
      w: 220,
      h: 26,
      kind: pal.ledgeKind,
      baseX: arenaW - 316,
      baseY: floorY - 135,
      decor: pal.checkpointDecor,
    },
    // Tier 2: High aerial perches for vertical dodging and rain-down attacks
    {
      id: 'boss-high-l',
      x: 180,
      y: floorY - 275,
      w: 190,
      h: 26,
      kind: pal.ledgeKind,
      baseX: 180,
      baseY: floorY - 275,
      decor: 'none',
    },
    {
      id: 'boss-high-r',
      x: arenaW - 370,
      y: floorY - 275,
      w: 190,
      h: 26,
      kind: pal.ledgeKind,
      baseX: arenaW - 370,
      baseY: floorY - 275,
      decor: 'none',
    },
    // Tier 2.5: Center moving horizontal sky-bridge
    {
      id: 'boss-ledge-mid',
      x: arenaW / 2 - 110,
      y: floorY - 220,
      w: 220,
      h: 26,
      kind: 'moving',
      moveAxis: 'x',
      moveRange: 135,
      moveSpeed: moveSpd,
      movePhase: 0,
      baseX: arenaW / 2 - 110,
      baseY: floorY - 220,
      decor: biome === 'jungle' ? 'lantern' : biome === 'forest' ? 'fairy_lantern' : 'none',
    },
    // Tier 3: Top crown platform high in the skyline
    {
      id: 'boss-crown',
      x: arenaW / 2 - 95,
      y: floorY - 395,
      w: 190,
      h: 24,
      kind: pal.ledgeKind,
      baseX: arenaW / 2 - 95,
      baseY: floorY - 395,
      decor: 'none',
    },
  ];

  const anchors: SwingAnchor[] = [
    { id: 'ba-1', x: 250, y: floorY - 430, kind: pal.anchorKind },
    { id: 'ba-2', x: arenaW / 2, y: floorY - 520, kind: pal.anchorKindAlt },
    { id: 'ba-3', x: arenaW - 250, y: floorY - 430, kind: pal.anchorKind },
    { id: 'ba-4', x: 460, y: floorY - 340, kind: pal.anchorKindAlt },
    { id: 'ba-5', x: arenaW - 460, y: floorY - 340, kind: pal.anchorKindAlt },
  ];

  const pickups: Pickup[] = [
    { id: 'bp-h1', x: 206, y: floorY - 175, kind: 'health', collected: false, bobOffset: 0 },
    { id: 'bp-h2', x: arenaW - 206, y: floorY - 175, kind: 'health', collected: false, bobOffset: 2.1 },
    { id: 'bp-w1', x: arenaW / 2, y: floorY - 435, kind: 'web', collected: false, bobOffset: 1.0 },
    { id: 'bp-t1', x: 275, y: floorY - 315, kind: 'token', collected: false, bobOffset: 0.4 },
    { id: 'bp-t2', x: arenaW / 2, y: floorY - 265, kind: 'token', collected: false, bobOffset: 1.4 },
    { id: 'bp-t3', x: arenaW - 275, y: floorY - 315, kind: 'token', collected: false, bobOffset: 2.4 },
  ];

  return {
    id: meta.id,
    world,
    biome,
    name: meta.name,
    subtitle: meta.subtitle,
    isBoss: true,
    bossKind: meta.bossKind,
    width: arenaW,
    height: 880,
    minY: -180,
    killY: 1020,
    spawnX: 160,
    spawnY: floorY - 64,
    platforms,
    anchors,
    hazards: [],
    pickups,
    checkpoints: [],
    enemies: [],
    exit: { x: arenaW - 140, y: floorY - 110, w: 68, h: 110, active: false },
    parTime: meta.parTime,
    totalTokens: 3,
    bossSpawn: {
      x: arenaW - 280,
      y:
        meta.bossKind === 'goblin' || meta.bossKind === 'dragon' || meta.bossKind === 'zeus'
          ? 240
          : floorY - 120,
      arenaLeft: 60,
      arenaRight: arenaW - 60,
      arenaFloor: floorY,
    },
  };
}

export function buildLevel(levelId: number): LevelDef {
  const clamped = Math.max(1, Math.min(90, levelId));
  const meta = LEVEL_METADATA[clamped - 1];
  if (meta.isBoss) {
    return buildBossLevel(meta);
  }

  const { world, biome } = getWorldAndBiome(meta.id);
  const pal = getBiomePalette(biome);
  const rand = createSeededRandom(
    meta.id * 97 +
      (world === 9
        ? 10429
        : world === 8
        ? 8893
        : world === 7
        ? 7193
        : world === 6
        ? 5557
        : world === 5
        ? 4111
        : world === 4
        ? 2719
        : world === 3
        ? 1499
        : world === 2
        ? 733
        : 11)
  );

  const platforms: Platform[] = [];
  const anchors: SwingAnchor[] = [];
  const hazards: Hazard[] = [];
  const pickups: Pickup[] = [];
  const checkpoints: Checkpoint[] = [];
  const enemies: Enemy[] = [];

  let uid = 0;
  const nextId = (prefix: string) => `${prefix}-${uid++}`;

  const pickDecor = () => pal.decors[Math.floor(rand() * pal.decors.length)];
  const pickAnchorKind = () => (rand() < 0.5 ? pal.anchorKind : pal.anchorKindAlt);

  const addSolidBuilding = (
    x: number,
    y: number,
    w: number,
    decor: Platform['decor'] = pickDecor(),
    kind: PlatformKind = pal.solidKind
  ) => {
    platforms.push({
      id: nextId('ps'),
      x: Math.round(x),
      y: Math.round(y),
      w: Math.round(w),
      h: 480, // Extended to killY at the end so skyscrapers reach all the way down
      kind,
      baseX: Math.round(x),
      baseY: Math.round(y),
      decor,
    });
  };

  const addLedge = (
    x: number,
    y: number,
    w: number,
    kind: PlatformKind = pal.ledgeKind,
    decor: Platform['decor'] = 'none'
  ) => {
    platforms.push({
      id: nextId('pl'),
      x: Math.round(x),
      y: Math.round(y),
      w: Math.round(w),
      h: 26, // <= 36 -> one-way pass-through from below for fluid vertical climbing!
      kind,
      baseX: Math.round(x),
      baseY: Math.round(y),
      decor,
    });
  };

  const addMovingPlatform = (
    x: number,
    y: number,
    w: number,
    axis: 'x' | 'y',
    range: number,
    speed: number
  ) => {
    platforms.push({
      id: nextId('pm'),
      x: Math.round(x),
      y: Math.round(y),
      w: Math.round(w),
      h: 26,
      kind: 'moving',
      moveAxis: axis,
      moveRange: Math.round(range),
      moveSpeed: speed,
      movePhase: rand() * Math.PI * 2,
      baseX: Math.round(x),
      baseY: Math.round(y),
      decor: 'none',
    });
  };

  const addAnchor = (x: number, y: number) => {
    anchors.push({
      id: nextId('a'),
      x: Math.round(x),
      y: Math.round(y),
      kind: pickAnchorKind(),
    });
  };

  const addPickup = (x: number, y: number, kind: Pickup['kind'] = 'token') => {
    pickups.push({
      id: nextId('pk'),
      x: Math.round(x),
      y: Math.round(y),
      kind,
      collected: false,
      bobOffset: rand() * 5.2,
    });
  };

  const addGroundEnemy = (platX: number, platY: number, platW: number) => {
    if (platW < 190) return;
    const roll = rand();
    let kindE: EnemyKind = 'thug';
    if (world >= 2 && roll < 0.44) kindE = 'stalker';
    else if (roll > 0.72) kindE = 'turret';
    const ex = platX + platW * (0.45 + rand() * 0.2);
    const ey = platY - (kindE === 'turret' ? 42 : kindE === 'stalker' ? 46 : 52);
    enemies.push(makeEnemy(nextId('eng'), kindE, ex, ey, platX + 22, platX + platW - 56, meta.id));
  };

  const addDrone = (cx: number, cy: number, span: number) => {
    enemies.push(makeEnemy(nextId('end'), 'drone', cx, cy, cx - span * 0.5, cx + span * 0.5, meta.id));
  };

  const addHazardStrip = (platX: number, platY: number, platW: number) => {
    if (platW < 250) return;
    const hw = Math.min(76, platW * 0.26);
    hazards.push({
      id: nextId('hz'),
      x: Math.round(platX + platW * 0.5 - hw * 0.5),
      y: Math.round(platY - 14),
      w: Math.round(hw),
      h: 16,
      kind: pal.hazardKind(rand),
      pulseOffset: rand() * 5,
    });
  };

  // ==================== 1. STARTING MULTI-LEVEL ROOFTOP ====================
  let cursorX = 0;
  let cursorY = 560;
  addSolidBuilding(0, cursorY, 400, pal.decors[0]);

  // Immediate elevated terrace right above spawn so verticality is visible on frame 1!
  addLedge(195, cursorY - 115, 165, pal.ledgeKind, pal.accentDecor);
  addPickup(235, cursorY - 155, 'token');
  addPickup(280, cursorY - 155, 'token');
  addPickup(325, cursorY - 155, 'token');
  addPickup(155, cursorY - 46, 'token');

  cursorX = 400;
  const checkpointAt = Math.floor(meta.segments / 2);

  // Macro vertical altitude envelope: levels climb high into the skyline (y = -240..80)
  // and dive into deep valleys (y = 600..740) rather than staying flat!
  const MIN_SKY_Y = -230;
  const MAX_VALLEY_Y = 710;

  type SetPiece =
    | 'tower_climb'
    | 'vertical_shaft'
    | 'split_tiers'
    | 'sky_drop'
    | 'elevated_bridges'
    | 'checkpoint_plaza';

  let lastPiece: SetPiece | null = null;

  for (let i = 0; i < meta.segments; i++) {
    const isCheckpointSeg = i === checkpointAt;

    // Choose architectural set-piece based on current elevation & variety
    let piece: SetPiece;
    if (isCheckpointSeg) {
      piece = 'checkpoint_plaza';
    } else if (i === 0) {
      // Open every level immediately with a bold vertical structure!
      piece = meta.id % 2 === 1 ? 'tower_climb' : 'split_tiers';
    } else if (cursorY <= 40) {
      // High in the skyline -> thrilling sky dive or multi-tier high bridge
      piece = rand() < 0.7 ? 'sky_drop' : 'split_tiers';
    } else if (cursorY >= 570) {
      // Deep in a valley -> big vertical ascent!
      const r = rand();
      piece = r < 0.48 ? 'tower_climb' : r < 0.8 ? 'vertical_shaft' : 'elevated_bridges';
    } else {
      // Mid altitude -> rich mix of vertical climbs, shafts, multi-tier hubs, bridges & drops
      const pool: SetPiece[] = [
        'tower_climb',
        'split_tiers',
        'vertical_shaft',
        'sky_drop',
        'elevated_bridges',
      ].filter((p) => p !== lastPiece) as SetPiece[];
      piece = pool[Math.floor(rand() * pool.length)];
    }
    lastPiece = piece;

    // ==================== SET-PIECE A: TOWER CLIMB (+220 to +330 px ascent) ====================
    if (piece === 'tower_climb') {
      const approachGap = Math.round(92 + rand() * 48);
      const climbSteps = cursorY > 220 ? (rand() < 0.55 ? 3 : 2) : 2;
      const stepH = Math.round(96 + rand() * 18); // Always <= 114 px -> crisp single/double jump!
      const totalClimb = climbSteps * stepH;
      const topY = Math.max(MIN_SKY_Y, cursorY - totalClimb);
      const actualClimb = cursorY - topY;

      // Base courtyard / scaffolding foot
      const footX = cursorX + approachGap;
      const footW = 240;
      addSolidBuilding(footX, cursorY, footW, 'none');

      // Rising skyscraper / cliff tower right behind the courtyard
      const towerX = footX + footW - 18;
      const towerW = Math.round(270 + rand() * 130);
      addSolidBuilding(towerX, topY, towerW, pickDecor());

      // Staggered zigzag balconies climbing up the side of the tower (one-way pass-through)
      for (let s = 1; s <= climbSteps; s++) {
        const ly = cursorY - Math.round((actualClimb * s) / (climbSteps + 0.15));
        const isLeft = s % 2 === 1;
        const lx = isLeft ? footX + 18 : footX + 102;
        const lw = 122;
        addLedge(lx, ly, lw, pal.ledgeKind, s === climbSteps ? pal.accentDecor : 'none');
        addPickup(lx + lw * 0.5, ly - 38, 'token');
      }

      // High overhead swing anchor so Spider-Man can also sling straight to the roof!
      addAnchor(footX + footW * 0.55, topY - 125);
      addPickup(footX + footW * 0.72, topY - 45, 'token');

      // Optional penthouse upper perch above the tower roof
      if (rand() < 0.65) {
        const perchW = 145;
        const perchX = towerX + (towerW - perchW) * 0.5;
        const perchY = topY - 118;
        addLedge(perchX, perchY, perchW, pal.ledgeKind, pal.accentDecor);
        addPickup(perchX + perchW * 0.5, perchY - 38, rand() < 0.45 ? 'health' : 'web');
      }

      // Enemies on foot and summit
      if (rand() < meta.enemyDensity * 0.75) {
        addGroundEnemy(towerX, topY, towerW);
      }
      if (rand() < meta.enemyDensity * 0.55) {
        addDrone(towerX + towerW * 0.4, topY - 125, 220);
      }
      if (rand() < meta.hazardRatio * 0.75) {
        addHazardStrip(towerX, topY, towerW);
      }

      cursorX = towerX + towerW;
      cursorY = topY;
      continue;
    }

    // ==================== SET-PIECE B: VERTICAL WALL-JUMP CHIMNEY / SHAFT ====================
    if (piece === 'vertical_shaft') {
      const entryGap = Math.round(128 + rand() * 34);
      const climbH = Math.round(250 + rand() * 95);
      const topY = Math.max(MIN_SKY_Y, cursorY - climbH);
      const realClimb = cursorY - topY;
      const shaftGap = 210; // Ideal Spider-Man wall-jump width!

      // Solid shaft floor so you never fall out while learning the climb
      const floorStartX = cursorX + entryGap;
      const shaftFloorW = shaftGap + 150;
      addSolidBuilding(floorStartX, cursorY + 18, shaftFloorW, 'none');

      // Left overhead chimney wall (leaves a generous 120 px doorway at the bottom to enter!)
      const leftWallX = floorStartX + 18;
      const leftWallW = 54;
      const leftWallBottom = cursorY - 102;
      const leftWallTop = topY + 26;
      if (leftWallBottom - leftWallTop >= 85) {
        platforms.push({
          id: nextId('pw'),
          x: Math.round(leftWallX),
          y: Math.round(leftWallTop),
          w: leftWallW,
          h: Math.round(leftWallBottom - leftWallTop),
          kind: biome === 'city' ? 'steel' : pal.solidKind,
          baseX: Math.round(leftWallX),
          baseY: Math.round(leftWallTop),
          decor: 'none',
        });
      }

      // Right rising tower (forms the right wall of the chimney + high exit rooftop!)
      const rightTowerX = leftWallX + leftWallW + shaftGap;
      const rightTowerW = Math.round(250 + rand() * 110);
      addSolidBuilding(rightTowerX, topY, rightTowerW, pickDecor());

      // Alternating inner one-way ledges + vertical climb tokens inside the shaft
      const ledgeSteps = Math.max(2, Math.ceil(realClimb / 102));
      for (let s = 1; s <= ledgeSteps; s++) {
        const ly = cursorY - Math.round((realClimb * s) / (ledgeSteps + 0.15));
        const onRight = s % 2 === 1;
        const lw = 96;
        const lx = onRight ? rightTowerX - lw - 4 : leftWallX + leftWallW + 4;
        addLedge(lx, ly, lw, pal.ledgeKind);
        addPickup(lx + lw * 0.5, ly - 36, 'token');
      }

      // Optional vertical elevator centered cleanly in the entry gap for effortless alternate climb
      addMovingPlatform(
        cursorX + Math.round((entryGap - 96) * 0.5),
        (cursorY + topY) * 0.5 + 10,
        96,
        'y',
        Math.min(130, realClimb * 0.45),
        1.15 + world * 0.06
      );

      // Overhead swing anchor right above the shaft summit for stylish Spider-Man exit!
      addAnchor(rightTowerX - shaftGap * 0.45, topY - 135);
      addPickup(rightTowerX + 64, topY - 46, 'token');

      if (rand() < meta.enemyDensity * 0.72) {
        addGroundEnemy(rightTowerX, topY, rightTowerW);
      }
      if (rand() < meta.enemyDensity * 0.5) {
        addDrone(rightTowerX + rightTowerW * 0.5, topY - 120, 200);
      }

      cursorX = rightTowerX + rightTowerW;
      cursorY = topY;
      continue;
    }

    // ==================== SET-PIECE C: 3-TIER SPLIT PATH (HIGH / MID / LOW) ====================
    if (piece === 'split_tiers') {
      const gapIn = Math.round(105 + rand() * 55);
      const startX = cursorX + gapIn;
      const spanW = Math.round(620 + rand() * 140);

      const lowY = Math.min(MAX_VALLEY_Y, cursorY + Math.round(105 + rand() * 35));
      const midY = cursorY - 10;
      const highY = Math.max(MIN_SKY_Y, cursorY - Math.round(145 + rand() * 30));

      // Anchor over entry gap for players aiming straight for the High Route
      addAnchor(cursorX + gapIn * 0.5, highY - 105);

      // TIER 1 (LOW): Continuous solid street/canyon floor underneath (no cheap bottomless pit!)
      addSolidBuilding(startX, lowY, spanW, pickDecor());
      if (rand() < meta.hazardRatio * 0.85) {
        addHazardStrip(startX + 40, lowY, spanW - 140);
      }
      if (rand() < meta.enemyDensity * 0.8) {
        addGroundEnemy(startX + 20, lowY, spanW - 130);
      }
      addPickup(startX + spanW * 0.35, lowY - 42, 'token');
      addPickup(startX + spanW * 0.6, lowY - 42, 'token');

      // TIER 2 (MID): Two elevated one-way walkways + middle bridge
      const midW1 = Math.round(spanW * 0.34);
      const midW2 = Math.round(spanW * 0.34);
      addLedge(startX + 18, midY, midW1, pal.ledgeKind, pal.accentDecor);
      addLedge(startX + spanW - midW2 - 18, midY - 18, midW2, pal.ledgeKind);
      addPickup(startX + 18 + midW1 * 0.5, midY - 40, 'token');
      if (rand() < meta.enemyDensity * 0.7) {
        addGroundEnemy(startX + spanW - midW2 - 18, midY - 18, midW2);
      }

      // TIER 3 (HIGH SKYLINE): High aerial balconies + overhead swing anchor + bonus reward!
      const hiW1 = 155;
      const hiW2 = 165;
      const hiX1 = startX + 75;
      const hiX2 = startX + spanW - hiW2 - 65;
      addLedge(hiX1, highY, hiW1, pal.ledgeKind);
      addLedge(hiX2, highY - 22, hiW2, pal.ledgeKind, pal.accentDecor);
      addAnchor(startX + spanW * 0.5, highY - 155);
      addPickup(hiX1 + hiW1 * 0.5, highY - 42, 'token');
      addPickup(startX + spanW * 0.5, highY - 45, 'token');
      addPickup(hiX2 + hiW2 * 0.5, highY - 62, rand() < 0.45 ? 'health' : 'web');

      // Vertical elevator at the far right connecting Low -> Mid -> High seamlessly!
      const liftY = Math.round((lowY + highY) * 0.5);
      const liftRange = Math.max(60, Math.round((lowY - highY) * 0.44));
      addMovingPlatform(startX + spanW + 24, liftY, 118, 'y', liftRange, 1.2 + world * 0.05);

      if (rand() < meta.enemyDensity * 0.6) {
        addDrone(startX + spanW * 0.5, midY - 85, 260);
      }

      // Next section continues from either the mid or high elevation!
      cursorX = startX + spanW + 150;
      cursorY = rand() < 0.55 ? midY - 18 : highY - 12;
      continue;
    }

    // ==================== SET-PIECE D: SKY-DIVE & WEB-SWING CASCADE (Descent) ====================
    if (piece === 'sky_drop') {
      const steps = 3;
      const stepDrop = Math.round(92 + rand() * 34);
      let sx = cursorX;
      let sy = cursorY;

      // High optional "Spider-Swing Express" perch for players who stay aloft!
      const expressX = sx + 280;
      const expressY = Math.max(MIN_SKY_Y, sy - 65);
      addLedge(expressX, expressY, 155, pal.ledgeKind, pal.accentDecor);
      addAnchor(sx + 165, expressY - 130);
      addAnchor(expressX + 210, expressY - 110);
      addPickup(expressX + 78, expressY - 40, rand() < 0.5 ? 'web' : 'health');

      for (let d = 0; d < steps; d++) {
        const g = Math.round(115 + rand() * 55);
        const w = Math.round(180 + rand() * 85);
        const ny = Math.min(MAX_VALLEY_Y, sy + stepDrop);
        const nx = sx + g;

        // Alternate solid rooftops and thin aerial decks on the way down
        if (d === steps - 1 || d === 0) {
          addSolidBuilding(nx, ny, w, d === steps - 1 ? pickDecor() : 'none');
        } else {
          addLedge(nx, ny, w, rand() < meta.crumbleRatio ? 'crumble' : pal.ledgeKind);
        }

        // Cascading token diagonal arc while diving!
        addPickup(sx + g * 0.5, sy + stepDrop * 0.35 - 38, 'token');
        addPickup(nx + w * 0.5, ny - 42, 'token');

        if (d === 1) {
          addAnchor(nx + w * 0.5, ny - 210);
        }
        if (d === steps - 1 && rand() < meta.enemyDensity * 0.78) {
          addGroundEnemy(nx, ny, w);
        }

        sx = nx + w;
        sy = ny;
      }

      if (rand() < meta.enemyDensity * 0.55) {
        addDrone(sx - 240, sy - 150, 240);
      }

      cursorX = sx;
      cursorY = sy;
      continue;
    }

    // ==================== SET-PIECE E: CHECKPOINT DOUBLE-DECK PLAZA ====================
    if (piece === 'checkpoint_plaza') {
      const gap = Math.round(110 + rand() * 45);
      const px = cursorX + gap;
      const py = Math.max(120, Math.min(540, cursorY - Math.round((rand() - 0.5) * 90)));
      const pw = 380;

      addAnchor(cursorX + gap * 0.5, Math.min(cursorY, py) - 165);
      addSolidBuilding(px, py, pw, pal.checkpointDecor);

      // Upper observation balcony above the checkpoint!
      const deckW = 190;
      const deckX = px + (pw - deckW) * 0.5;
      const deckY = py - 125;
      addLedge(deckX, deckY, deckW, pal.ledgeKind, pal.accentDecor);
      addPickup(deckX + 55, deckY - 38, 'token');
      addPickup(deckX + deckW - 55, deckY - 38, 'web');

      checkpoints.push({
        id: `cp-${i}`,
        x: px + pw * 0.5,
        y: py,
        activated: false,
      });
      addPickup(px + pw * 0.5 + 70, py - 42, 'health');
      addPickup(px + 68, py - 42, 'token');

      cursorX = px + pw;
      cursorY = py;
      continue;
    }

    // ==================== SET-PIECE F: ELEVATED BRIDGES & VERTICAL LIFTS ====================
    {
      const gap1 = Math.round(110 + rand() * 55);
      const liftX = cursorX + gap1;
      const deltaClimb = Math.round((rand() < 0.6 ? -1 : 1) * (110 + rand() * 90));
      const targetY = Math.max(MIN_SKY_Y + 40, Math.min(MAX_VALLEY_Y - 60, cursorY + deltaClimb));

      // Vertical elevator bridging the altitude change
      const midLiftY = Math.round((cursorY + targetY) * 0.5);
      const liftRange = Math.max(58, Math.min(125, Math.abs(targetY - cursorY) * 0.52 + 28));
      addMovingPlatform(liftX, midLiftY, 138, 'y', liftRange, 1.15 + rand() * 0.45 + world * 0.05);
      addAnchor(liftX + 68, Math.min(cursorY, targetY) - 165);
      addPickup(liftX + 68, midLiftY - liftRange - 36, 'token');

      // Lower safety / risk alley beneath the chasm with bonus tokens
      const underY = Math.min(MAX_VALLEY_Y, Math.max(cursorY, targetY) + 125);
      addLedge(liftX - 20, underY, 195, rand() < meta.crumbleRatio ? 'crumble' : pal.ledgeKind);
      addPickup(liftX + 75, underY - 38, 'token');

      // Elevated destination rooftop + stacked upper balcony
      const landGap = Math.round(105 + rand() * 45);
      const landX = liftX + 138 + landGap;
      const landW = Math.round(250 + rand() * 115);
      addSolidBuilding(landX, targetY, landW, pickDecor());
      addPickup(landX + landW * 0.35, targetY - 42, 'token');

      const topDeckW = 145;
      const topDeckX = landX + (landW - topDeckW) * 0.5;
      const topDeckY = targetY - 124;
      addLedge(topDeckX, topDeckY, topDeckW, pal.ledgeKind, pal.accentDecor);
      addPickup(topDeckX + topDeckW * 0.5, topDeckY - 38, rand() < 0.4 ? 'health' : 'token');

      if (rand() < meta.enemyDensity * 0.78) {
        addGroundEnemy(landX, targetY, landW);
      }
      if (rand() < meta.enemyDensity * 0.55) {
        addDrone(landX + landW * 0.5, topDeckY - 95, 220);
      }
      if (rand() < meta.hazardRatio * 0.8) {
        addHazardStrip(landX, targetY, landW);
      }

      cursorX = landX + landW;
      cursorY = targetY;
    }
  }

  // ==================== FINAL CLIMACTIC ELEVATED EXIT TOWER ====================
  const exitGap = 125;
  const exitRise = 110;
  const exitX = cursorX + exitGap + 95;
  const exitY = Math.max(MIN_SKY_Y + 40, Math.min(540, cursorY - exitRise));
  const exitW = 370;

  // Stepping balcony + heroic final swing anchor up to the Victory Tower
  addLedge(cursorX + 60, (cursorY + exitY) * 0.5 + 10, 120, pal.ledgeKind);
  addAnchor(cursorX + exitGap * 0.75, exitY - 145);
  addPickup(cursorX + 120, (cursorY + exitY) * 0.5 - 32, 'token');
  addSolidBuilding(exitX, exitY, exitW, pal.decors[0]);

  // ==================== COMPUTE DYNAMIC VERTICAL BOUNDS & GROUND ALL TOWERS ====================
  let minYFound = 460;
  let maxYFound = 640;
  for (const p of platforms) {
    if (p.y < minYFound) minYFound = p.y;
    if (p.y > maxYFound) maxYFound = p.y;
  }
  for (const a of anchors) {
    if (a.y < minYFound) minYFound = a.y;
  }

  const levelHeight = Math.max(880, Math.round(maxYFound + 260));
  const killY = Math.max(1020, Math.round(maxYFound + 320));
  const minY = Math.min(-180, Math.round(minYFound - 190));

  // Stretch every solid building/tower downward so it visually reaches deep below killY!
  for (const p of platforms) {
    if (p.h >= 200) {
      p.h = Math.max(p.h, killY - p.y + 140);
    }
  }

  const totalTokens = pickups.filter((p) => p.kind === 'token').length;

  return {
    id: meta.id,
    world,
    biome,
    name: meta.name,
    subtitle: meta.subtitle,
    isBoss: false,
    width: exitX + exitW,
    height: levelHeight,
    minY,
    killY,
    spawnX: 95,
    spawnY: 480,
    platforms,
    anchors,
    hazards,
    pickups,
    checkpoints,
    enemies,
    exit: {
      x: exitX + exitW - 130,
      y: exitY - 118,
      w: 68,
      h: 118,
      active: true,
    },
    parTime: Math.round(meta.parTime * 1.2),
    totalTokens,
  };
}

