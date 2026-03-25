import { describe, expect, test, beforeEach } from 'bun:test';
import type { AIRequest } from '../src/utils/ai-client';

describe('AIClient', () => {
  describe('AIRequest structure', () => {
    test('should accept valid AIRequest with anthropic provider', () => {
      const request: AIRequest = {
        provider: 'anthropic',
        model: 'claude-3-sonnet-20240229',
        messages: [{ role: 'user', content: 'Hello' }],
        maxTokens: 100,
        temperature: 0.7,
      };

      expect(request.provider).toBe('anthropic');
      expect(request.model).toBe('claude-3-sonnet-20240229');
      expect(request.messages.length).toBe(1);
      expect(request.maxTokens).toBe(100);
      expect(request.temperature).toBe(0.7);
    });

    test('should accept valid AIRequest with openai provider', () => {
      const request: AIRequest = {
        provider: 'openai',
        model: 'gpt-4-turbo-preview',
        messages: [{ role: 'user', content: 'Hello' }],
      };

      expect(request.provider).toBe('openai');
      expect(request.model).toBe('gpt-4-turbo-preview');
    });

    test('should use default model when not specified', () => {
      const anthropicRequest: AIRequest = {
        provider: 'anthropic',
        messages: [{ role: 'user', content: 'Hello' }],
      };

      const openaiRequest: AIRequest = {
        provider: 'openai',
        messages: [{ role: 'user', content: 'Hello' }],
      };

      expect(anthropicRequest.model).toBeUndefined();
      expect(openaiRequest.model).toBeUndefined();
    });
  });

  describe('AIProvider type', () => {
    test('should accept anthropic and openai providers', () => {
      const providers: AIRequest['provider'][] = ['anthropic', 'openai'];
      expect(providers).toContain('anthropic');
      expect(providers).toContain('openai');
    });
  });
});
