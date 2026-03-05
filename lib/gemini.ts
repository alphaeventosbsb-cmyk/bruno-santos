import { GoogleGenAI, Type } from "@google/genai";

const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;

export async function analyzeQuestion(question: string) {
  if (!apiKey) {
    console.error("Gemini API key is missing");
    return null;
  }

  const ai = new GoogleGenAI({ apiKey });
  
  const faqData = `
    FAQ do Servidor:
    1. Como entro no servidor? - Use o IP: play.meuservidor.com na versão 1.20.1.
    2. Como compro VIP? - Acesse nossa loja em loja.meuservidor.com.
    3. Onde vejo as regras? - Estão no canal #regras do Discord.
    4. Como reporto um bug? - Abra um ticket na categoria 'Suporte In-game'.
    5. Esqueci minha senha - Use o comando /recuperar no lobby do servidor.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `
        Você é um assistente de suporte de um servidor de Minecraft.
        Analise a pergunta do usuário e verifique se ela pode ser respondida com a FAQ abaixo.
        
        ${faqData}
        
        Pergunta do usuário: "${question}"
        
        Responda em formato JSON com os seguintes campos:
        - isCommon: boolean (true se a pergunta estiver na FAQ)
        - answer: string (a resposta da FAQ se isCommon for true, ou uma mensagem educada dizendo que não encontrou se for false)
        - confidence: number (0 a 1)
      `,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isCommon: { type: Type.BOOLEAN },
            answer: { type: Type.STRING },
            confidence: { type: Type.NUMBER }
          },
          required: ["isCommon", "answer", "confidence"]
        }
      }
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Error analyzing question with Gemini:", error);
    return null;
  }
}
