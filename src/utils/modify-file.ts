import fs from 'fs-extra';
import path from 'node:path';

/**
 * Checks if a file or directory exists.
 */
export async function fileExists(filePath: string): Promise<boolean> {
  return fs.pathExists(filePath);
}

/**
 * Reads content from a text file.
 */
export async function readFile(filePath: string): Promise<string> {
  return fs.readFile(filePath, 'utf-8');
}

/**
 * Writes content to a file, creating parent directories if needed.
 */
export async function writeFile(filePath: string, content: string): Promise<void> {
  await fs.ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, content, 'utf-8');
}

/**
 * Replaces matching text inside a file.
 */
export async function replaceInFile(
  filePath: string,
  search: string | RegExp,
  replacement: string
): Promise<void> {
  if (!(await fileExists(filePath))) {
    throw new Error(`Cannot replace text: File "${filePath}" does not exist.`);
  }

  const content = await readFile(filePath);
  const updatedContent = content.replace(search, replacement);
  await writeFile(filePath, updatedContent);
}

/**
 * Appends text content to an existing file or creates a new file.
 */
export async function appendToFile(filePath: string, contentToAppend: string): Promise<void> {
  if (await fileExists(filePath)) {
    const existing = await readFile(filePath);
    await writeFile(filePath, existing + '\n' + contentToAppend);
  } else {
    await writeFile(filePath, contentToAppend);
  }
}
