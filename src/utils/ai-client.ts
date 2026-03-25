import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';

export type AIProvider = 'anthropic' | 'openai';

export interface AIRequest {
  provider: AIProvider;
  model?: string;
  messages: Array<{ role: string; content: string }>;
  maxTokens?: number;
  temperature?: number;
}

export interface AIResponse {
  content: string;
  provider: AIProvider;
  model: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
  };
}

export class AIClient {
  private _anthropic: Anthropic | undefined;
  private _openai: OpenAI | undefined;

  private get anthropic(): Anthropic {
    if (!this._anthropic) {
      this._anthropic = new Anthropic();
    }
    return this._anthropic;
  }

  private get openai(): OpenAI {
    if (!this._openai) {
      this._openai = new OpenAI();
    }
    return this._openai;
  }

  async complete(request: AIRequest): Promise<AIResponse> {
    if (request.provider === 'anthropic') {
      return this.anthropicComplete(request);
    } else {
      return this.openaiComplete(request);
    }
  }

  private async anthropicComplete(request: AIRequest): Promise<AIResponse> {
    const model = request.model || 'claude-3-sonnet-20240229';
    const maxTokens = request.maxTokens || 4096;

    const response = await this.anthropic.messages.create({
      model,
      max_tokens: maxTokens,
      temperature: request.temperature ?? 0.7,
      messages: request.messages as Anthropic.MessageParam[],
    });

    const content = response.content[0];
    const text = content.type === 'text' ? content.text : '';

    return {
      content: text,
      provider: 'anthropic',
      model,
      usage: {
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
      },
    };
  }

  private async openaiComplete(request: AIRequest): Promise<AIResponse> {
    const model = request.model || 'gpt-4-turbo-preview';

    const response = await this.openai.chat.completions.create({
      model,
      temperature: request.temperature ?? 0.7,
      max_tokens: request.maxTokens || 4096,
      messages: request.messages,
    });

    const choice = response.choices[0];
    const content = choice.message.content || '';

    return {
      content,
      provider: 'openai',
      model,
      usage: {
        inputTokens: response.usage.prompt_tokens,
        outputTokens: response.usage.completion_tokens,
      },
    };
  }
}

export const aiClient = new AIClient();
