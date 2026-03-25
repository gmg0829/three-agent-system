import { aiClient } from '../../utils/ai-client.js';
import { logger } from '../../utils/logger.js';
import type { ComponentSpec, GeneratedCode, SPEC } from '../../interfaces/types.js';

export class CodeGenerator {
  async generate(component: ComponentSpec, requirement: string): Promise<{ code: string; tests: string }> {
    logger.info('Generating code for component', { component: component.name, type: component.type });

    const codePrompt = this.buildCodePrompt(component, requirement);
    const testPrompt = this.buildTestPrompt(component, requirement);

    const [codeResponse, testResponse] = await Promise.all([
      aiClient.complete({
        provider: 'anthropic',
        model: 'claude-3-sonnet-20240229',
        messages: [{ role: 'user', content: codePrompt }],
        maxTokens: 4096,
        temperature: 0.3,
      }),
      aiClient.complete({
        provider: 'anthropic',
        model: 'claude-3-sonnet-20240229',
        messages: [{ role: 'user', content: testPrompt }],
        maxTokens: 2048,
        temperature: 0.3,
      }),
    ]);

    return {
      code: codeResponse.content,
      tests: testResponse.content,
    };
  }

  private buildCodePrompt(component: ComponentSpec, requirement: string): string {
    return `Generate ${component.type} "${component.name}" for the following requirement.

File Path: ${component.filePath}
Description: ${component.description}
Props: ${JSON.stringify(component.props || {})}
Dependencies: ${JSON.stringify(component.dependencies || [])}

Requirement: ${requirement}

Generate clean, well-documented code that:
1. Follows best practices for ${component.type}
2. Includes proper TypeScript types
3. Has JSDoc comments where appropriate
4. Is production-ready

Return only the code content without markdown formatting.`;
  }

  private buildTestPrompt(component: ComponentSpec, requirement: string): string {
    return `Generate tests for ${component.type} "${component.name}".

File Path: ${component.filePath}
Description: ${component.description}
Props: ${JSON.stringify(component.props || {})}

Requirement: ${requirement}

Generate Jest/Bun test code that:
1. Tests all public interfaces
2. Covers edge cases
3. Uses appropriate mocks
4. Has descriptive test names

Return only the test code without markdown formatting.`;
  }
}

export const codeGenerator = new CodeGenerator();

/**
 * Build a comprehensive code generation prompt from a full SPEC
 */
export function buildCodeGenPrompt(spec: SPEC): string {
  return `You are an expert code generator. Generate complete, runnable code files based on the following specification.

## Requirement Summary
${spec.requirement}

## Full Specification

### Summary
${spec.summary}

### Components to Generate
${spec.components.map((c, i) => `
#### Component ${i + 1}: ${c.name} (${c.type})
- File Path: ${c.filePath}
- Description: ${c.description}
${c.props ? `- Props: ${JSON.stringify(c.props, null, 2)}` : ''}
${c.dependencies ? `- Dependencies: ${c.dependencies.join(', ')}` : ''}
`).join('\n')}

### Data Models
${spec.dataModels.map((dm, i) => `
#### DataModel ${i + 1}: ${dm.name}
${dm.fields.map((f) => `- ${f.name}: ${f.type}${f.optional ? ' (optional)' : ''}`).join('\n')}
`).join('\n')}

### API Contracts
${spec.apiContracts.map((api, i) => `
#### API ${i + 1}: ${api.method} ${api.path}
${api.requestSchema ? `- Request Schema: ${JSON.stringify(api.requestSchema, null, 2)}` : ''}
${api.responseSchema ? `- Response Schema: ${JSON.stringify(api.responseSchema, null, 2)}` : ''}
`).join('\n')}

### AI Coding Assistance
- Suggested SDKs: ${spec.aiCodingAssistance.suggestedSDKs.join(', ')}
- Prompt Optimization: ${spec.aiCodingAssistance.promptOptimization.join(', ')}
- Model Recommendations: ${spec.aiCodingAssistance.modelRecommendations}

### AI Test Plan
- Test Cases: ${spec.aiTestPlan.testCases.join(', ')}
- Mock Data Suggestions: ${spec.aiTestPlan.mockDataSuggestions.join(', ')}
- Boundary Conditions: ${spec.aiTestPlan.boundaryConditions.join(', ')}

### Integration Instructions
${spec.integrationInstructions.map((inst, i) => `${i + 1}. ${inst}`).join('\n')}

## Output Format
Return a JSON object with the following structure:
{
  "files": {
    "filePath1": "full file content...",
    "filePath2": "full file content..."
  },
  "tests": {
    "testFilePath1": "full test content...",
    "testFilePath2": "full test content..."
  },
  "integrationNotes": "Notes about how to integrate these files together..."
}

Important:
1. Generate COMPLETE, runnable code files - not snippets
2. Include all necessary imports, exports, and type definitions
3. Follow TypeScript best practices
4. Add JSDoc comments for complex logic
5. Tests should be Jest/Bun compatible
6. Return ONLY the JSON object without markdown formatting`;
}

/**
 * Parse the AI response into structured code generation output
 */
export function parseCodeGenResponse(content: string): {
  files: Record<string, string>;
  tests: Record<string, string>;
  integrationNotes: string;
} {
  try {
    // Try to extract JSON from the response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      logger.warn('parseCodeGenResponse: No JSON found in response');
      return { files: {}, tests: {}, integrationNotes: '' };
    }

    const parsed = JSON.parse(jsonMatch[0]);

    return {
      files: parsed.files || {},
      tests: parsed.tests || {},
      integrationNotes: parsed.integrationNotes || '',
    };
  } catch (error) {
    logger.error('parseCodeGenResponse: Failed to parse response', { error: String(error) });
    return { files: {}, tests: {}, integrationNotes: '' };
  }
}

/**
 * Generate a variation seed for parallel code generation
 * This creates a unique seed based on component names to ensure
 * different variations when generating in parallel
 */
export function generateVariationSeed(components: ComponentSpec[]): string {
  const componentNames = components.map((c) => c.name).sort().join('|');
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 9);

  return `variation_${timestamp}_${random}_${Buffer.from(componentNames).toString('base64').substring(0, 16)}`;
}
