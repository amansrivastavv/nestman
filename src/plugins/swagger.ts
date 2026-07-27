import path from 'node:path';
import { Plugin, PluginContext } from './types.js';
import { installPackages } from '../utils/install-package.js';
import { fileExists, replaceInFile } from '../utils/modify-file.js';

/**
 * Plugin to setup Swagger (OpenAPI) documentation in NestJS.
 */
export const swaggerPlugin: Plugin = {
  id: 'swagger',
  displayName: 'Swagger',
  description: 'API documentation generator using OpenAPI/Swagger',
  dependencies: ['@nestjs/swagger', 'swagger-ui-express'],
  async install(context: PluginContext): Promise<void> {
    if (this.dependencies && this.dependencies.length > 0) {
      await installPackages(context.projectPath, context.packageManager, this.dependencies);
    }

    const mainTsPath = path.join(context.projectPath, 'src', 'main.ts');

    if (await fileExists(mainTsPath)) {
      const swaggerSetup = `
  const config = new DocumentBuilder()
    .setTitle('${context.projectName}')
    .setDescription('API documentation for ${context.projectName}')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const documentFactory = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, documentFactory);

  await app.listen`;

      await replaceInFile(
        mainTsPath,
        "import { NestFactory } from '@nestjs/core';",
        "import { NestFactory } from '@nestjs/core';\nimport { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';"
      );

      await replaceInFile(mainTsPath, /await app\.listen/g, swaggerSetup);
    }
  },
};
