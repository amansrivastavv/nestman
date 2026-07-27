import path from 'node:path';
import { Plugin, PluginContext } from './types.js';
import { installPackages } from '../utils/install-package.js';
import { addImport, insertCodeBefore, fileExists } from '../utils/modify-file.js';

/**
 * Swagger Plugin: Configures OpenAPI documentation exposed at /docs.
 */
export const swaggerPlugin: Plugin = {
  id: 'swagger',
  displayName: 'Swagger',
  description: 'API documentation generator using OpenAPI/Swagger',
  dependencies: ['@nestjs/swagger', 'swagger-ui-express'],
  async install(context: PluginContext): Promise<void> {
    // 1. Install dependencies
    if (this.dependencies && this.dependencies.length > 0) {
      await installPackages(context.projectPath, context.packageManager, this.dependencies);
    }

    // 2. Modify src/main.ts idempotently
    const mainTsPath = path.join(context.projectPath, 'src', 'main.ts');

    if (await fileExists(mainTsPath)) {
      await addImport(
        mainTsPath,
        "import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';"
      );

      const swaggerCode = `  const swaggerConfig = new DocumentBuilder()
    .setTitle('${context.projectName}')
    .setDescription('API documentation for ${context.projectName}')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const swaggerDocument = () => SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, swaggerDocument);
`;

      await insertCodeBefore(mainTsPath, /await app\.listen/, swaggerCode);
    }
  },
};
