// ============================================
// FILE: app/api/extract-td/route.js
// ============================================
// Create this file at: app/api/extract-td/route.js
// (You may need to create the 'api' and 'extract-td' folders)

import Anthropic from "@anthropic-ai/sdk";

export async function POST(request) {
  try {
    const { image, mediaType } = await request.json();

    const client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });

    const message = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 2000,
      messages: [
        {
          role: "user",
          content: [
            {
              type: mediaType === "application/pdf" ? "document" : "image",
              source: {
                type: "base64",
                media_type: mediaType,
                data: image,
              },
            },
            {
              type: "text",
              text: `Extract TOTAL DEVIATION values from this Humphrey 24-2 visual field.

CRITICAL INSTRUCTIONS:
1. Find the grid labeled "Total Deviation" (usually lower-left area of the printout)
2. This grid shows SMALL INTEGERS (typically +5 to -35 dB)
3. Do NOT read: sensitivity values (larger numbers like 25-35), Pattern Deviation, or probability symbols

THE 24-2 GRID HAS 52 POINTS:
- Row 1 (BOTTOM of printed grid): 4 points
- Row 2: 6 points
- Row 3: 8 points
- Row 4: 8 points
- Row 5: 8 points
- Row 6: 8 points
- Row 7: 6 points
- Row 8 (TOP of printed grid): 4 points

READING ORDER: Start at Row 1 (bottom), read left-to-right, then move up to Row 2, etc.

Return ONLY a JSON array of exactly 52 integers.
Example: [-2, -7, -7, 4, -4, -4, -5, -6, -4, -6, -2, -7, -9, -7, ...]

No markdown formatting. No explanation. Just the array.`,
            },
          ],
        },
      ],
    });

    const text = message.content[0]?.text || "";

    // Parse the TD values from response
    let tdValues = null;
    try {
      const cleaned = text
        .replace(/```json\s*/gi, "")
        .replace(/```/g, "")
        .trim();
      const jsonMatch = cleaned.match(/\[[\d\s,.\-\+]+\]/);
      if (jsonMatch) {
        tdValues = JSON.parse(jsonMatch[0]).map((v) => Math.round(Number(v)));
      }
    } catch (e) {
      console.error("Parse error:", e);
    }

    return Response.json({ tdValues, rawResponse: text });
  } catch (error) {
    console.error("API Error:", error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
