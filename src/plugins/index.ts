import { Plugin } from './types.js';
import { swaggerPlugin } from './swagger.js';
import { jwtPlugin } from './jwt.js';
import { helmetPlugin } from './helmet.js';
import { prismaPlugin } from './prisma.js';
import { dockerPlugin } from './docker.js';

/**
 * Central registry of all available plugins.
 */
export const plugins: Plugin[] = [
  swaggerPlugin,
  jwtPlugin,
  helmetPlugin,
  prismaPlugin,
  dockerPlugin,
];

export * from './types.js';
