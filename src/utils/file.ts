import fs from 'fs-extra';
import path from 'node:path';

export async function pathExists(targetPath: string): Promise<boolean> {
  return fs.pathExists(targetPath);
}

export async function ensureDir(dirPath: string): Promise<void> {
  await fs.ensureDir(dirPath);
}

export function resolveAbsolutePath(relativePath: string): string {
  return path.resolve(process.cwd(), relativePath);
}
