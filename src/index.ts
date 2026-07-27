#!/usr/bin/env node

import { Command } from 'commander';
import { createCommand } from './commands/create.js';
import { generateResourceCommand } from './commands/generate.js';

const program = new Command();

program
  .name('nestman')
  .description('CLI tool to generate opinionated, production-ready NestJS applications & CRUD resources')
  .version('1.0.0');

// Default project creation command (`nestman` or `nestman new <name>`)
program
  .command('new [project-name]', { isDefault: true })
  .description('Create a new NestJS application')
  .action(async (projectName?: string) => {
    await createCommand(projectName);
  });

// Resource generation command (`nestman generate resource <name>` or `nestman g r <name>`)
program
  .command('generate <schematic> <name>')
  .alias('g')
  .description('Generate a complete production-ready CRUD resource')
  .action(async (schematic: string, name: string) => {
    await generateResourceCommand(schematic, name);
  });

program.parse(process.argv);