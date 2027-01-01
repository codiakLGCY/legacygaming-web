export interface GameArtOverride {
  /** Exact Steam App ID for a 100% locked SteamGridDB match */
  steamAppId?: number;
  /** Better search term for SteamGridDB (e.g., "Grand Theft Auto VI") */
  searchName?: string;
  /** Optional direct URLs if you want to pin custom art manually */
  heroUrl?: string;
  logoUrl?: string;
  iconUrl?: string;
}

/**
 * Keyed by Game Hub / Radar slug.
 */
export const GAME_OVERRIDES: Record<string, GameArtOverride> = {
  'gta-6': {
    searchName: 'Grand Theft Auto VI'
  },
  'gta-vi': {
    searchName: 'Grand Theft Auto VI'
  },
  'space-marine-2': {
    searchName: 'Warhammer 40,000: Space Marine 2'
  },
  'dawn-of-war-4': {
    searchName: 'Warhammer 40,000: Dawn of War IV'
  },
  deadlock: {
    steamAppId: 1422450
  },
  hunger: {
    steamAppId: 1752080
  },
  fable: {
    steamAppId: 2769570
  },
  exodus: {
    steamAppId: 3230960
  },
  'god-save-birmingham': {
    steamAppId: 3073940
  },
  'no-rest-for-the-wicked': {
    steamAppId: 1371980
  },
  tankrat: {
    steamAppId: 1637460
  },
  'tank-rat': {
    steamAppId: 1637460
  },
  frostrail: {
    steamAppId: 3517740
  },
  emberville: {
    steamAppId: 2295170
  },
  'titan-quest-2': {
    steamAppId: 1154030
  },
  'titan-quest-ii': {
    steamAppId: 1154030
  },
  'megaman-dual-override': {
    searchName: 'Mega Man: Dual Override'
  },
  'mega-man-dual-override': {
    searchName: 'Mega Man: Dual Override'
  },
  'the-cube': {
    searchName: 'The CUBE Atomic Heart'
  }
};
