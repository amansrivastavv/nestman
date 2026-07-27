import path from 'node:path';
import { Plugin, PluginContext } from './types.js';
import { installPackages } from '../utils/install-package.js';
import { writeFile } from '../utils/modify-file.js';

/**
 * Plugin to setup JWT Authentication in NestJS.
 */
export const jwtPlugin: Plugin = {
  id: 'jwt',
  displayName: 'JWT',
  description: 'JSON Web Token authentication module',
  dependencies: ['@nestjs/jwt', '@nestjs/passport', 'passport', 'passport-jwt'],
  devDependencies: ['@types/passport-jwt'],
  async install(context: PluginContext): Promise<void> {
    if (this.dependencies && this.dependencies.length > 0) {
      await installPackages(context.projectPath, context.packageManager, this.dependencies);
    }
    if (this.devDependencies && this.devDependencies.length > 0) {
      await installPackages(context.projectPath, context.packageManager, this.devDependencies, true);
    }

    const authServicePath = path.join(context.projectPath, 'src', 'auth', 'auth.service.ts');
    const authServiceCode = `import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(private readonly jwtService: JwtService) {}

  async generateToken(payload: Record<string, any>): Promise<string> {
    return this.jwtService.signAsync(payload);
  }
}
`;
    await writeFile(authServicePath, authServiceCode);
  },
};
