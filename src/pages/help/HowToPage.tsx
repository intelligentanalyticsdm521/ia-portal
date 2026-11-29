// /app/help/:topicId - a Help topic's own How To (D-HOWTO-TOPIC-SECTIONS-NOT-SHOWN, 17 Nov 2026).
//
// Read it on a topic (Ask IDA's answer, the Help page's list, a section's guide) comes here and reads the
// topic's own How To (help/howto/<id>.ts `sections`, drawn by TopicHowTo.tsx). Until 17 Nov this address
// only redirected to the generated guide of the section the topic sits in, so the hand-written How Tos
// (plan limits, add-ons, the managers) were shown nowhere. A folded old id (MERGED_TOPICS: cold-email-setup,
// lead-journey, call-list, ...) still opens its own section's guide, the way it did; an id that is no
// topic opens Help, the list of every How To.
import { Navigate, useParams } from "react-router-dom";
import { useHelpTree } from "../../help/useHelpTree";
import { useHelpIsOpen } from "../../help/useHelpBusiness";
import { DOCS_ROUTE, docRouteForTopic, topicWalk } from "../../help/helpDocs";
import { HELP_TOPICS, MERGED_TOPICS } from "../../help/topics";
import { launchHelpTopic } from "../../components/walkthroughs/walkthroughLaunchBus";
import { TopicHowTo } from "./TopicHowTo";

export default function HowToPage() {
  const { topicId } = useParams();
  const tree = useHelpTree();
  useHelpIsOpen();
  if (topicId && MERGED_TOPICS[topicId]) return <Navigate to={docRouteForTopic(tree, topicId) || DOCS_ROUTE} replace />;
  const topic = topicId ? HELP_TOPICS.find((t) => t.id === topicId) : undefined;
  if (!topic) return <Navigate to={DOCS_ROUTE} replace />;
  const w = topicWalk(tree, topic.id);
  return <TopicHowTo topic={topic} walk={w ? { groupLabel: w.group.label, sectionLabel: w.section.label, route: w.route } : null} onTopic={launchHelpTopic} />;
}
