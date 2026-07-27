import path from 'node:path';
import { Plugin, PluginContext } from './types.js';
import { installPackages } from '../utils/install-package.js';
import { fileExists, replaceInFile } from '../utils/modify-file.js';

/**
 * Plugin to setup Helmet security headers middleware in NestJS.
 */
export const helmetPlugin: Plugin = {
  id: 'helmet',
  displayName: 'Helmet',
  description: 'Security middleware setting HTTP headers',
  dependencies: ['helmet'],
  async install(context: PluginContext): Promise<void> {
    if (this.dependencies && this.dependencies.length > 0) {
      await installPackages(context.projectPath, context.packageManager, this.dependencies);
    }

    const mainTsPath = path.join(context.projectPath, 'src', 'main.ts');

    if (await fileExists(mainTsPath)) {
      await replaceInFile(
        mainTsPath,
        "import { NestFactory } from '@nestjs/core';",
        "import { NestFactory } from '@nestjs/core';\nimport helmet from 'helmet';"
      );

      await replaceInFile(
        mainTsPath,
        'const app = await NestFactory.create(AppModule);',
        'const app = await NestFactory.create(AppModule);\n  app.use(helmet());'
      );
    }
  },
};
