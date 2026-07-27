import chalk from 'chalk';
import { promptInit } from '../prompts/init.js';
import { createNestProject } from '../generators/create-project.js';
import { runPlugins } from '../plugins/runner.js';
import { PluginContext } from '../plugins/types.js';
import { logger } from '../utils/logger.js';
import { resolveAbsolutePath } from '../utils/file.js';

/**
 * Main command orchestrator for creating NestJS projects and running installed plugins.
 *
 * @param projectNameInput Optional project name passed from command line argument
 */
export async function createCommand(projectNameInput?: string): Promise<void> {
  // 1. Welcome banner
  logger.banner();

  // 2. Ask interactive questions
  const config = await promptInit(projectNameInput || 'my-nest-app');

  if (!config) {
    return;
  }

  // 3. Create Base NestJS project
  try {
    await createNestProject(config.projectName, config.packageManager);
  } catch {
    process.exitCode = 1;
    return;
  }

  // 4. Construct shared Plugin Context
  const context: PluginContext = {
    projectName: config.projectName,
    projectPath: resolveAbsolutePath(config.projectName),
    packageManager: config.packageManager,
    database: config.database,
    selectedOptions: config.selectedOptions,
  };

  // 5. Execute Plugins
  const pluginResults = await runPlugins(context);

  // 6. Display Summary Output
  console.log('');
  logger.success('NestJS project created');

  for (const res of pluginResults) {
    if (res.status === 'installed') {
      if (res.plugin.id === 'prisma') {
        logger.success('Prisma installed');
        logger.success('schema.prisma generated');
        logger.success('DATABASE_URL configured');
        logger.success('PrismaModule created');
        logger.success('Prisma Client generated');
      } else {
        logger.success(`${res.plugin.displayName} configured`);
        if (res.plugin.id === 'jwt') {
          logger.success('Auth module generated');
        }
      }
    } else if (res.status === 'skipped') {
      logger.success(`${res.plugin.displayName} skipped`);
    } else if (res.status === 'failed') {
      logger.error(`${res.plugin.displayName} failed`);
    }
  }

  logger.success('Project ready');

  console.log(chalk.cyan(`\nNext steps:\n`));
  console.log(`  ${chalk.bold(`cd ${config.projectName}`)}`);
  console.log(`  ${chalk.bold(`${config.packageManager} run start:dev`)}\n`);
}
