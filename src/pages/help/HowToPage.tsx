// /app/help/:topicId - an old How To address. The 31 Oct hand-written How Tos were
// not the documentation Brandon approved (1 Nov 2026); Documentation is now one
// generated page per walkthrough section (pages/help/DocumentationPage.tsx). So an
// old address (a bookmark, an old chat's How To, a merged topic's id) opens the
// Documentation of the section that topic covers, or the Documentation list.
import { Navigate, useParams } from "react-router-dom";
import { useHelpTree } from "../../help/useHelpTree";
import { DOCS_ROUTE, docRouteForTopic } from "../../help/helpDocs";

export default function HowToPage() {
  const { topicId } = useParams();
  const tree = useHelpTree();
  const to = (topicId && docRouteForTopic(tree, topicId)) || DOCS_ROUTE;
  return <Navigate to={to} replace />;
}
