import { aiClient } from '../../utils/ai-client.js';
import { logger } from '../../utils/logger.js';
import type { ComponentSpec } from '../../interfaces/types.js';

export interface AIWeaveResult {
  optimizedPrompt: string;
  suggestedModel: string;
  estimatedTokens: number;
}

export class AIWeaver {
  async weave(component: ComponentSpec, requirement: string): Promise<AIWeaveResult> {
    logger.info('Weaving AI assistance for component', { component: component.name });

    const prompt = this.buildAICodingAssistancePrompt(component, requirement);

    const response = await aiClient.complete({
      provider: 'anthropic',
      model: 'claude-3-sonnet-20240229',
      messages: [{ role: 'user', content: prompt }],
      maxTokens: 2048,
      temperature: 0.3,
    });

    return this.parseWeaveResult(response.content);
  }

  buildAICodingAssistancePrompt(component: ComponentSpec, requirement: string): string {
    return `You are an AI coding assistant specialized in optimizing prompts for code generation.

Component: ${component.name}
Type: ${component.type}
File Path: ${component.filePath}
Description: ${component.description}
Props: ${JSON.stringify(component.props || {})}
Dependencies: ${JSON.stringify(component.dependencies || [])}

Requirement: ${requirement}

Generate an optimized prompt that:
1. Clearly describes what the component should do
2. Specifies the exact file structure and code conventions
3. Includes all necessary imports and dependencies
4. Describes expected inputs/outputs (props)
5. Mentions any framework-specific patterns to follow

Return a JSON object with:
- optimizedPrompt: The optimized prompt string
- suggestedModel: Recommended AI model for this task
- estimatedTokens: Estimated token count for the prompt`;
  }

  buildAITestPlanPrompt(component: ComponentSpec, requirement: string): string {
    return `You are an AI testing assistant specialized in creating comprehensive test plans.

Component: ${component.name}
Type: ${component.type}
File Path: ${component.filePath}
Description: ${component.description}
Props: ${JSON.stringify(component.props || {})}
Dependencies: ${JSON.stringify(component.dependencies || [])}

Requirement: ${requirement}

Generate a comprehensive test plan that includes:
1. testCases: Array of specific test cases to verify component functionality
2. mockDataSuggestions: Suggestions for mock data needed for testing
3. boundaryConditions: Edge cases and boundary conditions to test

Return a JSON object with:
- testCases: Array of test case descriptions
- mockDataSuggestions: Array of mock data suggestions
- boundaryConditions: Array of boundary conditions to test`;
  }

  private parseWeaveResult(content: string): AIWeaveResult {
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in response');
      }
      return JSON.parse(jsonMatch[0]) as AIWeaveResult;
    } catch (error) {
      logger.error('Failed to parse AI weave result', { error: String(error) });
      throw new Error(`Failed to parse weave result: ${error}`);
    }
  }
}

export const aiWeaver = new AIWeaver();
