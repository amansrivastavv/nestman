import { Plugin } from './types.js';
import { swaggerPlugin } from './swagger.js';
import { jwtPlugin } from './jwt.js';
import { helmetPlugin } from './helmet.js';
import { dockerPlugin } from './docker.js';

/**
 * Central registry of all available plugins.
 * To add a new feature, implement the Plugin interface and add it to this array.
 */
export const plugins: Plugin[] = [
  swaggerPlugin,
  jwtPlugin,
  helmetPlugin,
  dockerPlugin,
];

export * from './types.js';
