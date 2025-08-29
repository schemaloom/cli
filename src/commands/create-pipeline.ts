import fs from 'fs/promises';
import path from 'path';

interface CreatePipelineOptions {
  template: string;
  directory: string;
  withDocker: boolean;
  withExamples: boolean;
}

const SCHEMA_TEMPLATES = {
  event: {
    name: 'EventListSchema',
    import: 'EventListSchema',
    sampleData: `Event: Tech Conference 2024
Date: March 15-17, 2024
Location: San Francisco, CA
Attendees: 500+`
  },
  product: {
    name: 'ProductListSchema',
    import: 'ProductListSchema',
    sampleData: `Product: Wireless Headphones
Price: $199.99
Category: Electronics
Brand: TechAudio
SKU: WH-001`
  },
  article: {
    name: 'ArticleListSchema',
    import: 'ArticleListSchema',
    sampleData: `Title: AI in Modern Business
Author: John Smith
Publish Date: 2024-01-15
Tags: AI, Business, Technology`
  },
  contact: {
    name: 'ContactListSchema',
    import: 'ContactListSchema',
    sampleData: `Name: Jane Doe
Email: jane@company.com
Company: TechCorp
Position: Senior Developer`
  },
  invoice: {
    name: 'InvoiceListSchema',
    import: 'InvoiceListSchema',
    sampleData: `Invoice Number: INV-001
Date: 2024-01-15
Customer: TechCorp Inc
Items: Software License, 1, $99.99, $99.99`
  }
};

export async function createPipeline(
  name: string,
  options: CreatePipelineOptions
): Promise<void> {
  const projectDir = path.resolve(options.directory, name);
  const schema = SCHEMA_TEMPLATES[options.template as keyof typeof SCHEMA_TEMPLATES] || SCHEMA_TEMPLATES.event;
  
  try {
    await fs.mkdir(projectDir, { recursive: true });
    await fs.mkdir(path.join(projectDir, 'src'), { recursive: true });
    
    await createPackageJson(projectDir, name);
    await createTsConfig(projectDir);
    await createServerFile(projectDir, schema);
    await createEnvFile(projectDir);
    await createReadme(projectDir, name, schema);
    
    if (options.withDocker) {
      await createDockerFiles(projectDir);
    }
    
    if (options.withExamples) {
      await createExamples(projectDir, schema);
    }
    
    console.log(`Pipeline '${name}' created successfully at ${projectDir}`);
    console.log(`Schema: ${schema.name}`);
    console.log('Next steps: cd', name, '&& npm install && npm run build && npm start');
    
  } catch (error) {
    console.error('Failed to create pipeline:', error);
    process.exit(1);
  }
}

async function createPackageJson(projectDir: string, name: string): Promise<void> {
  const pkg = {
    name,
    version: "1.0.0",
    type: "module",
    main: "dist/index.js",
    scripts: {
      build: "tsc",
      dev: "tsx watch src/index.ts",
      start: "node dist/index.js",
      clean: "rm -rf dist"
    },
    dependencies: {
      "@schemaloom/core": "^1.0.0",
      "@hono/node-server": "^1.19.0",
      "hono": "^4.9.4",
      "dotenv": "^17.2.1"
    },
    devDependencies: {
      "@types/node": "^20.11.17",
      "tsx": "^4.7.1",
      "typescript": "^5.8.3"
    }
  };
  
  await fs.writeFile(
    path.join(projectDir, 'package.json'),
    JSON.stringify(pkg, null, 2)
  );

  // Generate package-lock.json by running npm install
  try {
    const { exec } = await import('child_process');
    const { promisify } = await import('util');
    const execAsync = promisify(exec);
    
    console.log('Generating package-lock.json...');
    await execAsync('npm install', { cwd: projectDir });
    console.log('package-lock.json generated successfully');
  } catch (error) {
    console.warn('Warning: Could not generate package-lock.json:', error);
    console.log('You may need to run "npm install" manually in the pipeline directory');
  }
}

async function createTsConfig(projectDir: string): Promise<void> {
  const config = {
    compilerOptions: {
      target: "ES2022",
      module: "ESNext",
      moduleResolution: "bundler",
      outDir: "./dist",
      rootDir: "./src",
      strict: true,
      esModuleInterop: true,
      skipLibCheck: true,
      declaration: true,
      sourceMap: true
    },
    include: ["src/**/*"],
    exclude: ["node_modules", "dist"]
  };
  
  await fs.writeFile(
    path.join(projectDir, 'tsconfig.json'),
    JSON.stringify(config, null, 2)
  );
}

async function createServerFile(projectDir: string, schema: any): Promise<void> {
  const content = `import { createPipeline, startServer } from '@schemaloom/core/server';
import { configDotenv } from 'dotenv';
import type { ServerOptions } from '@schemaloom/core';

configDotenv();

// Create and start the web server
const serverOptions: ServerOptions = {
  port: parseInt(process.env.PORT || '3000'),
  host: process.env.HOST || '0.0.0.0'
};

console.log('Starting SchemaLoom web server...');
console.log('Available endpoints:');
console.log('  GET  /health - Health check');
console.log('  POST /extract - Data extraction (file upload)');
console.log('  POST /extract/custom - Custom schema extraction');
console.log('  GET  /extract - API documentation');

// Start the server
startServer(serverOptions);

// Export for testing
export { createPipeline };
`;

  await fs.writeFile(path.join(projectDir, 'src/index.ts'), content);
}

