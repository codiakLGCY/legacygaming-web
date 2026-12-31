import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}'
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        display: ['var(--font-flama)', 'system-ui', 'sans-serif']
      },
      colors: {
        lg: {
          sky: '#7DC3E8',
          bright: '#39A5DC',
          blue: '#0088CE',
          deep: '#00659C',
          ocean: '#004368',
          navy: '#002235',
          white: '#FAFAFA',
          silver: '#EDEDED',
          steel: '#72767B',
          slate: '#393F44',
          charcoal: '#292E34',
          black: '#030303',
          bg: '#0A0D10',
          surface: '#181C20',
          card: '#22272D',
          border: '#2F363E',
          muted: '#93999F'
        }
      }
    }
  },
  plugins: []
};

export default config;
