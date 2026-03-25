import { aiClient } from '../../utils/ai-client.js';
import { logger } from '../../utils/logger.js';
import type { SPEC, Requirement } from '../../interfaces/types.js';

export class SpecGenerator {
  async generate(requirement: Requirement): Promise<SPEC> {
    logger.info('Generating SPEC from requirement', { projectPath: requirement.projectPath });

    const prompt = this.buildSPECPrompt(requirement);

    const response = await aiClient.complete({
      provider: 'anthropic',
      model: 'claude-3-sonnet-20240229',
      messages: [{ role: 'user', content: prompt }],
      maxTokens: 4096,
      temperature: 0.5,
    });

    return this.parseSPECResponse(response.content, requirement);
  }

  buildSPECPrompt(requirement: Requirement): string {
    return `You are a software architect. Given the following requirement, generate a detailed SPEC document.

Requirement:
${requirement.raw}

Project Path: ${requirement.projectPath}

Generate a SPEC document with the following structure:
- summary: Brief summary of the project
- components: Array of component specifications (name, type, filePath, description, props, dependencies)
- dataModels: Array of data models (name, fields with name, type, optional)
- apiContracts: Array of API contracts (method, path, requestSchema, responseSchema)
- aiCodingAssistance: SDK suggestions, prompt optimization tips, model recommendations
- aiTestPlan: Test cases, mock data suggestions, boundary conditions
- integrationInstructions: Steps to integrate the components

Return the response as a valid JSON object.`;
  }

  parseSPECResponse(content: string, requirement: Requirement): SPEC {
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in response');
      }
      const spec = JSON.parse(jsonMatch[0]) as SPEC;
      spec.requirement = requirement.raw;
      return spec;
    } catch (error) {
      logger.error('Failed to parse SPEC', { error: String(error) });
      throw new Error(`Failed to generate valid SPEC: ${error}`);
    }
  }
}

export const specGenerator = new SpecGenerator();
