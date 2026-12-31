export const siteConfig = {
  name: 'Legacy Gaming',
  tagline: 'Brutally honest reviews, deep-dive guides, and gaming coverage built by players.',
  domain: 'https://legacygaming.gg',
  contactEmail: 'codiak@legacygaming.gg',
  socials: {
    youtube: 'https://www.youtube.com/legacygamingus',
    tiktok: 'https://www.tiktok.com/@legacygamingus',
    discord: 'https://discord.gg/WxMTJCxQCE'
  },
  navLinks: [
    { label: 'Games', href: '/games' },
    { label: 'Reviews', href: '/reviews' },
    { label: 'Guides', href: '/guides' },
    { label: 'News & Events', href: '/news' }
  ],
  footerLinks: [
    { label: 'Team Legacy', href: '/team' },
    { label: 'Partners & Contact', href: '/contact' }
  ],
  // Flip to true whenever you're ready to revive /shop
  features: {
    shopEnabled: false
  }
} as const;
