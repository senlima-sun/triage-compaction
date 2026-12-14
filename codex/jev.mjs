export async function selectResults(archive, apiKey, request = fetch) {
  if (!apiKey) return [];
  const tools = archive.messages.filter((m) => m.role === 'tool').slice(-20);
  if (!tools.length) return [];
  const questions = {};
  const calls = tools.map(({ name, input, text, number }) => {
    const id = 't' + number;
    questions[id] = {
      type: 'noul',
      instructions:
        'The output of ' +
        id +
        ' is still needed for the current focus and should be restored after compaction.',
    };
    return { id, name, input: input.slice(0, 400), resultChars: text.length };
  });
  const state = { goal: archive.goal, focus: archive.focus, calls };
  const response = await request('https://api.typesafe.ai/v1/systemone', {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(4000),
    headers: { authorization: 'Bearer ' + apiKey, 'content-type': 'application/json' },
    body: JSON.stringify({ model: 'jev-latest', state, questions }),
  });
  if (!response.ok) throw new Error('Jev request failed');
  const { answers } = await response.json();
  return tools
    .filter(({ number }) => {
      const score = answers?.['t' + number]?.noul;
      return Number.isFinite(score) && score >= 0.5 && score <= 1;
    })
    .slice(-3)
    .map((m) => m.number);
}
