import { defineConfig } from '@vite-pwa/assets-generator/config';

const pngNames = {
  transparent: 'icon-512x512.png',
  maskable: 'maskable-icon-512x512.png',
  apple: 'apple-touch-icon.png'
};

export default defineConfig({
  images: ['static/favicon.svg'],
  logLevel: 'silent',
  preset: {
    transparent: { sizes: [512], padding: 0, favicons: [[48, 'favicon.ico']] },
    maskable: { sizes: [512], padding: 0, resizeOptions: { background: '#37474f' } },
    apple: { sizes: [180], padding: 0, resizeOptions: { background: 'transparent' } },
    assetName: (type) => pngNames[type]
  }
});
