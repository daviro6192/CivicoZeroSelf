import type { ChatMessage } from './openrouter.client';

interface PromptConfig {
  systemPrompt: string;
  userPromptInstruction: string;
}

function extractImages(payload: Record<string, unknown>): string[] {
  if (!Array.isArray(payload.images)) {
    return [];
  }
  return (payload.images as unknown[]).filter((s): s is string => typeof s === 'string');
}

function buildVisionUserText(content: string, instruction: string): string {
  const intro =
    content.trim().length > 0
      ? `Analizza il documento (testo parziale: ${content}) e le immagini delle pagine.`
      : 'Analizza le immagini delle pagine del documento.';
  return `${intro}\n\n${instruction}`;
}

function buildTextUserText(content: string, instruction: string): string {
  return `${instruction}\n\nDocumento:\n${content}`;
}

export function buildDocumentAnalysisMessages(
  content: string,
  payload: Record<string, unknown>,
  cfg: PromptConfig,
): ChatMessage[] {
  const images = extractImages(payload);
  if (images.length > 0) {
    return [
      { role: 'system', content: cfg.systemPrompt },
      {
        role: 'user',
        content: [
          { type: 'text', text: buildVisionUserText(content, cfg.userPromptInstruction) },
          ...images.map((url) => ({ type: 'image_url' as const, image_url: { url } })),
        ],
      },
    ];
  }
  return [
    { role: 'system', content: cfg.systemPrompt },
    { role: 'user', content: buildTextUserText(content, cfg.userPromptInstruction) },
  ];
}
