#!/usr/bin/env bun

import { plannerAgent } from './agents/planner/index.js';
import { generatorAgent, runGenerator, runParallelGenerators } from './agents/generator/index.js';
import { evaluateCode, rankResults } from './agents/evaluator/index.js';
import { aiClient } from './utils/ai-client.js';
import { logger } from './utils/logger.js';
import type { Requirement, SPEC, GeneratedCode } from './interfaces/types.js';
import type { EvaluationResult } from './agents/evaluator/index.js';
import * as fs from 'fs';
import * as path from 'path';

interface CLIArgs {
  requirement?: string;
  projectPath?: string;
  outputSpec?: string;
  plannerModel?: string;
  generatorModel?: string;
  verbose?: boolean;
  parallel?: number;
  evaluate?: boolean;
}

function parseArgs(): CLIArgs {
  const args = process.argv.slice(2);
  const result: CLIArgs = {};

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg === '--requirement' || arg === '-r') {
      result.requirement = args[++i];
    } else if (arg === '--project' || arg === '-p') {
      result.projectPath = args[++i];
    } else if (arg === '--output-spec' || arg === '-o') {
      result.outputSpec = args[++i];
    } else if (arg === '--planner-model') {
      result.plannerModel = args[++i];
    } else if (arg === '--generator-model') {
      result.generatorModel = args[++i];
    } else if (arg === '--verbose' || arg === '-v') {
      result.verbose = true;
    } else if (arg === '--parallel') {
      result.parallel = parseInt(args[++i], 10) || 3;
    } else if (arg === '--evaluate' || arg === '-e') {
      result.evaluate = true;
    } else if (arg === '--help' || arg === '-h') {
      printHelp();
      process.exit(0);
    } else if (!arg.startsWith('-')) {
      // Positional argument as requirement
      result.requirement = arg;
    }
  }

  return result;
}

function printHelp(): void {
  console.log(`
three-agent-system - AI-Powered Code Generation System

Usage:
  bun run src/cli.ts [options] [requirement]

Options:
  -r, --requirement <text>    The requirement description
  -p, --project <path>        Path to the project directory (default: ./)
  -o, --output-spec <path>   Optional path to save SPEC JSON file
  --planner-model <model>     Model for Planner (default: claude-3-sonnet-20240229)
  --generator-model <model>   Model for Generator (default: gpt-4-turbo-preview)
  --parallel <N>              Number of parallel generators (default: 1, Phase 2)
  -e, --evaluate               Run evaluator and rank results (Phase 2)
  -v, --verbose               Enable verbose logging
  -h, --help                  Show this help message

Examples:
  bun run src/cli.ts "Add user login"
  bun run src/cli.ts --requirement "Add user login" --project ./my-project
  bun run src/cli.ts -r "Add user login" -p ./my-project -o ./spec.json
  bun run src/cli.ts -r "Add user login" --parallel 3 --evaluate
  bun run src/cli.ts -r "Add user login" --parallel 5
  `);
}

function validateApiKeys(): void {
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (!anthropicKey) {
    logger.error('ANTHROPIC_API_KEY is not set. Please set it in your environment.');
    process.exit(1);
  }

  if (!openaiKey) {
    logger.error('OPENAI_API_KEY is not set. Please set it in your environment.');
    process.exit(1);
  }
}

async function runPlannerWithModel(requirement: Requirement, model?: string): Promise<SPEC> {
  logger.info('Running Planner', { model: model || 'claude-3-sonnet-20240229' });

  // Use the planner agent which internally uses aiClient with Anthropic
  const spec = await plannerAgent.plan(requirement);
  return spec;
}

