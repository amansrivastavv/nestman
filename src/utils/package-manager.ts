import { PackageManager } from '../types/config.js';

export function getPackageManagerInstallCommand(
  packageManager: PackageManager,
  packages: string[],
  isDev = false
): { command: string; args: string[] } {
  const saveFlag = isDev ? (packageManager === 'npm' ? '--save-dev' : '-D') : (packageManager === 'npm' ? '--save' : '');
  const args = packageManager === 'npm' ? ['install'] : ['add'];
  if (saveFlag) args.push(saveFlag);
  args.push(...packages);

  return { command: packageManager, args };
}
