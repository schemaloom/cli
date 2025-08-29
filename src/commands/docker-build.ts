import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';

const execAsync = promisify(exec);

interface DockerBuildOptions {
  tag: string;
  file: string;
  cache: boolean;
  push: boolean;
  registry?: string;
}

export async function buildDocker(
  pipelinePath: string,
  options: DockerBuildOptions
): Promise<void> {
  const resolvedPath = path.resolve(pipelinePath);
  
  try {
    await fs.access(resolvedPath);
    await fs.access(path.join(resolvedPath, options.file));
  } catch {
    console.error(`Pipeline or Dockerfile not found: ${resolvedPath}`);
    process.exit(1);
  }

  const imageName = `schemaloom-${path.basename(resolvedPath)}:${options.tag}`;
  
  try {
    const buildArgs = [
      'build',
      '-f', options.file,
      '-t', imageName,
      ...(options.cache ? [] : ['--no-cache']),
      '.'
    ];

    console.log(`Building Docker image: ${imageName}`);
    const { stdout, stderr } = await execAsync(
      `docker ${buildArgs.join(' ')}`,
      { cwd: resolvedPath }
    );

    if (stderr) console.warn('Build warnings:', stderr);
    console.log('Docker image built successfully');

    if (options.push && options.registry) {
      const registryImage = `${options.registry}/${imageName}`;
      await execAsync(`docker tag ${imageName} ${registryImage}`);
      await execAsync(`docker push ${registryImage}`);
      console.log(`Image pushed to registry: ${registryImage}`);
    }

    console.log(`Run with: docker run -p 3000:3000 ${imageName}`);
    
  } catch (error) {
    console.error('Docker build failed:', error);
    process.exit(1);
  }
}
