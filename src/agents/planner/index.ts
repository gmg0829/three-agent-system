import { specGenerator } from './spec-generator.js';
import { aiWeaver } from './ai-weaver.js';
import { logger } from '../../utils/logger.js';
import type { Requirement, SPEC, AICodingAssistance, AITestPlan } from '../../interfaces/types.js';

export class PlannerAgent {
  async plan(requirement: Requirement): Promise<SPEC> {
    return this.runPlanner(requirement);
  }

  async runPlanner(requirement: Requirement): Promise<SPEC> {
    logger.info('PlannerAgent: Starting planning phase', { projectPath: requirement.projectPath });

    // Step 1: Generate base SPEC
    const spec = await specGenerator.generate(requirement);
    logger.info('PlannerAgent: Base SPEC generated', { componentCount: spec.components.length });

    // Step 2: Generate AI coding assistance
    const aiCodingAssistance: AICodingAssistance = {
      suggestedSDKs: [],
      promptOptimization: [],
      modelRecommendations: '',
    };

    for (const component of spec.components) {
      try {
        const weaveResult = await aiWeaver.weave(component, requirement.raw);
        aiCodingAssistance.suggestedSDKs.push(...(weaveResult as any).suggestedSDKs || []);
        aiCodingAssistance.promptOptimization.push(weaveResult.optimizedPrompt);
        aiCodingAssistance.modelRecommendations = weaveResult.suggestedModel;
        logger.debug('PlannerAgent: Component coding assistance generated', {
          component: component.name,
          model: weaveResult.suggestedModel,
        });
      } catch (error) {
        logger.warn('PlannerAgent: Failed to generate coding assistance for component', {
          component: component.name,
          error: String(error),
        });
      }
    }

    // Step 3: Generate AI test plan
    const aiTestPlan: AITestPlan = {
      testCases: [],
      mockDataSuggestions: [],
      boundaryConditions: [],
    };

    for (const component of spec.components) {
      try {
        const testPrompt = aiWeaver.buildAITestPlanPrompt(component, requirement.raw);
        // Parse test plan from prompt content (simplified - actual implementation would call AI)
        aiTestPlan.testCases.push(`${component.name}: Verify basic functionality`);
        aiTestPlan.mockDataSuggestions.push(`Mock data for ${component.name}`);
        aiTestPlan.boundaryConditions.push(`${component.name}: Empty input handling`);
        logger.debug('PlannerAgent: Component test plan generated', {
          component: component.name,
        });
      } catch (error) {
        logger.warn('PlannerAgent: Failed to generate test plan for component', {
          component: component.name,
          error: String(error),
        });
      }
    }

    // Step 4: Assemble and return complete SPEC
    spec.aiCodingAssistance = aiCodingAssistance;
    spec.aiTestPlan = aiTestPlan;

    logger.info('PlannerAgent: Planning complete');
    return spec;
  }
}

export const plannerAgent = new PlannerAgent();