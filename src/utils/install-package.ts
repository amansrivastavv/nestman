import { execa } from 'execa';
import { PackageManager } from '../types/config.js';

/**
 * Reusable package installer utility.
 * Installs dependencies using the project's selected package manager (npm, pnpm, yarn).
 *
 * @param projectPath Absolute or relative path to target project directory
 * @param packageManager Selected package manager ('npm' | 'pnpm' | 'yarn')
 * @param dependencies Array of npm package names to install
 * @param isDev Whether to install as devDependencies
 */
export async function installPackages(
  projectPath: string,
  packageManager: PackageManager,
  dependencies: string[],
  isDev = false
): Promise<void> {
  if (!dependencies || dependencies.length === 0) {
    return;
  }

  let args: string[] = [];

  switch (packageManager) {
    case 'npm':
      args = ['install', isDev ? '--save-dev' : '--save', ...dependencies];
      break;
    case 'yarn':
    case 'pnpm':
      args = ['add', isDev ? '-D' : '', ...dependencies].filter(Boolean);
      break;
  }

  await execa(packageManager, args, {
    cwd: projectPath,
    stdio: 'pipe',
  });
}
