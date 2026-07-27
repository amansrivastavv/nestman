import ora from 'ora';
import chalk from 'chalk';
import prompts from 'prompts';
import { Plugin, PluginContext, PluginResult } from './types.js';
import { plugins } from './index.js';
import { logger } from '../utils/logger.js';

/**
 * Executes registered plugins based on user options in context.
 *
 * @param context PluginContext object containing project metadata and user options
 * @param availablePlugins Array of plugins to iterate over (defaults to registry)
 * @returns Array of PluginResult tracking execution status for each plugin
 */
export async function runPlugins(
  context: PluginContext,
  availablePlugins: Plugin[] = plugins
): Promise<PluginResult[]> {
  const results: PluginResult[] = [];

  for (const plugin of availablePlugins) {
    const isSelected = Boolean(context.selectedOptions[plugin.id]);

    if (!isSelected) {
      results.push({ plugin, status: 'skipped' });
      continue;
    }

    const spinner = ora({
      text: `Installing ${chalk.cyan(plugin.displayName)} plugin...`,
      color: 'cyan',
    }).start();

    try {
      await plugin.install(context);
      spinner.succeed(chalk.green(`${plugin.displayName} installed`));
      results.push({ plugin, status: 'installed' });
    } catch (error: unknown) {
      spinner.fail(chalk.red(`Plugin "${plugin.displayName}" failed.`));
      const err = error instanceof Error ? error : new Error(String(error));
      logger.error(err.message);

      results.push({ plugin, status: 'failed', error: err });

      const promptResult = await prompts({
        type: 'confirm',
        name: 'shouldContinue',
        message: `Plugin "${plugin.displayName}" failed. Continue?`,
        initial: true,
      });

      if (!promptResult.shouldContinue) {
        logger.warn('Stopping remaining plugins.');
        break;
      }
    }
  }

  return results;
}
