export type PackageManager = 'npm' | 'pnpm' | 'yarn';

export interface ProjectConfig {
  projectName: string;
  packageManager: PackageManager;
}
