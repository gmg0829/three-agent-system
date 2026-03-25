import { codeGenerator, buildCodeGenPrompt, parseCodeGenResponse, generateVariationSeed } from './code-generator.js';
import { aiClient } from '../../utils/ai-client.js';
import { logger } from '../../utils/logger.js';
import type { SPEC, GeneratedCode, ComponentSpec } from '../../interfaces/types.js';

export interface RunGeneratorOptions {
  instanceId: string;
  temperature?: number;
}

export class GeneratorAgent {
  async generate(spec: SPEC): Promise<GeneratedCode> {
    logger.info('GeneratorAgent: Starting code generation', {
      componentCount: spec.components.length,
    });

    const instanceId = this.generateInstanceId();
    const files: Record<string, string> = {};
    const tests: Record<string, string> = {};

    for (const component of spec.components) {
      try {
        const { code, tests: componentTests } = await codeGenerator.generate(
          component,
          spec.requirement
        );
        files[component.filePath] = code;
        tests[`${component.filePath}.test.ts`] = componentTests;
        logger.debug('GeneratorAgent: Component generated', { component: component.name });
      } catch (error) {
        logger.error('GeneratorAgent: Failed to generate component', {
          component: component.name,
          error: String(error),
        });
      }
    }

    const result: GeneratedCode = {
      instanceId,
      files,
      tests,
      integrationNotes: spec.integrationInstructions.join('\n'),
    };

    logger.info('GeneratorAgent: Code generation complete', { instanceId });
    return result;
  }

  private generateInstanceId(): string {
    return `gen_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }
}

export const generatorAgent = new GeneratorAgent();

/**
 * Run the generator with a full SPEC and optional temperature for parallel generation
 *
 * Phase 2: This function supports parallel generation with temperature control
 *
 * @param spec - The full specification object
 * @param options - Options including instanceId and optional temperature
 * @returns Promise<GeneratedCode> with files, tests, and integration notes
 */
export async function runGenerator(
  spec: SPEC,
  options: RunGeneratorOptions
): Promise<GeneratedCode> {
  const { instanceId, temperature } = options;

  logger.info('runGenerator: Starting generation', {
    instanceId,
    componentCount: spec.components.length,
    temperature,
  });

  // Build the comprehensive code generation prompt
  const prompt = buildCodeGenPrompt(spec);

  // Call AI to generate complete code
  const response = await aiClient.complete({
    provider: 'anthropic',
    model: 'claude-3-sonnet-20240229',
    messages: [{ role: 'user', content: prompt }],
    maxTokens: 8192,
    temperature: temperature ?? 0.3,
  });

  // Parse the AI response
  const { files, tests, integrationNotes } = parseCodeGenResponse(response.content);

  const result: GeneratedCode = {
    instanceId,
    files,
    tests,
    integrationNotes,
  };

  logger.info('runGenerator: Generation complete', {
    instanceId,
    fileCount: Object.keys(files).length,
    testCount: Object.keys(tests).length,
  });

  return result;
}

/**
 * Run multiple generators in parallel with different temperatures
 *
 * Phase 2: Parallel generation capability
 *
 * @param spec - The full specification object
 * @param options - Options including count (number of parallel instances) and temperature settings
 * @returns Promise<GeneratedCode[]> with results from all successful generations
 */
export async function runParallelGenerators(
  spec: SPEC,
  options: {
    count: number;
  }
): Promise<GeneratedCode[]> {
  const { count } = options;

  logger.info('runParallelGenerators: Starting parallel generation', {
    count,
    componentCount: spec.components.length,
  });

  // Create promises for parallel execution with varying temperatures
  const promises = Array.from({ length: count }, (_, i) =>
    runGenerator(spec, {
      instanceId: `gen-${i + 1}`,
      temperature: 0.7 + (i * 0.1), // Different temperatures for variation
    })
  );

  const results = await Promise.allSettled(promises);

  // Collect successful results
  const successfulResults = results
    .filter((r): r is PromiseFulfilledResult<GeneratedCode> => r.status === 'fulfilled')
    .map(r => r.value);

  logger.info('runParallelGenerators: Parallel generation complete', {
    total: count,
    successful: successfulResults.length,
    failed: count - successfulResults.length,
  });

  return successfulResults;
}

// Re-export for convenience
export { codeGenerator, buildCodeGenPrompt, parseCodeGenResponse, generateVariationSeed };
