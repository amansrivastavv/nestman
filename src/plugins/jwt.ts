import path from 'node:path';
import { Plugin, PluginContext } from './types.js';
import { installPackages } from '../utils/install-package.js';
import { writeFile, appendToFile, addModuleToAppModule } from '../utils/modify-file.js';

/**
 * JWT Plugin: Installs authentication dependencies, generates complete AuthModule,
 * registers AuthModule in AppModule, and sets environment configuration.
 */
export const jwtPlugin: Plugin = {
  id: 'jwt',
  displayName: 'JWT',
  description: 'JSON Web Token authentication module with guards and strategies',
  dependencies: ['@nestjs/jwt', '@nestjs/passport', 'passport', 'passport-jwt', 'bcrypt'],
  devDependencies: ['@types/passport-jwt', '@types/bcrypt'],
  async install(context: PluginContext): Promise<void> {
    // 1. Install runtime and dev dependencies
    if (this.dependencies && this.dependencies.length > 0) {
      await installPackages(context.projectPath, context.packageManager, this.dependencies);
    }
    if (this.devDependencies && this.devDependencies.length > 0) {
      await installPackages(context.projectPath, context.packageManager, this.devDependencies, true);
    }

    const authDir = path.join(context.projectPath, 'src', 'auth');

    // 2. Generate src/auth/dto/login.dto.ts
    await writeFile(
      path.join(authDir, 'dto', 'login.dto.ts'),
      `export class LoginDto {
  email!: string;
  password!: string;
}
`
    );

    // 3. Generate src/auth/dto/register.dto.ts
    await writeFile(
      path.join(authDir, 'dto', 'register.dto.ts'),
      `export class RegisterDto {
  email!: string;
  password!: string;
}
`
    );

    // 4. Generate src/auth/jwt-auth.guard.ts
    await writeFile(
      path.join(authDir, 'jwt-auth.guard.ts'),
      `import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
`
    );

    // 5. Generate src/auth/jwt.strategy.ts
    await writeFile(
      path.join(authDir, 'jwt.strategy.ts'),
      `import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'secretKey',
    });
  }

  async validate(payload: { sub: string; email: string }) {
    return { userId: payload.sub, email: payload.email };
  }
}
`
    );

    // 6. Generate src/auth/auth.service.ts
    await writeFile(
      path.join(authDir, 'auth.service.ts'),
      `import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(private readonly jwtService: JwtService) {}

  async login(user: { id: string; email: string }) {
    const payload = { email: user.email, sub: user.id };
    return {
      access_token: this.jwtService.sign(payload),
    };
  }

  async validateUser(email: string, _pass: string): Promise<{ id: string; email: string }> {
    return { id: '1', email };
  }
}
`
    );

    // 7. Generate src/auth/auth.controller.ts
    await writeFile(
      path.join(authDir, 'auth.controller.ts'),
      `import { Controller, Post, Get, Body, UseGuards, Request } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  async login(@Body() loginDto: LoginDto) {
    const user = await this.authService.validateUser(loginDto.email, loginDto.password);
    return this.authService.login(user);
  }

  @Post('register')
  async register(@Body() registerDto: RegisterDto) {
    const user = await this.authService.validateUser(registerDto.email, registerDto.password);
    return this.authService.login(user);
  }

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  getProfile(@Request() req: { user: any }) {
    return req.user;
  }
}
`
    );

    // 8. Generate src/auth/auth.module.ts
    await writeFile(
      path.join(authDir, 'auth.module.ts'),
      `import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './jwt.strategy';

@Module({
  imports: [
    PassportModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'secretKey',
      signOptions: { expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService],
})
export class AuthModule {}
`
    );

    // 9. Automatically register AuthModule in src/app.module.ts
    const appModulePath = path.join(context.projectPath, 'src', 'app.module.ts');
    await addModuleToAppModule(appModulePath, 'AuthModule', './auth/auth.module');

    // 10. Generate / update .env and .env.example
    const envContent = `JWT_SECRET=super-secret-key-change-in-production
JWT_EXPIRES_IN=7d`;

    await appendToFile(path.join(context.projectPath, '.env'), envContent);
    await appendToFile(path.join(context.projectPath, '.env.example'), envContent);
  },
};
