export interface GameArtOverride {
  /** Better search term for SteamGridDB (e.g., "Grand Theft Auto VI") */
  searchName?: string;
  /** Optional direct URLs if you want to pin custom art manually */
  heroUrl?: string;
  logoUrl?: string;
  iconUrl?: string;
}

/**
 * Keyed by Game Hub slug (e.g. "gta-6", "space-marine-2").
 * Keeps console exclusives and abbreviated playlist names 100% accurate.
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
  }
};
