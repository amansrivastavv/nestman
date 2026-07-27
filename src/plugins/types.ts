import { PackageManager } from '../types/config.js';

/**
 * Context passed to plugins containing metadata about the target project.
 */
export interface PluginContext {
  projectName: string;
  projectPath: string;
  packageManager: PackageManager;
  selectedOptions: Record<string, boolean>;
}

/**
 * Interface that every feature plugin must implement.
 */
export interface Plugin {
  id: string;
  displayName: string;
  description: string;
  dependencies?: string[];
  devDependencies?: string[];
  install(context: PluginContext): Promise<void>;
}

export type PluginStatus = 'installed' | 'skipped' | 'failed';

export interface PluginResult {
  plugin: Plugin;
  status: PluginStatus;
  error?: Error;
}
