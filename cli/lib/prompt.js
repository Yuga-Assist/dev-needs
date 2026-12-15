// Interactive checklist. enquirer rewrites the `choices` array it is given
// (strings become choice objects), so it always gets a fresh copy: passing a
// shared list such as EDITORS once turned every editor into [object Object].

import enquirer from 'enquirer';

export async function pickMany(message, choices, { Prompt = enquirer.MultiSelect } = {}) {
  const picked = await new Prompt({
    name: 'v',
    message: `${message} (space to select, enter to confirm)`,
    choices: choices.map((c) => String(c)),
  }).run();
  return (picked ?? []).map((p) => (p && typeof p === 'object' ? p.name : p));
}
