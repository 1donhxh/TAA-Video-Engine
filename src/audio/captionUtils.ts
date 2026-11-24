
import type {
  CharacterAlignment,
  CaptionWord,
  CaptionGroup,
} from "../types/audio";

export const alignmentToWords = (
  alignment: CharacterAlignment
): CaptionWord[] => {
  const words: CaptionWord[] = [];

  let currentWord = "";
  let start = 0;
  let end = 0;

  const flush = () => {
    if (currentWord.trim()) {
      words.push({
        text: currentWord,
        start,
        end,
      });
    }

    currentWord = "";
  };

  alignment.characters.forEach((character, index) => {
    if (/\s/.test(character)) {
      flush();
      return;
    }

    if (!currentWord) {
      start =
        alignment.character_start_times_seconds[index];
    }

    currentWord += character;

    end =
      alignment.character_end_times_seconds[index];
  });

  flush();

  return words;
};

export const groupWords = (
  words: CaptionWord[],
  maxWords = 4
): CaptionGroup[] => {
  const groups: CaptionGroup[] = [];

  const size = Math.max(1, Math.floor(maxWords));

  for (let i = 0; i < words.length; i += size) {
    const chunk = words.slice(i, i + size);

    groups.push({
      words: chunk,
      start: chunk[0].start,
      end: chunk[chunk.length - 1].end,
    });
  }

  return groups;
};
