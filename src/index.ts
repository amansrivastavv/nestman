#!/usr/bin/env node

import { Command } from 'commander';
import { createCommand } from './commands/create.js';

const program = new Command();

program
  .name('create-nestman')
  .description('CLI tool to generate opinionated, production-ready NestJS applications')
  .version('1.0.0')
  .argument('[project-name]', 'Name of the NestJS project to create')
  .action(async (projectName?: string) => {
    await createCommand(projectName);
  });

program.parse(process.argv);