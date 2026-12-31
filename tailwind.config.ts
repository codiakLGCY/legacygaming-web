import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}'
  ],
  theme: {
    extend: {
      colors: {
        lg: {
          bg: '#0A0D10',
          surface: '#12171D',
          card: '#181F27',
          border: '#242E3A',
          blue: '#1188C9',
          sky: '#7DC3E8',
          muted: '#94A3B8'
        }
      }
    }
  },
  plugins: []
};

export default config;
