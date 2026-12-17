// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
	site: 'https://bandeng-pak-brengos.vercel.app',
	image: {
		// sumber sudah webp terkompresi; kualitas bawaan Astro (80) justru membesarkan file
		service: {
			entrypoint: 'astro/assets/services/sharp',
			config: { webp: { quality: 75 } },
		},
	},
});
