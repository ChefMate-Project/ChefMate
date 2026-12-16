import { GoogleGenAI } from '@google/genai';
import { getAIConfig } from '../../lib/ai-config';
import { lazyOpenAI } from '../../lib/openai-client';
import { NextResponse } from 'next/server';
import fs from 'fs';
import os from 'os';
import path from 'path';

const openai = lazyOpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: 'No audio file provided' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (process.env.OPENAI_API_KEY) {
      const tempDir = os.tmpdir();
      const tempFilePath = path.join(tempDir, `audio-${Date.now()}.webm`);
      try {
        fs.writeFileSync(tempFilePath, buffer);
        const transcription = await openai.audio.transcriptions.create({
          file: fs.createReadStream(tempFilePath),
          model: 'whisper-1',
          language: 'en',
          response_format: 'json',
        });
        fs.unlinkSync(tempFilePath);
        if (!transcription.text) {
          throw new Error('No transcription text received');
        }
        return NextResponse.json({ text: transcription.text });
      } catch (error) {
        if (fs.existsSync(tempFilePath)) {
          fs.unlinkSync(tempFilePath);
        }
        throw error;
      }
    }

    const config = getAIConfig();
    if (config.provider === 'google' && config.apiKey) {
      const genai = new GoogleGenAI({ apiKey: config.apiKey });
      const result = await genai.models.generateContent({
        model: config.models.chat || 'gemini-2.5-flash',
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType: file.type || 'audio/webm',
                  data: buffer.toString('base64'),
                },
              },
              {
                text: 'Transcribe the spoken audio accurately in plain text without adding extra commentary.',
              },
            ],
          },
        ],
      });
      const text = (result.text || '').trim();
      if (!text) {
        throw new Error('No transcription text received');
      }
      return NextResponse.json({ text });
    }

    throw new Error('Speech transcription requires an OpenAI or Google Gemini API key.');
  } catch (error: any) {
    console.error('Error in transcribe API:', error);
    return NextResponse.json(
      {
        error: 'Failed to transcribe audio',
        details: error.message || 'Unknown error'
      },
      { status: 500 }
    );
  }
}