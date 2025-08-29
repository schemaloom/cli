#!/usr/bin/env node

import { Command } from 'commander';
import { version } from './version.js';
import { createPipeline } from './commands/create-pipeline.js';
import { buildDocker } from './commands/docker-build.js';

const program = new Command();

program
  .name('schemaloom')
  .description('CLI for SchemaLoom data pipeline management')
  .version(version);

program
  .command('create-pipeline')
  .description('Create a new SchemaLoom data pipeline project')
  .argument('<name>', 'Name of the pipeline project')
  .option('-t, --template <template>', 'Pipeline template to use', 'basic')
  .option('-d, --directory <directory>', 'Directory to create the project in', '.')
  .option('--with-docker', 'Include Docker configuration files')
  .action(createPipeline);

program
  .command('docker-build')
  .description('Build Docker image for a SchemaLoom pipeline')
  .argument('<pipeline-path>', 'Path to the pipeline project')
  .option('-t, --tag <tag>', 'Docker image tag', 'latest')
  .option('-f, --file <file>', 'Dockerfile path', 'Dockerfile')
  .option('--no-cache', 'Build without using cache')
  .option('--push', 'Push the image to registry after building')
  .option('--registry <registry>', 'Docker registry to push to')
  .action(buildDocker);

program
  .command('info')
  .description('Display information about the CLI')
  .action(() => {
    console.log('SchemaLoom CLI');
    console.log('Version:', version);
    console.log('Built with TypeScript and Commander.js');
    console.log('\nAvailable commands:');
    console.log('  create-pipeline - Create a new data pipeline project');
    console.log('  docker-build   - Build Docker image for a pipeline');
    console.log('  info           - Show this information');
  });

program.parse();
