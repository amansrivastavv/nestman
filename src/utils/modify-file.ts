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
 * Checks if a specific code snippet or substring already exists in content.
 */
export function containsCode(content: string, codeSnippet: string): boolean {
  return content.includes(codeSnippet.trim());
}

/**
 * Checks if an import statement or symbol import already exists in content.
 */
export function hasImport(content: string, importName: string): boolean {
  const regex = new RegExp(`import\\s+.*\\b${importName}\\b.*from`, 'm');
  return regex.test(content);
}

/**
 * Adds an import statement to a TypeScript file if not already present.
 */
export async function addImport(filePath: string, importStatement: string): Promise<void> {
  if (!(await fileExists(filePath))) return;
  const content = await readFile(filePath);

  const trimmedImport = importStatement.trim();
  if (content.includes(trimmedImport)) return;

  const lines = content.split('\n');
  let lastImportIndex = -1;

  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim().startsWith('import ')) {
      lastImportIndex = i;
    }
  }

  if (lastImportIndex !== -1) {
    lines.splice(lastImportIndex + 1, 0, importStatement);
  } else {
    lines.unshift(importStatement);
  }

  await writeFile(filePath, lines.join('\n'));
}

/**
 * Inserts code before a target pattern if the code is not already present.
 */
export async function insertCodeBefore(
  filePath: string,
  targetPattern: string | RegExp,
  codeToInsert: string
): Promise<void> {
  if (!(await fileExists(filePath))) return;
  const content = await readFile(filePath);

  if (containsCode(content, codeToInsert)) return;

  const updatedContent = content.replace(targetPattern, `${codeToInsert}\n$&`);
  await writeFile(filePath, updatedContent);
}

/**
 * Inserts code after a target pattern if the code is not already present.
 */
export async function insertCodeAfter(
  filePath: string,
  targetPattern: string | RegExp,
  codeToInsert: string
): Promise<void> {
  if (!(await fileExists(filePath))) return;
  const content = await readFile(filePath);

  if (containsCode(content, codeToInsert)) return;

  const updatedContent = content.replace(targetPattern, `$&\n${codeToInsert}`);
  await writeFile(filePath, updatedContent);
}

/**
 * Replaces matching pattern in a file if the target exists.
 */
export async function replaceInFile(
  filePath: string,
  search: string | RegExp,
  replacement: string
): Promise<void> {
  if (!(await fileExists(filePath))) return;
  const content = await readFile(filePath);
  const updatedContent = content.replace(search, replacement);
  await writeFile(filePath, updatedContent);
}

/**
 * Appends content to a file or creates it if it doesn't exist.
 */
export async function appendToFile(filePath: string, contentToAppend: string): Promise<void> {
  if (await fileExists(filePath)) {
    const existing = await readFile(filePath);
    if (!containsCode(existing, contentToAppend)) {
      await writeFile(filePath, existing.trimEnd() + '\n' + contentToAppend + '\n');
    }
  } else {
    await writeFile(filePath, contentToAppend);
  }
}

/**
 * Idempotently registers a module in AppModule imports array and adds its import statement.
 */
export async function addModuleToAppModule(
  appModulePath: string,
  moduleName: string,
  importPath: string
): Promise<void> {
  if (!(await fileExists(appModulePath))) return;

  const importStmt = `import { ${moduleName} } from '${importPath}';`;
  await addImport(appModulePath, importStmt);

  let content = await readFile(appModulePath);

  // Check if module is already present in imports array
  const importsArrayRegex = /imports:\s*\[([\s\S]*?)\]/;
  const match = content.match(importsArrayRegex);

  if (match && match[1].includes(moduleName)) {
    return; // Already registered
  }

  content = content.replace(/imports:\s*\[/, `imports: [\n    ${moduleName},`);
  await writeFile(appModulePath, content);
}
