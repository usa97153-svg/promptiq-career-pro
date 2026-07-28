import express from "express";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "5mb" }));

// Lazy initializer for Gemini client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is missing.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// API endpoint for AI Prompt Generator / Customizer
app.post("/api/generate-prompt", async (req, res) => {
  try {
    const { role, task, context, goal } = req.body;
    if (!task && !role) {
      return res.status(400).json({ error: "Пожалуйста, укажите роль или задачу." });
    }

    const ai = getGeminiClient();
    const promptText = `
Ты — профессиональный карьерный эксперт и специалист по составлению инженерных AI-промптов.
Создай идеальный, детальный промпт для карьеры и резюме на русском языке, используя СТРОГУЮ ФОРМУЛУ из 5 элементов:
1. Роль (Role)
2. Задача (Task)
3. Контекст (Context)
4. Формат (Format)
5. Ограничения (Constraints)

Исходные данные пользователя:
- Желаемая роль: ${role || "Карьерный консультант"}
- Задача: ${task || "Составить идеальное резюме"}
- Контекст: ${context || "Стандартный поиск работы"}
- Дополнительная цель: ${goal || "Повысить отклик от рекрутеров"}

Сгенерируй ответ в строгом JSON-формате без markdown разметки вокруг JSON, со следующей структурой:
{
  "title": "Название промпта из 3-5 слов",
  "targetAudience": "Для кого полезен данный промпт",
  "role": "Описание роли для ИИ",
  "task": "Четкая формулировка задачи",
  "context": "Детальный контекст с переменными в квадратных скобках, например [Мое резюме]",
  "format": "Требуемый формат ответа",
  "constraints": "Ограничения и правила выполнения",
  "fullPromptText": "Полный текст сгенерированного промпта с блоками Роль, Задача, Контекст, Формат, Ограничения"
}
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: promptText,
      config: {
        responseMimeType: "application/json",
      },
    });

    const jsonText = response.text || "{}";
    const parsed = JSON.parse(jsonText);
    res.json({ success: true, prompt: parsed });
  } catch (err: any) {
    console.error("Error generating prompt:", err);
    res.status(500).json({
      error: "Не удалось сгенерировать промпт. Убедитесь, что настроен ключ GEMINI_API_KEY.",
      details: err.message,
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
