import path from 'node:path';
import { execa } from 'execa';
import { Plugin, PluginContext } from './types.js';
import { installPackages } from '../utils/install-package.js';
import { writeFile, appendToFile, addModuleToAppModule, fileExists } from '../utils/modify-file.js';
import { logger } from '../utils/logger.js';

/**
 * Prisma ORM Plugin: Installs Prisma, initializes schema.prisma, configures
 * database URL for PostgreSQL/MySQL, generates PrismaClient & PrismaModule.
 */
export const prismaPlugin: Plugin = {
  id: 'prisma',
  displayName: 'Prisma',
  description: 'Prisma ORM with starter User schema & NestJS module',
  dependencies: ['@prisma/client'],
  devDependencies: ['prisma'],
  async install(context: PluginContext): Promise<void> {
    if (context.database === 'none') {
      return;
    }

    const provider = context.database === 'mysql' ? 'mysql' : 'postgresql';
    const port = provider === 'mysql' ? 3306 : 5432;
    const defaultUrl = `DATABASE_URL="${provider}://username:password@localhost:${port}/database"`;

    // 1. Install dependencies
    if (this.dependencies && this.dependencies.length > 0) {
      await installPackages(context.projectPath, context.packageManager, this.dependencies);
    }
    if (this.devDependencies && this.devDependencies.length > 0) {
      await installPackages(context.projectPath, context.packageManager, this.devDependencies, true);
    }

    // 2. Run `npx prisma init`
    try {
      await execa('npx', ['prisma', 'init'], {
        cwd: context.projectPath,
        stdio: 'pipe',
      });
    } catch (err: unknown) {
      logger.warn('prisma init command output warning: proceeding with manual file setup.');
    }

    // 3. Write customized prisma/schema.prisma with starter User schema
    const schemaPath = path.join(context.projectPath, 'prisma', 'schema.prisma');
    const schemaContent = `generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "${provider}"
  url      = env("DATABASE_URL")
}

model User {
  id        Int      @id @default(autoincrement())
  email     String   @unique
  password  String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
`;
    await writeFile(schemaPath, schemaContent);

    // 4. Configure DATABASE_URL in .env and .env.example
    await appendToFile(path.join(context.projectPath, '.env'), defaultUrl);
    await appendToFile(path.join(context.projectPath, '.env.example'), defaultUrl);

    // 5. Generate src/prisma/prisma.service.ts
    const prismaDir = path.join(context.projectPath, 'src', 'prisma');
    await writeFile(
      path.join(prismaDir, 'prisma.service.ts'),
      `import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
`
    );

    // 6. Generate src/prisma/prisma.module.ts
    await writeFile(
      path.join(prismaDir, 'prisma.module.ts'),
      `import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
`
    );

    // 7. Register PrismaModule in AppModule
    const appModulePath = path.join(context.projectPath, 'src', 'app.module.ts');
    await addModuleToAppModule(appModulePath, 'PrismaModule', './prisma/prisma.module');

    // 8. Run `npx prisma generate`
    try {
      await execa('npx', ['prisma', 'generate'], {
        cwd: context.projectPath,
        stdio: 'pipe',
      });
    } catch (error: unknown) {
      const err = error instanceof Error ? error : new Error(String(error));
      logger.warn(`Prisma client generation warning: ${err.message}`);
    }
  },
};
