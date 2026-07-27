import prompts from 'prompts';
import { ProjectConfig, PackageManager } from '../types/config.js';
import { logger } from '../utils/logger.js';

/**
 * Prompts the user interactively for project creation configuration.
 *
 * @param defaultProjectName Initial project name suggestion
 * @returns ProjectConfig object if completed, null if cancelled by user
 */
export async function promptInit(defaultProjectName = 'my-nest-app'): Promise<ProjectConfig | null> {
  const response = await prompts(
    [
      {
        type: 'text',
        name: 'projectName',
        message: 'What is your project name?',
        initial: defaultProjectName,
        validate: (value: string) => {
          const trimmed = value.trim();
          if (!trimmed) {
            return 'Project name cannot be empty';
          }
          if (!/^[a-zA-Z0-9_@-][a-zA-Z0-9_@./-]*$/.test(trimmed)) {
            return 'Invalid project name format';
          }
          return true;
        },
      },
      {
        type: 'select',
        name: 'packageManager',
        message: 'Which package manager would you like to use?',
        choices: [
          { title: 'npm', value: 'npm' },
          { title: 'pnpm', value: 'pnpm' },
          { title: 'yarn', value: 'yarn' },
        ],
        initial: 0,
      },
    ],
    {
      onCancel: () => {
        logger.warn('Project generation cancelled.');
      },
    }
  );

  if (!response.projectName || !response.packageManager) {
    return null;
  }

  return {
    projectName: response.projectName.trim(),
    packageManager: response.packageManager as PackageManager,
  };
}
