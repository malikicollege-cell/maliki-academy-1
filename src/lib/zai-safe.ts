// Safe wrapper for ZAI SDK — if the AI service is unavailable (e.g., on Railway
// without valid credentials), it throws a clear Arabic error instead of crashing.
import ZAI from "z-ai-web-dev-sdk";

export async function getZAI() {
  try {
    const zai = await ZAI.create();
    return zai;
  } catch (e: any) {
    throw new Error("خدمة الذكاء الاصطناعي غير متاحة حالياً. تأكد من وجود ملف .z-ai-config صالح. يمكنك إضافة الدروس والأسئلة يدوياً من تبويب «الأبواب والدروس» و«الأسئلة».");
  }
}
