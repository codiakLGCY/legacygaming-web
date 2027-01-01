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
 * Keyed by Game Hub slug (e.g. "gta-6", "deadlock", "hunger").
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
  }
};
