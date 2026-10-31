// reportAnswers.ts — what each report answers, in the owner's words, keyed by
// report id. Moved verbatim from the ARION, SPARK and OLIVER Reports pages
// (2026-08-14) when those pages became the Insights catalogue (IA Insights
// redesign, 23 Oct 2026): the catalogue shows each question under its report
// and searches them. A report with no entry still lists under its own name.
import { STELLA_ANSWERS } from "./stellaDashboards";
import type { InsightsProduct } from "./insightsNav";

export const ARION_ANSWERS: Record<string, string> = {
  component_upkeep: "Is anyone actually looking after this site?",
  content_library: "Page by page — what is thin, stale, or competing with itself?",
  page_reachability: "Which pages can nobody actually find?",
  search_by_country: "Where in the world am I being found?",
  page_query_pairs: "What is each page actually ranking for?",
  search_appearance: "Do I earn rich results, or plain blue links?",
  audience_by_country: "Are my visitors anywhere near my service area?",
  browser_experience: "Is my site broken in somebody's browser?",
  device_os_split: "Does my site behave on iOS and Android alike?",
  new_vs_returning: "New people, or the same faces?",
  traffic_by_hour: "When should someone be answering the phone?",
  traffic_by_medium: "Which way of reaching people actually works?",
  campaign_performance: "Did that campaign pay for itself?",
  page_titles_read: "Which pages get opened and abandoned?",
  gbp_visibility_split: "Search or Maps? Phone or desktop?",
  gbp_actions: "What do people do after they find me?",
  core_web_vitals: "Am I passing what Google measures?",
  pagespeed_scores: "What does Google actually score my site?",
  pagespeed_field_data: "What did real visitors experience?",
  pagespeed_performance_audits: "What exactly is slowing the site down?",
  pagespeed_accessibility_audits: "Who cannot use my site?",
  pagespeed_seo_audits: "What can Google not read?",
  pagespeed_best_practice_audits: "Is the site being maintained properly?",
  pagespeed_opportunities: "What exactly would make my site faster?",
  media_library: "What is my media library doing to my speed?",
  keyword_movement: "Which keywords moved, and which ones matter?",
  striking_distance: "What is one push from page one?",
  query_performance: "What are people searching to find me?",
  ctr_by_query: "Where am I being seen but not clicked?",
  ctr_opportunity: "Which titles are costing me clicks I already earned?",
  trend_breaks: "What changed, and when exactly?",
  engagement_by_page: "Which landing pages lose people on arrival?",
  page_search_performance: "Which pages earn my search traffic?",
  top_pages: "What content actually gets read?",
  channel_breakdown: "Where does my traffic come from?",
  geography: "Where are my visitors?",
  conversion_by_source: "Which channels turn into inquiries?",
  gbp_search_keywords: "What did people type to find my listing?",
  referring_domains: "Who links to me?",
  competitor_rankings: "How do I compare to who I lose work to?",
  backlink_quality: "Are my links actually worth anything?",
  anchor_text_profile: "What do other sites call me?",
};

export const SPARK_ANSWERS: Record<string, string> = {
  spark_list_health: "Who can I actually reach?",
  spark_contact_sources: "Where are my contacts coming from?",
  spark_lifecycle_stages: "Where is everyone in the journey?",
  spark_campaigns: "Which campaigns actually worked?",
  spark_send_times: "When should I send?",
  spark_bounce_domains: "Which inboxes are rejecting me?",
  spark_lead_sources: "Which sources produce real leads?",
  spark_stage_flow: "Where does the pipeline stall?",
  spark_automations: "Are my automations doing anything?",
  spark_engagement_cohorts: "Who still opens my email?",
  spark_conversion_by_source: "Which source turns into customers?",
  spark_sends_by_type: "What am I actually sending?",
};

export const OLIVER_ANSWERS: Record<string, string> = {
  oliver_overdue_invoices: "Who owes me money right now?",
  oliver_invoice_aging: "How old is the money I am owed?",
  oliver_invoice_size: "What is a typical invoice worth?",
  oliver_revenue_by_service: "Which services actually make money?",
  oliver_subscription_health: "What is my recurring revenue, and who is leaving?",
  oliver_recurring_contracts: "What work repeats?",
  oliver_job_status: "Where is the work sitting?",
  oliver_jobs_by_service: "What am I doing most of?",
  oliver_booked_ahead: "How full is the calendar?",
  oliver_backlog_age: "What has been waiting too long?",
  oliver_quotes_by_service: "What am I quoting for?",
  oliver_quote_size: "What is a typical quote worth?",
  oliver_win_drivers: "What makes a quote turn into work?",
  oliver_crew_performance: "How is the crew doing?",
  oliver_top_customers: "Who is worth keeping close?",
};

export const REPORT_ANSWERS: Readonly<Record<InsightsProduct, Record<string, string>>> = {
  arion: ARION_ANSWERS,
  spark: SPARK_ANSWERS,
  oliver: OLIVER_ANSWERS,
  stella: STELLA_ANSWERS,
  argus: {},
};
