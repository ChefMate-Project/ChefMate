import { GoogleGenAI } from '@google/genai';
import { getAIConfig } from '../../lib/ai-config';
import { saveFile, localFileUrl } from '../../lib/backend/files-server';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        const { prompt, recipeId } = await req.json();

        if (!prompt || !recipeId) {
            return NextResponse.json({ error: "Missing prompt or recipeId" }, { status: 400 });
        }

        let imageBuffer: Buffer | null = null;
        const apiKey = process.env.OPENAI_API_KEY;

        if (apiKey) {
            const res = await fetch('https://api.openai.com/v1/images/generations', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    model: 'gpt-image-1',
                    prompt,
                    n: 1,
                    size: '1536x1024',
                    quality: 'low',
                    output_format: 'png',
                }),
            });

            if (!res.ok) {
                const err = await res.text();
                throw new Error(err || `API error ${res.status}`);
            }

            const data = await res.json();
            const b64 = data?.data?.[0]?.b64_json;
            if (!b64) throw new Error("No image in response");
            imageBuffer = Buffer.from(b64, 'base64');
        } else {
            const config = getAIConfig();
            if (config.provider === 'google' && config.apiKey) {
                const genai = new GoogleGenAI({ apiKey: config.apiKey });
                const imgRes = await genai.models.generateImages({
                    model: 'imagen-3.0-generate-002',
                    prompt,
                    config: { numberOfImages: 1, outputMimeType: 'image/png' },
                });
                const b64 = imgRes?.generatedImages?.[0]?.image?.imageBytes;
                if (b64) {
                    imageBuffer = Buffer.from(b64, 'base64');
                }
            }
        }

        if (!imageBuffer) {
            return NextResponse.json(
                { error: "Image generation requires an OpenAI API key or an Imagen-enabled Google API key." },
                { status: 400 }
            );
        }

        if (process.env.VERCEL) {
            return NextResponse.json({ imageUrl: `data:image/png;base64,${imageBuffer.toString('base64')}` });
        }

        const key = `recipe-images/${recipeId}.png`;
        await saveFile(key, imageBuffer, 'image/png');
        const url = localFileUrl(key);
        return NextResponse.json({ imageUrl: url });
    } catch (error) {
        console.error('Error generating image:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : "Failed to generate image" },
            { status: 500 }
        );
    }
}