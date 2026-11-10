// scripts/howto-video/export-tour.mjs - prints Help topics' Tours as JSON (HH4).
// The Tour is the journeys' own steps (journeys/helpTopics.ts topicTour): there is no
// second copy of any tour, so the video always says what the Tour says.
//   node --import ./scripts/test-ts-loader.mjs scripts/howto-video/export-tour.mjs <topicId>
//   ... export-tour.mjs --all     every topic that has a Tour: [{ topicId, title, steps }]
//   ... export-tour.mjs           the topic ids
import { HELP_TOPICS, topicById } from "../../src/help/topics.ts";
import { topicTour } from "../../src/journeys/helpTopics.ts";

const id = process.argv[2];
if (!id) {
  console.log(JSON.stringify(HELP_TOPICS.map((t) => t.id)));
} else if (id === "--all") {
  const out = [];
  for (const topic of HELP_TOPICS) {
    const tour = topicTour(topic);
    if (tour) out.push({ topicId: topic.id, title: topic.short, steps: tour.steps });
  }
  console.log(JSON.stringify(out));
} else {
  const topic = topicById(id);
  if (!topic) { console.error(`No Help topic "${id}".`); process.exit(2); }
  const tour = topicTour(topic);
  if (!tour) { console.error(`Help topic "${id}" has no Tour.`); process.exit(3); }
  console.log(JSON.stringify({ topicId: topic.id, title: topic.short, steps: tour.steps }));
}
