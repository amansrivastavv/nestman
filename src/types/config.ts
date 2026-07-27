export type PackageManager = 'npm' | 'pnpm' | 'yarn';
export type DatabaseType = 'postgresql' | 'mysql' | 'none';

export interface ProjectConfig {
  projectName: string;
  packageManager: PackageManager;
  database: DatabaseType;
  selectedOptions: Record<string, boolean>;
}