async function runGeneratorWithModel(spec: SPEC, model?: string): Promise<GeneratedCode> {
  logger.info('Running Generator', { model: model || 'gpt-4-turbo-preview' });

  const instanceId = `gen_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

  // Use runGenerator which handles the full generation flow
  const generated = await runGenerator(spec, { instanceId });
  return generated;
}

async function writeFiles(projectPath: string, generated: GeneratedCode): Promise<void> {
  const resolvedProjectPath = path.resolve(projectPath);

  // Ensure project directory exists
  if (!fs.existsSync(resolvedProjectPath)) {
    fs.mkdirSync(resolvedProjectPath, { recursive: true });
  }

  // Write generated files
  for (const [filePath, content] of Object.entries(generated.files)) {
    const fullPath = path.join(resolvedProjectPath, filePath);
    const dir = path.dirname(fullPath);

    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    try {
      fs.writeFileSync(fullPath, content, 'utf-8');
      logger.debug('File written', { path: fullPath });
    } catch (error) {
      logger.error('Failed to write file', { path: fullPath, error: String(error) });
      throw error;
    }
  }

  // Write test files
  for (const [filePath, content] of Object.entries(generated.tests)) {
    const fullPath = path.join(resolvedProjectPath, filePath);
    const dir = path.dirname(fullPath);

    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    try {
      fs.writeFileSync(fullPath, content, 'utf-8');
      logger.debug('Test file written', { path: fullPath });
    } catch (error) {
      logger.error('Failed to write test file', { path: fullPath, error: String(error) });
      throw error;
    }
  }
}

async function saveSpecToFile(spec: SPEC, outputPath: string): Promise<void> {
  const resolvedPath = path.resolve(outputPath);
  const dir = path.dirname(resolvedPath);

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  try {
    fs.writeFileSync(resolvedPath, JSON.stringify(spec, null, 2), 'utf-8');
    logger.info('SPEC saved to file', { path: resolvedPath });
  } catch (error) {
    logger.error('Failed to save SPEC file', { path: resolvedPath, error: String(error) });
    throw error;
  }
}

async function main() {
  const args = parseArgs();

  if (args.verbose) {
    logger.info('Running in verbose mode');
  }

  // Validate requirement is provided
  if (!args.requirement) {
    logger.error('Requirement is required. Use --help for usage information.');
    process.exit(1);
  }

  // Validate API keys
  validateApiKeys();

  const projectPath = args.projectPath || './';
  const parallelCount = args.parallel || 1;
  const shouldEvaluate = args.evaluate || false;

  const requirement: Requirement = {
    raw: args.requirement,
    projectPath: projectPath,
    createdAt: new Date(),
  };

  console.log('\n=== Three-Agent System ===');
  console.log(`Requirement: ${requirement.raw}`);
  console.log(`Project: ${projectPath}`);
  console.log(`Parallel Generators: ${parallelCount}`);
  console.log(`Evaluator: ${shouldEvaluate ? 'Enabled' : 'Disabled'}`);
  console.log('');

  let spec: SPEC;
  let generated: GeneratedCode | GeneratedCode[];

  // Phase 1: Run Planner
  console.log('--- [1/3] Running Planner ---');
  try {
    spec = await runPlannerWithModel(requirement, args.plannerModel);
    console.log(`Summary: ${spec.summary}`);
    console.log(`Components: ${spec.components.length}`);
  } catch (error) {
    console.log(`\nError: Planner failed - ${String(error)}`);
    process.exit(1);
  }
  console.log('');

  // Optional: Save SPEC to file
  if (args.outputSpec) {
    try {
      await saveSpecToFile(spec, args.outputSpec);
      console.log(`SPEC saved to: ${args.outputSpec}`);
      console.log('');
    } catch (error) {
      console.log(`Warning: Failed to save SPEC file - ${String(error)}`);
    }
  }

  // Phase 2: Run Generator (or Parallel Generators)
  console.log('--- [2/3] Running Generator ---');
  try {
    if (parallelCount > 1) {
      // Phase 2: Parallel Generation
      console.log(`Running ${parallelCount} parallel generators...`);
      const results = await runParallelGenerators(spec, { count: parallelCount });
      generated = results;
      console.log(`Generated ${results.length} code variants`);

      if (shouldEvaluate && results.length > 0) {
        // Phase 2: Evaluation and Ranking
        console.log('\n--- [2b/3] Running Evaluator ---');
        const ranked = await rankResults(results);
        console.log('\n=== Rankings ===');
        ranked.forEach((result: EvaluationResult, i: number) => {
          console.log(`${i + 1}. ${result.instanceId}: ${result.overall}/100`);
          console.log(`   Functionality: ${result.scores.functionality} | UX: ${result.scores.userExperience} | Quality: ${result.scores.codeQuality} | Performance: ${result.scores.performance} | Security: ${result.scores.security}`);
        });
        console.log('');

        // Use the top-ranked result for file writing
        generated = results;
        const topResult = ranked[0];
        console.log(`Top candidate: ${topResult.instanceId} (score: ${topResult.overall}/100)`);
        console.log(`Strengths: ${topResult.details.strengths.join(', ')}`);
        if (topResult.details.recommendations.length > 0) {
          console.log(`Recommendations: ${topResult.details.recommendations.join(', ')}`);
        }
        console.log('');
      }
    } else {
      // Phase 1: Single Generator
      generated = await runGeneratorWithModel(spec, args.generatorModel);
      const fileCount = Object.keys(generated.files).length;
      const testCount = Object.keys(generated.tests).length;
      console.log(`Generated ${fileCount} files, ${testCount} test files`);
    }
  } catch (error) {
    console.log(`\nError: Generator failed - ${String(error)}`);
    process.exit(1);
  }
  console.log('');

  // Phase 3: Write Files
  console.log('--- [3/3] Writing Files ---');
  try {
    // Handle both single and multiple generated results
    const resultsToWrite = Array.isArray(generated) ? generated : [generated];

    for (const gen of resultsToWrite) {
      const prefix = resultsToWrite.length > 1 ? `[${gen.instanceId}] ` : '';
      console.log(`${prefix}Writing files...`);

      // Add instanceId subdirectory for parallel results
      const outputPath = resultsToWrite.length > 1
        ? path.join(projectPath, gen.instanceId)
        : projectPath;

      await writeFiles(outputPath, gen);

      // List created files
      const allFiles = [...Object.keys(gen.files), ...Object.keys(gen.tests)];
      for (const filePath of allFiles) {
        console.log(`${prefix}Created: ${filePath}`);
      }
    }
  } catch (error) {
    console.log(`\nError: File write failed - ${String(error)}`);
    process.exit(1);
  }
  console.log('');

  // Summary
  console.log('=== Complete ===');
  if (Array.isArray(generated) && generated.length > 0) {
    console.log(`Generated ${generated.length} code variants`);
    console.log(`Integration: ${generated[0].integrationNotes || 'See SPEC for integration instructions'}`);
  } else if (!Array.isArray(generated)) {
    console.log(`Integration: ${generated.integrationNotes || 'See SPEC for integration instructions'}`);
  }
  console.log('');
}

main().catch((error) => {
  logger.error('Unexpected error', { error: String(error) });
  console.log(`\nError: ${String(error)}`);
  process.exit(1);
});
