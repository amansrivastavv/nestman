import prompts from 'prompts';
import { ProjectConfig, PackageManager, DatabaseType } from '../types/config.js';
import { plugins } from '../plugins/index.js';
import { logger } from '../utils/logger.js';

/**
 * Interactively prompts user for project options including Database selection.
 * Enterprise Foundation plugin ('common') is automatically enabled for all projects.
 *
 * @param defaultProjectName Suggested initial project name
 * @returns ProjectConfig object or null if cancelled
 */
export async function promptInit(defaultProjectName = 'my-nest-app'): Promise<ProjectConfig | null> {
  const featurePlugins = plugins.filter((p) => p.id !== 'prisma' && p.id !== 'common');

  const pluginQuestions = featurePlugins.map((plugin) => ({
    type: 'confirm' as const,
    name: plugin.id,
    message: `Include ${plugin.displayName}? (${plugin.description})`,
    initial: true,
  }));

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
      {
        type: 'select',
        name: 'database',
        message: 'Which database would you like to configure with Prisma?',
        choices: [
          { title: 'PostgreSQL', value: 'postgresql' },
          { title: 'MySQL', value: 'mysql' },
          { title: 'None (No Database)', value: 'none' },
        ],
        initial: 0,
      },
      ...pluginQuestions,
    ],
    {
      onCancel: () => {
        logger.warn('Project generation cancelled.');
      },
    }
  );

  if (!response.projectName || !response.packageManager || !response.database) {
    return null;
  }

  const { projectName, packageManager, database, ...otherOptions } = response;

  const selectedOptions: Record<string, boolean> = {
    ...otherOptions,
    common: true, // Always enable Enterprise Backend Foundation
    prisma: database !== 'none',
  };

  return {
    projectName: (projectName as string).trim(),
    packageManager: packageManager as PackageManager,
    database: database as DatabaseType,
    selectedOptions,
  };
}
