import Anthropic from "@anthropic-ai/sdk";

export async function POST(request) {
  const { image, mediaType, testType } = await request.json();
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const n = testType === "24-2" ? 52 : 68;
  const rowGuide = testType === "10-2"
    ? `The 10-2 Total Deviation grid has EXACTLY 68 points in 10 rows:
Row y=+9 (top): 2 values — x = -1, +1
Row y=+7: 6 values — x = -5,-3,-1,+1,+3,+5
Row y=+5: 8 values — x = -7,-5,-3,-1,+1,+3,+5,+7
Row y=+3: 8 values — x = -7,-5,-3,-1,+1,+3,+5,+7
Row y=+1: 10 values — x = -9,-7,-5,-3,-1,+1,+3,+5,+7,+9
Row y=-1: 10 values — x = -9,-7,-5,-3,-1,+1,+3,+5,+7,+9
Row y=-3: 8 values — x = -7,-5,-3,-1,+1,+3,+5,+7
Row y=-5: 8 values — x = -7,-5,-3,-1,+1,+3,+5,+7
Row y=-7: 6 values — x = -5,-3,-1,+1,+3,+5
Row y=-9 (bottom): 2 values — x = -1,+1
Total = 68. Read LEFT to RIGHT, TOP to BOTTOM.`
    : `The 24-2 Total Deviation grid has 52 points in 8 rows (top=superior).
Rows: 4,6,8,9,9,8,6,4 points. Read LEFT to RIGHT, TOP to BOTTOM.`;

  const prompt = `You are analyzing a Humphrey Visual Field ${testType} printout.
Extract ONLY the Total Deviation (TD) values — NOT Pattern Deviation, NOT sensitivity.
${rowGuide}
Return ONLY a JSON array of exactly ${n} numbers. Values are usually negative. No other text.`;

  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1000,
    messages: [{
      role: "user",
      content: [
        { type: mediaType === "application/pdf" ? "document" : "image",
          source: { type: "base64", media_type: mediaType, data: image } },
        { type: "text", text: prompt }
      ]
    }]
  });

  const raw = message.content.map(c => c.text || "").join("");
  const match = raw.match(/\[[\s\S]*?\]/);
  if (!match) throw new Error("Could not parse TD values");
  let parsed = JSON.parse(match[0]).map(Number);
  while (parsed.length < n) parsed.push(0);
  return Response.json({ values: parsed.slice(0, n) });
}