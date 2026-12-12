import { faker } from "@faker-js/faker";
import db from "#db/client";
import { createOption } from "#db/queries/options";
import { createPost } from "#db/queries/posts";
import { saveUsername } from "#db/queries/users";
import { saveVote } from "#db/queries/votes";

const USER_COUNT = 4;
const POST_COUNT = 12;
const MAX_VOTES_PER_OPTION = 25;

faker.seed(2026);

await seed();
await db.end();
console.log("🌱 Database seeded.");

async function seed() {
  const users = [];
  for (let i = 0; i < USER_COUNT; i++) {
    const username = faker.internet.username();
    users.push(await saveUsername({ id: faker.string.uuid(), username }));
  }

  for (let i = 0; i < POST_COUNT; i++) {
    const createOptions = faker.helpers.arrayElement([
      createImageOptions,
      createTextOptions,
      createMixedOptions,
    ]);
    const content = createOptions();

    const post = await createPost({
      userId: faker.helpers.arrayElement(users).id,
      title: content.title,
      description: faker.helpers.maybe(() => faker.commerce.productDescription()) ?? null,
      createdAt: faker.date.recent({ days: 14 }),
    });

    for (const label of ["A", "B"]) {
      const option = await createOption({ postId: post.id, label, ...content[label] });
      const voteCount = faker.number.int({ min: 0, max: MAX_VOTES_PER_OPTION });
      for (let j = 0; j < voteCount; j++) {
        await saveVote({ postId: post.id, optionId: option.id, voterId: `browser-${faker.string.uuid()}` });
      }
    }
  }
}

function createTextOptions() {
  const dishA = faker.food.dish();
  const dishB = faker.food.dish();
  return {
    title: `${dishA} or ${dishB}?`,
    A: { imageUrl: null, text: dishA, caption: maybeCaption() },
    B: { imageUrl: null, text: dishB, caption: maybeCaption() },
  };
}

function createImageOptions() {
  const product = faker.commerce.product();
  const adjectiveA = faker.commerce.productAdjective();
  const adjectiveB = faker.commerce.productAdjective();
  return {
    title: `${adjectiveA} or ${adjectiveB} ${product.toLowerCase()}?`,
    A: { imageUrl: createImageUrl(), text: null, caption: `${adjectiveA} ${product}` },
    B: { imageUrl: createImageUrl(), text: null, caption: maybeCaption() ?? `${adjectiveB} ${product}` },
  };
}

function createMixedOptions() {
  const product = faker.commerce.product().toLowerCase();
  const imageOption = { imageUrl: createImageUrl(), text: null, caption: `New ${product}` };
  const textOption = { imageUrl: null, text: `Keep my current ${product}`, caption: null };
  const imageIsA = faker.datatype.boolean();
  return {
    title: `Buy this ${product} or keep the one I have?`,
    A: imageIsA ? imageOption : textOption,
    B: imageIsA ? textOption : imageOption,
  };
}

function maybeCaption() {
  return faker.helpers.maybe(() => `$${faker.commerce.price({ min: 5, max: 200, dec: 0 })}`) ?? null;
}

function createImageUrl() {
  return `https://picsum.photos/seed/${faker.string.alphanumeric(8)}/600/600`;
}
