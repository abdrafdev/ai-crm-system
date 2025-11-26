import openai, { AI_CONFIG } from '../config/openai';
import { detectLanguage } from '../utils/languageDetector';
import logger from '../utils/logger';

export interface AIProcessResult {
  intent: 'sales' | 'support' | 'faq' | 'greeting' | 'escalate' | 'unknown';
  language: string;
  sentiment: 'positive' | 'neutral' | 'negative';
  confidence: number;
  extractedData?: any;
  suggestedResponse?: string;
  requiresHuman?: boolean;
}

class AIService {
  private systemPrompt = `You are an AI assistant for a CRM system. Your job is to:
1. Detect the user's intent (sales inquiry, support issue, FAQ, greeting, or escalation needed)
2. Extract relevant information (name, email, phone, budget, product interest, issue details)
3. Determine sentiment (positive, neutral, negative)
4. Suggest an appropriate response

Respond ONLY with valid JSON in this exact format:
{
  "intent": "sales|support|faq|greeting|escalate|unknown",
  "language": "en|ar|ur|fr|es",
  "sentiment": "positive|neutral|negative",
  "confidence": 0.0-1.0,
  "extractedData": {
    "name": "string or null",
    "email": "string or null",
    "phone": "string or null",
    "budget": number or null,
    "interest": "string or null",
    "urgency": "immediate|this_week|this_month|flexible or null",
    "issue": "string or null",
    "category": "string or null"
  },
  "requiresHuman": boolean,
  "reasoning": "brief explanation"
}`;

  async classifyIntent(message: string, context?: string[]): Promise<AIProcessResult> {
    try {
      // Detect language first
      const detectedLang = detectLanguage(message);

      // Build context from previous messages
      const contextString = context?.length
        ? `Previous messages:\n${context.join('\n')}\n\n`
        : '';

      const prompt = `${contextString}Current message: "${message}"

Analyze this message and respond with JSON.`;

      const completion = await openai.chat.completions.create({
        model: AI_CONFIG.model,
        messages: [
          { role: 'system', content: this.systemPrompt },
          { role: 'user', content: prompt },
        ],
        temperature: AI_CONFIG.temperature,
        max_tokens: AI_CONFIG.maxTokens,
        response_format: { type: 'json_object' },
      });

      const response = completion.choices[0].message.content;
      if (!response) {
        throw new Error('No response from AI');
      }

      const parsed = JSON.parse(response);

      logger.info(`AI Classification: ${parsed.intent} (confidence: ${parsed.confidence})`);

      return {
        intent: parsed.intent,
        language: detectedLang.code,
        sentiment: parsed.sentiment,
        confidence: parsed.confidence,
        extractedData: parsed.extractedData,
        requiresHuman: parsed.requiresHuman || false,
      };
    } catch (error: any) {
      logger.error('AI Classification Error:', error);
      return {
        intent: 'unknown',
        language: 'en',
        sentiment: 'neutral',
        confidence: 0,
        requiresHuman: true,
      };
    }
  }

  async generateResponse(
    intent: string,
    userMessage: string,
    language: string,
    extractedData?: any
  ): Promise<string> {
    try {
      const languageNames: { [key: string]: string } = {
        en: 'English',
        ar: 'Arabic',
        ur: 'Urdu',
        fr: 'French',
        es: 'Spanish',
      };

      const langName = languageNames[language] || 'English';

      const systemPrompt = `You are a helpful AI assistant for a CRM system.
Generate a professional, friendly response in ${langName}.
Keep responses concise (2-3 sentences max).
Be helpful and actionable.`;

      let userPrompt = '';

      switch (intent) {
        case 'sales':
          userPrompt = `The user is interested in our products/services: "${userMessage}"
${extractedData?.interest ? `Interest: ${extractedData.interest}` : ''}
${extractedData?.budget ? `Budget: $${extractedData.budget}` : ''}

Respond by:
1. Acknowledging their interest
2. Mentioning we'll connect them with a sales representative
3. Asking for any additional details if needed

Respond in ${langName}.`;
          break;

        case 'support':
          userPrompt = `The user has a support issue: "${userMessage}"
${extractedData?.issue ? `Issue: ${extractedData.issue}` : ''}

Respond by:
1. Acknowledging their issue
2. Assuring them we'll help
3. Creating a support ticket
4. Providing a ticket reference

Respond in ${langName}.`;
          break;

        case 'greeting':
          userPrompt = `The user said: "${userMessage}"

Respond with a warm greeting and ask how you can help today.
Respond in ${langName}.`;
          break;

        case 'faq':
          userPrompt = `The user asked: "${userMessage}"

This seems like a general question. Provide a helpful response and offer to connect them with a human if needed.
Respond in ${langName}.`;
          break;

        case 'escalate':
          userPrompt = `The user needs human assistance: "${userMessage}"

Politely let them know you're connecting them with a human agent who will assist shortly.
Respond in ${langName}.`;
          break;

        default:
          userPrompt = `The user said: "${userMessage}"

Respond politely and ask how you can assist them.
Respond in ${langName}.`;
      }

      const completion = await openai.chat.completions.create({
        model: AI_CONFIG.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.8,
        max_tokens: 300,
      });

      const response = completion.choices[0].message.content || 
        'Thank you for contacting us. How can I assist you today?';

      logger.info(`AI Response generated for intent: ${intent}`);

      return response;
    } catch (error: any) {
      logger.error('AI Response Generation Error:', error);
      return 'Thank you for contacting us. How can I assist you today?';
    }
  }

  async processMessage(
    message: string,
    phone: string,
    channel: string,
    previousMessages?: string[]
  ) {
    try {
      // Step 1: Classify intent
      const classification = await this.classifyIntent(message, previousMessages);

      // Step 2: Generate response
      const response = await this.generateResponse(
        classification.intent,
        message,
        classification.language,
        classification.extractedData
      );

      return {
        ...classification,
        suggestedResponse: response,
      };
    } catch (error: any) {
      logger.error('AI Process Message Error:', error);
      throw error;
    }
  }
}

export default new AIService();