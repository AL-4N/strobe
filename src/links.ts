/**
 * Challenge links carry one number in the address and nothing else: no names, no
 * accounts, nothing about who sent it. Whatever arrives is treated as a number or ignored.
 */
export interface Challenge {
  /** Which one-shot question to ask, so two people get the same numbers. */
  numbers?: number;
  /** A setting to match or beat. */
  beat?: number;
}

export function readChallenge(search: string): Challenge {
  const query = new URLSearchParams(search);
  const number = (key: string) => {
    const text = query.get(key);
    return text && /^\d{1,6}(\.\d{1,4})?$/.test(text) ? Number(text) : undefined;
  };
  const numbers = number('numbers');
  return { numbers: numbers && Number.isInteger(numbers) ? numbers : undefined, beat: number('beat') };
}

export function challengeLink(page: { origin: string; pathname: string }, { numbers, beat }: Challenge) {
  return `${page.origin}${page.pathname}?${numbers === undefined ? `beat=${Number(beat!.toFixed(4))}` : `numbers=${numbers}`}`;
}

/** Opens the share sheet on phones and copies the link everywhere else. */
export async function send(url: string, text: string): Promise<'shared' | 'copied' | 'failed'> {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ title: 'Strobe', text, url });
      return 'shared';
    } catch (error) {
      if ((error as Error).name === 'AbortError') return 'shared'; // They changed their mind.
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch {
    return 'failed';
  }
}
