import { defineConfig } from 'vite'

// Keep production assets relative so the game also works below a project path.
export default defineConfig({ base: './' })
