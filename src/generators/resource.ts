import path from 'node:path';
import ora from 'ora';
import chalk from 'chalk';
import { getResourceNames } from '../utils/naming.js';
import {
  writeFile,
  appendToFile,
  readFile,
  addModuleToAppModule,
  fileExists,
} from '../utils/modify-file.js';
import { logger } from '../utils/logger.js';

/**
 * Reusable generator for NestJS CRUD resources with Prisma, Swagger, Validation & Soft Delete.
 *
 * @param rawResourceName Name of the resource (e.g. 'user', 'product', 'order')
 * @param projectPath Absolute or relative path of the NestJS project (defaults to process.cwd())
 */
export async function generateResource(
  rawResourceName: string,
  projectPath: string = process.cwd()
): Promise<void> {
  const names = getResourceNames(rawResourceName);

  const spinner = ora({
    text: `Generating production-ready CRUD resource "${chalk.cyan(names.pascal)}"...`,
    color: 'cyan',
  }).start();

  try {
    const resourceDir = path.join(projectPath, 'src', names.kebab);

    // 1. Generate Entity
    await writeFile(
      path.join(resourceDir, 'entities', `${names.kebab}.entity.ts`),
      `import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ${names.pascal}Entity {
  @ApiProperty({ example: 1, description: 'Unique identifier' })
  id!: number;

  @ApiPropertyOptional({ example: '${names.camel}@example.com' })
  email?: string;

  @ApiPropertyOptional({ example: 'Sample Name' })
  name?: string;

  @ApiProperty({ example: '${new Date().toISOString()}' })
  createdAt!: Date;

  @ApiProperty({ example: '${new Date().toISOString()}' })
  updatedAt!: Date;

  @ApiPropertyOptional({ example: null, nullable: true })
  deletedAt?: Date | null;
}
`
    );

    // 2. Generate Create DTO
    await writeFile(
      path.join(resourceDir, 'dto', `create-${names.kebab}.dto.ts`),
      `import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsEmail, IsOptional, MinLength } from 'class-validator';

export class Create${names.pascal}Dto {
  @ApiPropertyOptional({ example: '${names.camel}@example.com' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: 'password123' })
  @IsOptional()
  @IsString()
  @MinLength(6)
  password?: string;

  @ApiPropertyOptional({ example: 'Sample Name' })
  @IsOptional()
  @IsString()
  name?: string;
}
`
    );

    // 3. Generate Update DTO
    await writeFile(
      path.join(resourceDir, 'dto', `update-${names.kebab}.dto.ts`),
      `import { PartialType } from '@nestjs/swagger';
import { Create${names.pascal}Dto } from './create-${names.kebab}.dto';

export class Update${names.pascal}Dto extends PartialType(Create${names.pascal}Dto) {}
`
    );

    // 4. Generate Service
    await writeFile(
      path.join(resourceDir, `${names.kebab}.service.ts`),
      `import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Create${names.pascal}Dto } from './dto/create-${names.kebab}.dto';
import { Update${names.pascal}Dto } from './dto/update-${names.kebab}.dto';

@Injectable()
export class ${names.pascal}Service {
  constructor(private readonly prisma: PrismaService) {}

  async create(createDto: Create${names.pascal}Dto) {
    return this.prisma.${names.camel}.create({
      data: createDto,
    });
  }

  async findAll(options?: {
    page?: number;
    limit?: number;
    search?: string;
    sort?: 'asc' | 'desc';
  }) {
    const page = Math.max(1, Number(options?.page) || 1);
    const limit = Math.max(1, Number(options?.limit) || 10);
    const skip = (page - 1) * limit;
    const sort = options?.sort || 'desc';

    const where: any = {
      deletedAt: null,
    };

    if (options?.search) {
      where.OR = [
        { email: { contains: options.search, mode: 'insensitive' } },
        { name: { contains: options.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.${names.camel}.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: sort },
      }),
      this.prisma.${names.camel}.count({ where }),
    ]);

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: number) {
    const item = await this.prisma.${names.camel}.findFirst({
      where: { id, deletedAt: null },
    });

    if (!item) {
      throw new NotFoundException(\`${names.pascal} with ID \${id} not found\`);
    }

    return item;
  }

  async update(id: number, updateDto: Update${names.pascal}Dto) {
    await this.findOne(id);

    return this.prisma.${names.camel}.update({
      where: { id },
      data: updateDto,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    return this.prisma.${names.camel}.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
`
    );

    // 5. Generate Controller
    await writeFile(
      path.join(resourceDir, `${names.kebab}.controller.ts`),
      `import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { ${names.pascal}Service } from './${names.kebab}.service';
import { Create${names.pascal}Dto } from './dto/create-${names.kebab}.dto';
import { Update${names.pascal}Dto } from './dto/update-${names.kebab}.dto';
import { ${names.pascal}Entity } from './entities/${names.kebab}.entity';

@ApiTags('${names.pluralPascal}')
@ApiBearerAuth()
@Controller('${names.pluralKebab}')
export class ${names.pascal}Controller {
  constructor(private readonly ${names.camel}Service: ${names.pascal}Service) {}

  @Post()
  @ApiOperation({ summary: 'Create a new ${names.raw}' })
  @ApiResponse({ status: 201, description: 'Created successfully', type: ${names.pascal}Entity })
  create(@Body() createDto: Create${names.pascal}Dto) {
    return this.${names.camel}Service.create(createDto);
  }

  @Get()
  @ApiOperation({ summary: 'Retrieve paginated ${names.pluralPascal} with filtering and sorting' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 10 })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'sort', required: false, enum: ['asc', 'desc'] })
  @ApiResponse({ status: 200, description: 'Return paginated ${names.pluralPascal}' })
  findAll(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('sort') sort?: 'asc' | 'desc',
  ) {
    return this.${names.camel}Service.findAll({ page, limit, search, sort });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a ${names.raw} by ID' })
  @ApiResponse({ status: 200, description: 'Return the ${names.raw}', type: ${names.pascal}Entity })
  @ApiResponse({ status: 404, description: '${names.pascal} not found' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.${names.camel}Service.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a ${names.raw} by ID' })
  @ApiResponse({ status: 200, description: 'Updated successfully', type: ${names.pascal}Entity })
  @ApiResponse({ status: 404, description: '${names.pascal} not found' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: Update${names.pascal}Dto,
  ) {
    return this.${names.camel}Service.update(id, updateDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete a ${names.raw} by ID' })
  @ApiResponse({ status: 200, description: 'Deleted successfully' })
  @ApiResponse({ status: 404, description: '${names.pascal} not found' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.${names.camel}Service.remove(id);
  }
}
`
    );

    // 6. Generate Module
    await writeFile(
      path.join(resourceDir, `${names.kebab}.module.ts`),
      `import { Module } from '@nestjs/common';
import { ${names.pascal}Service } from './${names.kebab}.service';
import { ${names.pascal}Controller } from './${names.kebab}.controller';

@Module({
  controllers: [${names.pascal}Controller],
  providers: [${names.pascal}Service],
  exports: [${names.pascal}Service],
})
export class ${names.pascal}Module {}
`
    );

    // 7. Update prisma/schema.prisma if exists
    const schemaPath = path.join(projectPath, 'prisma', 'schema.prisma');
    if (await fileExists(schemaPath)) {
      const existingSchema = await readFile(schemaPath);
      const modelHeader = `model ${names.pascal} {`;

      if (!existingSchema.includes(modelHeader)) {
        const prismaModel = `
model ${names.pascal} {
  id        Int       @id @default(autoincrement())
  email     String?   @unique
  password  String?
  name      String?
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt
  deletedAt DateTime?
}
`;
        await appendToFile(schemaPath, prismaModel);
      }
    }

    // 8. Register in AppModule
    const appModulePath = path.join(projectPath, 'src', 'app.module.ts');
    await addModuleToAppModule(
      appModulePath,
      `${names.pascal}Module`,
      `./${names.kebab}/${names.kebab}.module`
    );

    spinner.succeed(
      chalk.green(`Resource "${names.pascal}" CRUD module generated successfully!`)
    );
  } catch (error: unknown) {
    spinner.fail(chalk.red(`Failed to generate resource "${names.pascal}".`));
    if (error instanceof Error) {
      logger.error(error.message);
    }
    throw error;
  }
}
