import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const [repositoryOwner, repositoryName] = (process.env.GITHUB_REPOSITORY || '').split('/')
const isUserOrOrganizationSite = repositoryName === `${repositoryOwner}.github.io`
const base = process.env.GITHUB_ACTIONS && repositoryName && !isUserOrOrganizationSite
  ? `/${repositoryName}/`
  : '/'

export default defineConfig({
  plugins: [react()],
  base,
})
