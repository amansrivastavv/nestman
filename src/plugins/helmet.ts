import path from 'node:path';
import { Plugin, PluginContext } from './types.js';
import { installPackages } from '../utils/install-package.js';
import { addImport, insertCodeAfter, fileExists } from '../utils/modify-file.js';

/**
 * Helmet Plugin: Installs helmet and configures HTTP security headers middleware in src/main.ts.
 */
export const helmetPlugin: Plugin = {
  id: 'helmet',
  displayName: 'Helmet',
  description: 'Security middleware setting HTTP headers',
  dependencies: ['helmet'],
  async install(context: PluginContext): Promise<void> {
    // 1. Install dependency
    if (this.dependencies && this.dependencies.length > 0) {
      await installPackages(context.projectPath, context.packageManager, this.dependencies);
    }

    // 2. Modify src/main.ts idempotently
    const mainTsPath = path.join(context.projectPath, 'src', 'main.ts');

    if (await fileExists(mainTsPath)) {
      await addImport(mainTsPath, "import helmet from 'helmet';");
      await insertCodeAfter(
        mainTsPath,
        /const app = await NestFactory\.create\(AppModule\);/,
        '  app.use(helmet());'
      );
    }
  },
};
