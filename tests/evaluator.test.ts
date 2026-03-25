import { describe, expect, test } from 'bun:test';
import { evaluateCode, rankResults } from '../src/agents/evaluator/index.js';
import type { GeneratedCode } from '../src/interfaces/types.js';

describe('evaluator', () => {
  describe('evaluateCode', () => {
    test('should return correct evaluation result structure', async () => {
      const code: GeneratedCode = {
        instanceId: 'test-gen-1',
        files: {
          'User.ts': `
            /**
             * User interface representing a user in the system
             */
            export interface User {
              id: string;
              name: string;
              email: string;
              createdAt: Date;
            }

            /**
             * Validates user data before processing
             */
            export function validateUser(user: User): boolean {
              if (!user.id || !user.email) {
                return false;
              }
              return true;
            }
          `,
        },
        tests: {
          'User.test.ts': `
            import { describe, expect, test } from 'bun:test';
            import { validateUser } from './User';

            describe('User', () => {
              test('validateUser should return true for valid user', () => {
                const user = { id: '1', name: 'Test', email: 'test@example.com', createdAt: new Date() };
                expect(validateUser(user)).toBe(true);
              });
            });
          `,
        },
        integrationNotes: 'Integrate User module with authentication system',
      };

      const result = await evaluateCode(code);

      expect(result.instanceId).toBe('test-gen-1');
      expect(result.scores).toBeDefined();
      expect(typeof result.scores.functionality).toBe('number');
      expect(typeof result.scores.userExperience).toBe('number');
      expect(typeof result.scores.codeQuality).toBe('number');
      expect(typeof result.scores.performance).toBe('number');
      expect(typeof result.scores.security).toBe('number');
      expect(result.overall).toBeGreaterThanOrEqual(0);
      expect(result.overall).toBeLessThanOrEqual(100);
      expect(result.details).toBeDefined();
      expect(Array.isArray(result.details.strengths)).toBe(true);
      expect(Array.isArray(result.details.weaknesses)).toBe(true);
      expect(Array.isArray(result.details.recommendations)).toBe(true);
    });

    test('should score higher for code with types and error handling', async () => {
      const goodCode: GeneratedCode = {
        instanceId: 'good-code',
        files: {
          'GoodComponent.tsx': `
            import React from 'react';

            interface Props {
              name: string;
              onClick: () => void;
            }

            /**
             * A well-documented component
             */
            export const GoodComponent: React.FC<Props> = ({ name, onClick }) => {
              try {
                return (
                  <button onClick={onClick}>
                    {name}
                  </button>
                );
              } catch (error) {
                console.error('Error rendering component:', error);
                return null;
              }
            };

            export default GoodComponent;
          `,
        },
        tests: {
          'GoodComponent.test.tsx': `
            import { describe, expect, test } from 'bun:test';
            import { render } from '@testing-library/react';
            import { GoodComponent } from './GoodComponent';

            describe('GoodComponent', () => {
              test('renders correctly', () => {
                // test implementation
              });
            });
          `,
        },
        integrationNotes: 'Use GoodComponent in App.tsx',
      };

      const badCode: GeneratedCode = {
        instanceId: 'bad-code',
        files: {
          'BadComponent.tsx': `
            var React = require('react');

            export default function(props) {
              return React.createElement('button', { onClick: props.onClick }, props.name);
            }
          `,
        },
        tests: {},
        integrationNotes: 'Use BadComponent in App.tsx',
      };

      const goodResult = await evaluateCode(goodCode);
      const badResult = await evaluateCode(badCode);

      // Good code should score higher overall
      expect(goodResult.overall).toBeGreaterThan(badResult.overall);
    });

    test('should detect security issues', async () => {
      const codeWithPassword: GeneratedCode = {
        instanceId: 'secure-code',
        files: {
          'api.ts': `
            const apiKey = 'hardcoded-api-key-12345';
            const password = 'user-password';

            export function getData() {
              return { apiKey, password };
            }
          `,
        },
        tests: {},
        integrationNotes: '',
      };

      const result = await evaluateCode(codeWithPassword);

      // Should have detected security weakness
      expect(result.scores.security).toBeLessThan(100);
      expect(result.details.weaknesses.some(w => w.toLowerCase().includes('password') || w.toLowerCase().includes('api'))).toBe(true);
    });

    test('should detect missing type safety (any keyword)', async () => {
      const codeWithAny: GeneratedCode = {
        instanceId: 'any-code',
        files: {
          'data.ts': `
            export function processData(data: any): any {
              return data.map((item: any) => item.value);
            }
          `,
        },
        tests: {},
        integrationNotes: '',
      };

      const result = await evaluateCode(codeWithAny);

      expect(result.scores.codeQuality).toBeLessThan(100);
      expect(result.details.weaknesses.some(w => w.includes('any'))).toBe(true);
    });

    test('should score XSS vulnerability with innerHTML', async () => {
      const codeWithXSS: GeneratedCode = {
        instanceId: 'xss-code',
        files: {
          'dangerous.ts': `
            export function renderContent(html: string) {
              document.getElementById('content')!.innerHTML = html;
            }
          `,
        },
        tests: {},
        integrationNotes: '',
      };

      const result = await evaluateCode(codeWithXSS);

      expect(result.scores.security).toBeLessThan(100);
      expect(result.details.weaknesses.some(w => w.toLowerCase().includes('xss'))).toBe(true);
    });
  });

  describe('rankResults', () => {
    test('should return results sorted by overall score descending', async () => {
      const codes: GeneratedCode[] = [
        {
          instanceId: 'low-score',
          files: { 'bad.ts': 'var x = 1;' },
          tests: {},
          integrationNotes: '',
        },
        {
          instanceId: 'high-score',
          files: {
            'good.ts': `
              interface Data {
                id: string;
                value: number;
              }

              export function process(data: Data): Data {
                try {
                  return { ...data, value: data.value * 2 };
                } catch (error) {
                  console.error(error);
                  return data;
                }
              }
            `,
          },
          tests: { 'good.test.ts': 'describe("test", () => {});' },
          integrationNotes: '',
        },
        {
          instanceId: 'medium-score',
          files: {
            'medium.ts': `
              interface User {
                name: string;
              }

              export function greet(user: User): string {
                return 'Hello, ' + user.name;
              }
            `,
          },
          tests: {},
          integrationNotes: '',
        },
      ];

      const ranked = await rankResults(codes);

      expect(ranked).toHaveLength(3);
      expect(ranked[0].overall).toBeGreaterThanOrEqual(ranked[1].overall);
      expect(ranked[1].overall).toBeGreaterThanOrEqual(ranked[2].overall);
      // Verify sorted order
      for (let i = 1; i < ranked.length; i++) {
        expect(ranked[i - 1].overall).toBeGreaterThanOrEqual(ranked[i].overall);
      }
    });

    test('should handle empty array', async () => {
      const ranked = await rankResults([]);
      expect(ranked).toHaveLength(0);
    });

    test('should handle single result', async () => {
      const codes: GeneratedCode[] = [
        {
          instanceId: 'single',
          files: { 'single.ts': 'export const x = 1;' },
          tests: {},
          integrationNotes: '',
        },
      ];

      const ranked = await rankResults(codes);
      expect(ranked).toHaveLength(1);
      expect(ranked[0].instanceId).toBe('single');
    });

    test('should evaluate all results even with duplicates', async () => {
      const codes: GeneratedCode[] = [
        {
          instanceId: 'code-1',
          files: { 'a.ts': 'export const a = 1;' },
          tests: {},
          integrationNotes: '',
        },
        {
          instanceId: 'code-2',
          files: { 'a.ts': 'export const a = 2;' },
          tests: {},
          integrationNotes: '',
        },
        {
          instanceId: 'code-3',
          files: { 'a.ts': 'export const a = 3;' },
          tests: {},
          integrationNotes: '',
        },
      ];

      const ranked = await rankResults(codes);

      expect(ranked).toHaveLength(3);
      // All instance IDs should be present
      const instanceIds = ranked.map(r => r.instanceId);
      expect(instanceIds).toContain('code-1');
      expect(instanceIds).toContain('code-2');
      expect(instanceIds).toContain('code-3');
    });
  });

  describe('parallel generation diversity', () => {
    test('should handle results with different characteristics', async () => {
      const diverseCodes: GeneratedCode[] = [
        {
          instanceId: 'typescript-rich',
          files: {
            'typed.ts': `
              interface Config {
                endpoint: string;
                timeout: number;
              }

              export function init(config: Config): void {
                console.log(config.endpoint);
              }
            `,
          },
          tests: {},
          integrationNotes: '',
        },
        {
          instanceId: 'javascript-basic',
          files: {
            'basic.js': `
              function init(endpoint, timeout) {
                console.log(endpoint);
              }
              module.exports = { init };
            `,
          },
          tests: {},
          integrationNotes: '',
        },
      ];

      const results = await Promise.all(diverseCodes.map(c => evaluateCode(c)));

      // TypeScript version should score higher in code quality
      const tsResult = results.find(r => r.instanceId === 'typescript-rich');
      const jsResult = results.find(r => r.instanceId === 'javascript-basic');

      if (tsResult && jsResult) {
        expect(tsResult.scores.codeQuality).toBeGreaterThan(jsResult.scores.codeQuality);
      }
    });
  });
});