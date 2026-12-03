export const MAX_TITLE_LENGTH = 200;
export const MAX_DESCRIPTION_LENGTH = 1000;
export const MAX_OPTION_TEXT_LENGTH = 100;

const OPTIONS_ERROR = "A post needs exactly two options: one A and one B.";

export default function parseNewPost({ title, description, options }) {
  const cleanTitle = cleanText(title);
  if (!cleanTitle) return { error: "Title is required." };
  if (cleanTitle.length > MAX_TITLE_LENGTH) {
    return { error: `Title must be ${MAX_TITLE_LENGTH} characters or fewer.` };
  }

  const cleanDescription = cleanText(description);
  if (cleanDescription && cleanDescription.length > MAX_DESCRIPTION_LENGTH) {
    return { error: `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer.` };
  }

  if (!Array.isArray(options) || options.length !== 2) return { error: OPTIONS_ERROR };
  const labels = options.map((option) => option?.label).sort();
  if (labels[0] !== "A" || labels[1] !== "B") return { error: OPTIONS_ERROR };

  const cleanOptions = [];
  for (const option of options) {
    const imageUrl = cleanText(option.imageUrl);
    const text = cleanText(option.text);

    if (!imageUrl && !text) return { error: `Option ${option.label} needs an image or text.` };
    if (imageUrl && !isWebUrl(imageUrl)) {
      return { error: `Option ${option.label} has an invalid image URL.` };
    }
    if (text && text.length > MAX_OPTION_TEXT_LENGTH) {
      return {
        error: `Option ${option.label} text must be ${MAX_OPTION_TEXT_LENGTH} characters or fewer.`,
      };
    }

    cleanOptions.push({ label: option.label, imageUrl, text });
  }

  return {
    post: { title: cleanTitle, description: cleanDescription, options: cleanOptions },
  };
}

function cleanText(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

function isWebUrl(value) {
  try {
    const { protocol } = new URL(value);
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
}
