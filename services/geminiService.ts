
import { GoogleGenAI, Type } from "@google/genai";
import { QuizQuestion } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  // In a real app, you might want to handle this more gracefully,
  // but for this example, we'll throw an error if the key is missing.
  console.warn("API_KEY environment variable not set. AI features will be disabled.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY! });

export const getInvestmentInsight = async (promptText: string): Promise<string> => {
  if (!API_KEY) {
    return Promise.resolve("O recurso de IA está desativado. Configure a variável de ambiente API_KEY para habilitá-lo.");
  }
  try {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: promptText,
        config: {
            systemInstruction: "Você é um assistente financeiro amigável chamado 'Geni'. Sua especialidade é explicar conceitos de investimento para iniciantes no Brasil de forma simples, encorajadora e gamificada. Use uma linguagem positiva e evite jargões complexos. Formate valores monetários como R$ 1.234,56.",
            temperature: 0.7,
            topP: 1,
            topK: 32,
        },
    });

    return response.text;
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    return "Ops! Não consegui conectar com o assistente de IA. Tente novamente mais tarde.";
  }
};

export const generateQuizQuestion = async (levelTitle: string, previousQuestions: string[]): Promise<QuizQuestion> => {
  if (!API_KEY) {
    throw new Error("API key not configured.");
  }

  const difficultyInstruction = `O nível de habilidade do jogador é '${levelTitle}'. Adapte a complexidade da pergunta a este nível. Para 'Novato' ou 'Iniciante', foque em conceitos muito básicos. Para 'Aprendiz' ou 'Explorador', introduza termos como liquidez ou diversificação. Para 'Investidor' ou 'Estrategista', crie cenários simples envolvendo diferentes tipos de ativos ou riscos. Mantenha a pergunta sempre acessível para um iniciante, mas aumente gradualmente a profundidade.`;

  let prompt = `Gere uma pergunta de múltipla escolha para um iniciante em investimentos no Brasil. A pergunta pode ser conceitual ou um pequeno cenário. Crie 3 ou 4 opções de resposta, onde apenas uma é correta. Forneça uma breve explicação sobre a resposta correta.\n${difficultyInstruction}`;

  if (previousQuestions.length > 0) {
      prompt += `\n\nEVITE gerar perguntas sobre os seguintes tópicos que já foram abordados recentemente:\n- ${previousQuestions.join('\n- ')}`;
  }

  try {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            systemInstruction: "Você é um educador financeiro que cria perguntas de quiz para engajar e ensinar iniciantes. As perguntas devem ser claras, relevantes para o mercado brasileiro e as explicações devem ser simples e encorajadoras.",
            temperature: 0.9,
            topP: 1,
            topK: 40,
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    question: { type: Type.STRING },
                    options: { 
                        type: Type.ARRAY,
                        items: { type: Type.STRING }
                    },
                    correctAnswerIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING }
                },
                required: ["question", "options", "correctAnswerIndex", "explanation"]
            }
        },
    });

    const jsonText = response.text.trim();
    // A rare case where the API might wrap the JSON in markdown backticks
    const cleanedJson = jsonText.replace(/^```json\n?/, '').replace(/\n?```$/, '');
    return JSON.parse(cleanedJson) as QuizQuestion;

  } catch (error) {
    console.error("Error calling Gemini API for quiz question:", error);
    throw new Error("Não foi possível gerar a pergunta do quiz. Tente novamente.");
  }
};