async function createEnvFile(projectDir: string): Promise<void> {
  const env = `# Server Configuration
PORT=3000
HOST=0.0.0.0

# Google API Configuration
GOOGLE_API_KEY=your_api_key_here

# Extraction Configuration
EXTRACTION_TIMEOUT=30000
MAX_CHUNK_SIZE=100000
CHUNK_OVERLAP=0
TEMPERATURE=0
MODEL=gemini-2.5-flash

# Logging
LOG_LEVEL=info
`;

  await fs.writeFile(path.join(projectDir, '.env'), env);
}

async function createReadme(projectDir: string, name: string, schema: any): Promise<void> {
  const readme = `# ${name}

SchemaLoom web server pipeline using ${schema.name}.

## Features

- Web server with REST API endpoints
- AI-powered data extraction using Gemini
- Schema validation with ${schema.name}
- Configurable extraction parameters
- File upload support
- Health check endpoint

## Quick Start

\`\`\`bash
npm install
# Edit .env with your Google API key
npm run build
npm start
\`\`\`

## Docker Usage

\`\`\`bash
# Build and run with Docker
docker build -t my-pipeline .
docker run -p 3000:3000 -e GOOGLE_API_KEY=your_api_key_here my-pipeline

# Or use docker-compose
docker-compose up --build
\`\`\`

## API Endpoints

- **GET /health** - Health check
- **POST /extract** - Extract data using predefined schemas
- **POST /extract/custom** - Extract using custom schema definition
- **GET /extract** - API documentation

## Usage Examples

### Extract with predefined schema
\`\`\`bash
curl -X POST http://localhost:3000/extract \\
  -F "file=@data.txt" \\
  -F "schema=${schema.name.toLowerCase()}" \\
  -F "chunkSize=50000" \\
  -F "temperature=0.1"
\`\`\`

### Extract with custom schema
\`\`\`bash
curl -X POST http://localhost:3000/extract/custom \\
  -H "Content-Type: application/json" \\
  -d '{
    "content": "Your text here",
    "schemaDefinition": {
      "type": "object",
      "properties": {
        "name": {"type": "string"},
        "value": {"type": "number"}
      }
    }
  }'
\`\`\`

## Configuration

Edit \`.env\` to configure:
- Server port and host
- Google API key
- Extraction parameters (chunk size, temperature, model)

## Development

\`\`\`bash
npm run dev    # Watch mode with hot reload
npm run build  # Production build
npm start      # Run production server
\`\`\`

## Schema

This pipeline uses ${schema.name} for data extraction and validation.
`;

  await fs.writeFile(path.join(projectDir, 'README.md'), readme);
}

async function createDockerFiles(projectDir: string): Promise<void> {
  const dockerfile = `FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
RUN npm prune --omit=dev
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \\
  CMD node -e "require('http').get('http://localhost:3000/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1) })"
CMD ["npm", "start"]
`;

  const dockerignore = `node_modules
.git
dist
*.log
`;

  const compose = `version: '3.8'
services:
  pipeline:
    build: .
    ports: ["3000:3000"]
    environment:
      - PORT=3000
      - HOST=0.0.0.0
      - GOOGLE_API_KEY=\${GOOGLE_API_KEY}
    env_file: [.env]
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
`;

  await fs.writeFile(path.join(projectDir, 'Dockerfile'), dockerfile);
  await fs.writeFile(path.join(projectDir, '.dockerignore'), dockerignore);
  await fs.writeFile(path.join(projectDir, 'docker-compose.yml'), compose);
}

async function createExamples(projectDir: string, schema: any): Promise<void> {
  const examplesDir = path.join(projectDir, 'examples');
  await fs.mkdir(examplesDir, { recursive: true });
  
  const sampleFile = `# Sample data for ${schema.name}
${schema.sampleData}
`;

  const testScript = `import { readFileSync } from 'fs';
import fetch from 'node-fetch';

async function testAPI() {
  try {
    const sampleData = readFileSync('./examples/sample.txt', 'utf-8');
    
    // Test health endpoint
    const healthResponse = await fetch('http://localhost:3000/health');
    console.log('Health check:', healthResponse.status === 200 ? 'OK' : 'FAILED');
    
    // Test extraction endpoint
    const formData = new FormData();
    formData.append('file', new Blob([sampleData], { type: 'text/plain' }), 'sample.txt');
    formData.append('schema', '${schema.name.toLowerCase()}');
    
    const extractResponse = await fetch('http://localhost:3000/extract', {
      method: 'POST',
      body: formData
    });
    
    if (extractResponse.ok) {
      const result = await extractResponse.json();
      console.log('Extraction successful:', JSON.stringify(result, null, 2));
    } else {
      console.error('Extraction failed:', extractResponse.statusText);
    }
    
  } catch (error) {
    console.error('Test failed:', error);
  }
}

testAPI();
`;

  const curlExamples = `# Test health endpoint
curl http://localhost:3000/health

# Test extraction with file upload
curl -X POST http://localhost:3000/extract \\
  -F "file=@sample.txt" \\
  -F "schema=${schema.name.toLowerCase()}" \\
  -F "chunkSize=50000" \\
  -F "temperature=0.1"

# Test custom schema extraction
curl -X POST http://localhost:3000/extract/custom \\
  -H "Content-Type: application/json" \\
  -d '{
    "content": "Your text content here",
    "schemaDefinition": {
      "type": "object",
      "properties": {
        "name": {"type": "string"},
        "value": {"type": "number"}
      }
    }
  }'

# Get API documentation
curl http://localhost:3000/extract
`;

  await fs.writeFile(path.join(examplesDir, 'sample.txt'), sampleFile);
  await fs.writeFile(path.join(examplesDir, 'test-api.ts'), testScript);
  await fs.writeFile(path.join(examplesDir, 'curl-examples.sh'), curlExamples);
}
