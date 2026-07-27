import { execa } from 'execa';
import ora from 'ora';
import chalk from 'chalk';
import { PackageManager } from '../types/config.js';
import { logger } from '../utils/logger.js';
import { pathExists, resolveAbsolutePath } from '../utils/file.js';

/**
 * Generates a new NestJS application using `npx @nestjs/cli new`.
 *
 * @param projectName Name of the project directory to create
 * @param packageManager Package manager to use ('npm' | 'pnpm' | 'yarn')
 */
export async function createNestProject(
  projectName: string,
  packageManager: PackageManager
): Promise<void> {
  const targetDir = resolveAbsolutePath(projectName);

  if (await pathExists(targetDir)) {
    const errorMsg = `Directory "${projectName}" already exists. Please choose a different name or remove the existing directory.`;
    logger.error(errorMsg);
    throw new Error(errorMsg);
  }

  const spinner = ora({
    text: `Creating NestJS project "${chalk.cyan(projectName)}" using ${chalk.green(packageManager)}...`,
    color: 'cyan',
  }).start();

  try {
    const args = [
      '@nestjs/cli',
      'new',
      projectName,
      '--package-manager',
      packageManager,
      '--skip-git',
    ];

    await execa('npx', args, {
      cwd: process.cwd(),
      stdio: 'pipe',
    });

    spinner.succeed(chalk.green(`NestJS project "${projectName}" generated successfully!`));
  } catch (error: unknown) {
    spinner.fail(chalk.red(`Failed to generate NestJS project "${projectName}".`));
    if (error instanceof Error) {
      logger.error(error.message);
    }
    throw error;
  }
}
