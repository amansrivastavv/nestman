import path from 'node:path';
import { Plugin, PluginContext } from './types.js';
import { writeFile } from '../utils/modify-file.js';

/**
 * Plugin to generate Dockerfile and docker-compose configuration.
 */
export const dockerPlugin: Plugin = {
  id: 'docker',
  displayName: 'Docker',
  description: 'Containerization with Dockerfile & docker-compose.yml',
  async install(context: PluginContext): Promise<void> {
    const dockerfilePath = path.join(context.projectPath, 'Dockerfile');
    const dockerignorePath = path.join(context.projectPath, '.dockerignore');
    const composePath = path.join(context.projectPath, 'docker-compose.yml');

    const dockerfileContent = `FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package.json ./package.json

EXPOSE 3000
CMD ["node", "dist/main.js"]
`;

    const dockerignoreContent = `node_modules
dist
.git
.gitignore
README.md
`;

    const composeContent = `version: '3.8'

services:
  app:
    build:
      context: .
      dockerfile: Dockerfile
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
    restart: unless-stopped
`;

    await writeFile(dockerfilePath, dockerfileContent);
    await writeFile(dockerignorePath, dockerignoreContent);
    await writeFile(composePath, composeContent);
  },
};
