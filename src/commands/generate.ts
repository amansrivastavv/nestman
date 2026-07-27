import chalk from 'chalk';
import { generateResource } from '../generators/resource.js';
import { logger } from '../utils/logger.js';
import { getResourceNames } from '../utils/naming.js';

/**
 * Command action handler for `nestman generate <type> <name>`
 *
 * @param type Type of item to generate ('resource' | 'r')
 * @param name Name of the resource (e.g. 'user', 'product', 'order')
 */
export async function generateResourceCommand(
  type: string,
  name: string
): Promise<void> {
  const normalizedType = type.toLowerCase();

  if (normalizedType !== 'resource' && normalizedType !== 'r') {
    logger.error(`Unknown generator type "${type}". Supported: "resource" or "r".`);
    process.exitCode = 1;
    return;
  }

  if (!name || name.trim().length === 0) {
    logger.error('Resource name is required. Usage: nestman generate resource <name>');
    process.exitCode = 1;
    return;
  }

  try {
    const names = getResourceNames(name);
    await generateResource(name);

    console.log('');
    logger.success(`Resource "${names.pascal}" generated successfully!`);
    console.log(chalk.cyan('\nGenerated components:'));
    console.log(`  ✔ src/${names.kebab}/${names.kebab}.module.ts`);
    console.log(`  ✔ src/${names.kebab}/${names.kebab}.controller.ts`);
    console.log(`  ✔ src/${names.kebab}/${names.kebab}.service.ts`);
    console.log(`  ✔ src/${names.kebab}/dto/create-${names.kebab}.dto.ts`);
    console.log(`  ✔ src/${names.kebab}/dto/update-${names.kebab}.dto.ts`);
    console.log(`  ✔ src/${names.kebab}/entities/${names.kebab}.entity.ts`);
    console.log(`  ✔ prisma/schema.prisma (model ${names.pascal} updated)`);
    console.log(`  ✔ src/app.module.ts (${names.pascal}Module registered)\n`);
  } catch {
    process.exitCode = 1;
  }
}
