import { describe, expect, test } from 'bun:test';
import type { SPEC, GeneratedCode, ComponentSpec } from '../src/interfaces/types';

describe('GeneratorAgent', () => {
  test('GeneratorAgent should be importable without initialization', async () => {
    const { GeneratorAgent } = await import('../src/agents/generator/index');
    const generator = new GeneratorAgent();
    expect(generator).toBeInstanceOf(GeneratorAgent);
    expect(typeof generator.generate).toBe('function');
  });
});

describe('CodeGenerator', () => {
  test('CodeGenerator should be importable', async () => {
    const { codeGenerator } = await import('../src/agents/generator/code-generator');
    expect(codeGenerator).toBeDefined();
    expect(typeof codeGenerator.generate).toBe('function');
  });
});

describe('Generator Exports', () => {
  test('should export runGenerator function', async () => {
    const { runGenerator } = await import('../src/agents/generator/index');
    expect(typeof runGenerator).toBe('function');
  });

  test('should export buildCodeGenPrompt function', async () => {
    const { buildCodeGenPrompt } = await import('../src/agents/generator/code-generator');
    expect(typeof buildCodeGenPrompt).toBe('function');
  });

  test('should export parseCodeGenResponse function', async () => {
    const { parseCodeGenResponse } = await import('../src/agents/generator/code-generator');
    expect(typeof parseCodeGenResponse).toBe('function');
  });

  test('should export generateVariationSeed function', async () => {
    const { generateVariationSeed } = await import('../src/agents/generator/code-generator');
    expect(typeof generateVariationSeed).toBe('function');
  });
});

describe('buildCodeGenPrompt', () => {
  test('should build a prompt from a SPEC object', async () => {
    const { buildCodeGenPrompt } = await import('../src/agents/generator/code-generator');

    const spec: SPEC = {
      requirement: 'Build a user authentication system',
      summary: 'Authentication system with login/logout',
      components: [
        {
          name: 'AuthProvider',
          type: 'component',
          filePath: 'src/components/AuthProvider.tsx',
          description: 'React context provider for authentication',
          props: { children: 'ReactNode' },
          dependencies: ['react'],
        },
      ],
      dataModels: [
        {
          name: 'User',
          fields: [
            { name: 'id', type: 'string', optional: false },
            { name: 'email', type: 'string', optional: false },
          ],
        },
      ],
      apiContracts: [
        {
          method: 'POST',
          path: '/api/auth/login',
          requestSchema: { email: 'string', password: 'string' },
          responseSchema: { token: 'string', user: 'User' },
        },
      ],
      aiCodingAssistance: {
        suggestedSDKs: ['@clerk/clerk-react', 'firebase'],
        promptOptimization: ['Use environment variables', 'Implement token refresh'],
        modelRecommendations: 'Use claude-3-sonnet for best results',
      },
      aiTestPlan: {
        testCases: ['login success', 'login failure', 'logout'],
        mockDataSuggestions: ['mock user data', 'mock token'],
        boundaryConditions: ['empty password', 'invalid email format'],
      },
      integrationInstructions: [
        'Wrap app with AuthProvider',
        'Use useAuth hook for authentication state',
      ],
    };

    const prompt = buildCodeGenPrompt(spec);

    expect(prompt).toContain('Build a user authentication system');
    expect(prompt).toContain('AuthProvider');
    expect(prompt).toContain('src/components/AuthProvider.tsx');
    expect(prompt).toContain('User');
    expect(prompt).toContain('POST');
    expect(prompt).toContain('/api/auth/login');
    expect(prompt).toContain('files');
    expect(prompt).toContain('tests');
    expect(prompt).toContain('integrationNotes');
  });
});

describe('parseCodeGenResponse', () => {
  test('should parse valid JSON response', async () => {
    const { parseCodeGenResponse } = await import('../src/agents/generator/code-generator');

    const responseContent = JSON.stringify({
      files: {
        'src/components/Button.tsx': 'export const Button = () => {}',
        'src/utils/helpers.ts': 'export const helper = () => {}',
      },
      tests: {
        'src/components/Button.test.tsx': 'describe("Button", () => {});',
      },
      integrationNotes: 'Import Button from components',
    });

    const result = parseCodeGenResponse(responseContent);

    expect(result.files['src/components/Button.tsx']).toBe('export const Button = () => {}');
    expect(result.files['src/utils/helpers.ts']).toBe('export const helper = () => {}');
    expect(result.tests['src/components/Button.test.tsx']).toBe('describe("Button", () => {});');
    expect(result.integrationNotes).toBe('Import Button from components');
  });

  test('should handle invalid JSON gracefully', async () => {
    const { parseCodeGenResponse } = await import('../src/agents/generator/code-generator');

    const result = parseCodeGenResponse('not valid json at all');

    expect(result.files).toEqual({});
    expect(result.tests).toEqual({});
    expect(result.integrationNotes).toBe('');
  });
});

describe('generateVariationSeed', () => {
  test('should generate a unique seed string', async () => {
    const { generateVariationSeed } = await import('../src/agents/generator/code-generator');

    const components: ComponentSpec[] = [
      { name: 'Button', type: 'component', filePath: 'src/Button.tsx', description: 'A button' },
      { name: 'Input', type: 'component', filePath: 'src/Input.tsx', description: 'An input' },
    ];

    const seed = generateVariationSeed(components);

    expect(typeof seed).toBe('string');
    expect(seed).toContain('variation_');
    expect(seed.length).toBeGreaterThan(10);
  });

  test('should generate different seeds for different components', async () => {
    const { generateVariationSeed } = await import('../src/agents/generator/code-generator');

    const components1: ComponentSpec[] = [
      { name: 'Button', type: 'component', filePath: 'src/Button.tsx', description: 'A button' },
    ];

    const components2: ComponentSpec[] = [
      { name: 'Input', type: 'component', filePath: 'src/Input.tsx', description: 'An input' },
    ];

    const seed1 = generateVariationSeed(components1);
    const seed2 = generateVariationSeed(components2);

    expect(seed1).not.toBe(seed2);
  });
});

describe('GeneratedCode type', () => {
  test('GeneratedCode should have correct structure', () => {
    const generatedCode: GeneratedCode = {
      instanceId: 'gen_123',
      files: { 'src/App.tsx': 'content' },
      tests: { 'src/App.test.tsx': 'test content' },
      integrationNotes: 'Integration notes here',
    };

    expect(generatedCode.instanceId).toBe('gen_123');
    expect(generatedCode.files['src/App.tsx']).toBe('content');
    expect(generatedCode.tests['src/App.test.tsx']).toBe('test content');
    expect(typeof generatedCode.integrationNotes).toBe('string');
  });
});
