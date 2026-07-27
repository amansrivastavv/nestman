import chalk from 'chalk';
import { promptInit } from '../prompts/init.js';
import { createNestProject } from '../generators/create-project.js';
import { logger } from '../utils/logger.js';

/**
 * Main command handler for creating a new NestJS project.
 *
 * @param projectNameInput Optional project name passed via command line argument
 */
export async function createCommand(projectNameInput?: string): Promise<void> {
  // 1. Welcome banner
  logger.banner();

  // 2. Ask interactive questions
  const config = await promptInit(projectNameInput || 'my-nest-app');

  if (!config) {
    return;
  }

  // 3. Create NestJS project
  try {
    await createNestProject(config.projectName, config.packageManager);

    // 4. Print success message
    console.log('');
    logger.success(chalk.bold.green(`Project "${config.projectName}" is ready!`));
    console.log(chalk.cyan(`\nNext steps:\n`));
    console.log(`  ${chalk.bold(`cd ${config.projectName}`)}`);
    console.log(`  ${chalk.bold(`${config.packageManager} run start:dev`)}\n`);
  } catch {
    process.exitCode = 1;
  }
}
