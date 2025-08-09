// WARNING: Hardcoding API keys in client-side code is insecure and for demo purposes only.
// In production, proxy requests through your server and keep secrets there.
const GEMINI_API_KEY = "AIzaSyCnq1ZRfPsOgfHiTBOvYBQ_2F62SbKutHo"; // provided key
const API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";

const rawInput = document.getElementById("rawInput");
const refineBtn = document.getElementById("refineBtn");
const refineSpin = document.getElementById("refineSpin");
const statusEl = document.getElementById("status");

const pills = document.querySelectorAll(".pill");
const blocks = {
  refined: document.getElementById("refinedBlock"),
  code: document.getElementById("codeBlock"),
  video: document.getElementById("videoBlock"),
  json: document.getElementById("jsonBlock"),
};
const outputs = {
  refined: document.getElementById("refinedOut"),
  code: document.getElementById("codeOut"),
  video: document.getElementById("videoOut"),
  json: document.getElementById("jsonOut"),
};

const generationTimes = {
  refined: [],
  code: [],
  video: [],
  json: [],
};

// Enhanced system instructions per output type with more detailed guidance
const SYSTEM_TEXT = {
  refined: `You are a prompt engineer. Rewrite the user's raw idea as a polished, concise natural-language prompt for a general chatbot.
- Keep 1-3 short paragraphs.
- Clarify goals, constraints, audience, and success criteria.
- Avoid code. Use clear, direct language.
- Ensure the prompt is optimized for clarity, specificity, and effectiveness in eliciting high-quality responses.
- Include examples if relevant to illustrate expected outputs.
- Structure the prompt to guide the AI step-by-step for better results.
- Focus on user intent, refining ambiguous parts into precise instructions.`,
  code: `You are a senior software engineer. Convert the user's raw idea into a code-generation prompt that maximizes useful output from an AI coding assistant.
- Include: stack/language, data inputs/outputs, error/edge cases, tests acceptance criteria.
- Provide a short step-by-step task list and explicit file structure hints.
- Avoid writing the code, only craft the prompt.
- Specify best practices, performance considerations, and security measures.
- Detail modular design, reusability, and scalability.
- Include instructions for documentation and comments in the generated code.
- Ensure the prompt encourages clean, readable, and maintainable code.
- Avoid writing the code, only craft the prompt.
- Specify best practices, performance considerations, and security measures.
- Detail modular design, reusability, and scalability.
- Ensure the prompt encourages clean, readable, and maintainable code.`,
  video: `You are a video prompting expert for RunwayML/Sora/Pika. Turn the user's idea into a detailed video prompt.
- Include subject, setting, time of day, mood, style references, camera framing and motion, lighting, color palette, lens/focal cues, pacing, and progression over time.
- Use positive phrasing and direct descriptions (no "do not").
- Output a single coherent prompt, not a conversation.
- Enhance with sensory details like sound cues or atmospheric elements.
- Specify duration, transitions, and key frames for dynamic storytelling.
- Reference artistic styles or real-world inspirations for visual fidelity.
- Optimize for realism, creativity, and narrative flow.`,
  json: `You are an API designer. Transform the user's idea into strict JSON suitable for API input.
- Provide fields: "objective", "constraints", "inputs", "outputs", "steps", "quality_checks".
- Do not include comments or trailing commas.
- Return ONLY valid minified JSON.
- Ensure all fields are populated with relevant, detailed information derived from the user's idea.
- Use arrays for steps and quality_checks to list multiple items.
- Make the JSON compact yet comprehensive, avoiding redundancy.
- Validate that the structure supports easy parsing and execution in an API context.`,
};

async function callGemini(systemText, userText) {
  // Build request per Gemini generateContent: system_instruction + contents
  const body = {
    system_instruction: { parts: [{ text: systemText }] },
    contents: [
      {
        role: "user",
        parts: [{ text: userText }]
      }
    ]
  };

  const res = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-goog-api-key": GEMINI_API_KEY
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "Unknown error");
    throw new Error(`API ${res.status}: ${errText}`);
  }

  const data = await res.json();
  // Gemini REST returns candidates[].content.parts[].text
  const text =
    data?.candidates?.[0]?.content?.parts?.map(p => p.text).join("") ?? "";
  return (text || "").trim();
}

function showBlock(type){
  Object.keys(blocks).forEach(k=>{
    blocks[k].classList.toggle("visible", k === type);
  });
  pills.forEach(p=>{
    p.classList.toggle("active", p.dataset.type === type);
  });
}

async function generateFor(type){
  const userText = rawInput.value.trim();
  if (!userText) {
    statusEl.textContent = "Enter a raw prompt first.";
    return;
  }
  showBlock(type);
  outputs[type].value = "Generating...";
  statusEl.textContent = `Generating ${type}...`;

  try {
    const result = await callGemini(SYSTEM_TEXT[type], userText);
    outputs[type].value = result;
    statusEl.textContent = "Done.";
  } catch (e) {
    outputs[type].value = `Error: ${e.message}`;
    statusEl.textContent = "Error.";
  }
}

function getAverage(times) {
  if (times.length === 0) return 5000;
  const sum = times.reduce((a, b) => a + b, 0);
  return sum / times.length;
}

refineBtn.addEventListener("click", async ()=>{
  refineSpin.classList.add("on");
  await generateFor("refined");
  refineSpin.classList.remove("on");
});

pills.forEach(p => {
  p.addEventListener("click", async () => {
    const type = p.dataset.type;
    const swipe = document.createElement('div');
    swipe.classList.add('swipe');
    p.appendChild(swipe);

    const estimated = getAverage(generationTimes[type]);
    swipe.style.animation = `fake-progress ${estimated / 1000}s ease-in-out forwards`;

    const start = Date.now();
    await generateFor(type);
    const elapsed = Date.now() - start;
    generationTimes[type].push(elapsed);

    // Complete and vanish swipe
    swipe.style.animation = 'none';
    swipe.style.transition = 'width 0.3s ease';
    swipe.style.width = '100%';
    setTimeout(() => {
      swipe.style.transition = 'opacity 0.3s ease';
      swipe.style.opacity = '0';
      setTimeout(() => swipe.remove(), 300);
    }, 300);
  });
});

rawInput.addEventListener("keydown", (e)=>{
  if (e.key === "Enter") {
    if (!e.shiftKey) {
      e.preventDefault();
      refineBtn.click();
    }
  }
});

// Copy functionality
document.querySelectorAll('.copy-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const targetId = btn.dataset.target;
    const textarea = document.getElementById(targetId);
    navigator.clipboard.writeText(textarea.value).then(() => {
      statusEl.textContent = 'Copied!';
      setTimeout(() => { statusEl.textContent = ''; }, 2000);
    }).catch(err => {
      statusEl.textContent = 'Copy failed.';
      console.error('Failed to copy: ', err);
    });
  });
});