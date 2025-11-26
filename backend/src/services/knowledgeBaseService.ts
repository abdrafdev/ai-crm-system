import prisma from '../config/database';
import openai from '../config/openai';
import logger from '../utils/logger';

export interface CreateKnowledgeData {
  question: string;
  answer: string;
  category?: string;
  language?: string;
}

class KnowledgeBaseService {
  async createKnowledge(data: CreateKnowledgeData) {
    const knowledge = await prisma.knowledgeBase.create({
      data: {
        ...data,
        language: data.language || 'en',
      },
    });

    logger.info(`Knowledge base entry created: ${knowledge.id}`);

    return knowledge;
  }

  async getAllKnowledge(filters?: { category?: string; language?: string }) {
    const knowledge = await prisma.knowledgeBase.findMany({
      where: {
        ...(filters?.category && { category: filters.category }),
        ...(filters?.language && { language: filters.language }),
      },
      orderBy: {
        views: 'desc',
      },
    });

    return knowledge;
  }

  async searchKnowledge(query: string, language: string = 'en') {
    try {
      // Simple keyword search for now
      const results = await prisma.knowledgeBase.findMany({
        where: {
          OR: [
            { question: { contains: query, mode: 'insensitive' } },
            { answer: { contains: query, mode: 'insensitive' } },
          ],
          language,
        },
        take: 5,
      });

      return results;
    } catch (error: any) {
      logger.error('Knowledge search error:', error);
      return [];
    }
  }

  async semanticSearch(query: string, language: string = 'en'): Promise<string | null> {
    try {
      // Get all knowledge base entries
      const allKnowledge = await prisma.knowledgeBase.findMany({
        where: { language },
      });

      if (allKnowledge.length === 0) {
        return null;
      }

      // Use OpenAI to find the best match
      const knowledgeContext = allKnowledge
        .map((k, i) => `${i + 1}. Q: ${k.question}\nA: ${k.answer}`)
        .join('\n\n');

      const completion = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: `You are a helpful assistant. Use the following knowledge base to answer the user's question. If you can't find a relevant answer, respond with "NO_ANSWER_FOUND".

Knowledge Base:
${knowledgeContext}`,
          },
          {
            role: 'user',
            content: query,
          },
        ],
        temperature: 0.3,
        max_tokens: 500,
      });

      const answer = completion.choices[0].message.content;

      if (answer && !answer.includes('NO_ANSWER_FOUND')) {
        return answer;
      }

      return null;
    } catch (error: any) {
      logger.error('Semantic search error:', error);
      return null;
    }
  }

  async updateKnowledge(id: string, data: Partial<CreateKnowledgeData>) {
    const knowledge = await prisma.knowledgeBase.update({
      where: { id },
      data: {
        ...data,
        lastUpdated: new Date(),
      },
    });

    return knowledge;
  }

  async deleteKnowledge(id: string) {
    await prisma.knowledgeBase.delete({
      where: { id },
    });

    return { message: 'Knowledge deleted successfully' };
  }

  async incrementViews(id: string) {
    await prisma.knowledgeBase.update({
      where: { id },
      data: {
        views: {
          increment: 1,
        },
      },
    });
  }
}

export default new KnowledgeBaseService();