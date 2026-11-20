// metricGuide.ts — the plain-language guide behind every number on the
// Insights BI pages (Insights BI v2, approved by Brandon 11 Nov 2026 with
// changes; his words in MASTER_TRACKER: "they can click into the part where it
// tells them what it actually is that we're saying doing well, even if it's
// just a pop up that says vitals is passing up 4.3 points, no one knows what
// that is ... and then for focus items, the try a small change or revisit your
// strategy with the actual like what do I do about this").
//
// One entry per data-point key (the keys the scored dashboards carry: ARION,
// SPARK and OLIVER, Trends and the Intelligence mirror, which reuses them):
//
//   why       what the number is and why it matters, for an owner who has
//             never heard the term (the engine's own one-line `what` comes first
//             on screen; this is the paragraph after it)
//   small     "Try a small change": one thing to do this week
//   strategy  "Revisit your strategy": the bigger rethink if the small change
//             is not enough
//
// insightGen.RECS reads `small`, so a Focus item's recommendation and its
// "Try a small change" are the same words. test/insights-bi.test.mjs checks
// that every key the three products score has an entry, and that the words
// carry no em dash, no "tenant" and no "credits".
//
// Also here: what each kind of chart on the pages shows ("What is this?"), and
// the one-line product note that says whether a number is doing well or badly.

import type { ValueFormat } from "./scoring";

export interface MetricGuide {
  why: string;
  small: string;
  strategy: string;
}

const G = (why: string, small: string, strategy: string): MetricGuide => ({ why, small, strategy });

export const METRIC_GUIDE: Readonly<Record<string, MetricGuide>> = Object.freeze({
  // ══ ARION: Search Visibility ══
  kw_top10: G(
    "Page one of Google is the top 10 results, and almost nobody clicks past it. This counts how many of the searches you track show your site on page one, so each one is a search where customers can actually find you.",
    "Pick the tracked keyword sitting at position 11 to 15 with the most searches, and add a short section to its page that answers that search directly, with the keyword in a heading.",
    "If keywords keep slipping off page one, check whether you are tracking the searches your customers really use, and plan one new or refreshed page a month around the ones that bring buyers.",
  ),
  kw_top3: G(
    "The top three results get most of the clicks on any search. This counts the searches where you are in that top three, which is where rankings turn into steady visits.",
    "Open the page ranking 4th or 5th for your most valuable search and rewrite its title so it says exactly what the searcher wants, plus your town.",
    "Top three spots are usually won by the most useful page with the most trust. Decide which three searches matter most to revenue and make those pages the best answer in your area, with photos, prices and reviews.",
  ),
  kw_visibility: G(
    "One number for how visible you are across every search you track. Each search counts by how many clicks its position usually earns, so moving from 8th to 2nd counts far more than moving from 48th to 42nd.",
    "Find the one keyword that dropped the most this month in Keyword rankings and update its page: refresh the date, add a paragraph, and link to it from your home page.",
    "If visibility keeps sliding, look at which competitors moved up and what their pages have that yours do not, then plan content that beats them rather than matching them.",
  ),
  kw_top30: G(
    "Searches where you show up in the first three pages. These are not bringing many clicks yet, but each one is a foothold: Google already thinks your site is relevant.",
    "Pick two searches in positions 21 to 30 and link to their pages from a page that already ranks well.",
    "A shrinking foothold usually means the site is not adding new content. Plan a steady rhythm of new pages around the services you most want to sell.",
  ),
  gsc_clicks: G(
    "Each click is a person who searched on Google, saw your site and chose to visit it. It is the most direct measure of whether search is bringing you customers.",
    "Open Query performance, find the search with the most impressions and the fewest clicks, and rewrite that page's title and description so it promises what the searcher wants.",
    "If clicks keep falling, decide which searches are worth winning, and review whether your pages still answer them better than the competition does.",
  ),
  gsc_impressions: G(
    "How many times your site appeared in Google results, whether or not anyone clicked. More impressions means Google shows you for more searches.",
    "Publish or refresh one page around a topic you are slipping on to rebuild impressions.",
    "Falling impressions usually mean Google ranks you for fewer searches. Review which services and towns your pages cover, and fill the gaps with pages customers would search for.",
  ),
  bing_clicks: G(
    "Visits from Bing, which also powers searches in Microsoft Edge, Windows and several AI assistants. Smaller than Google, but often older, higher-spending customers.",
    "Make sure your business is claimed in Bing Places with the same name, address and phone as Google.",
    "If Bing matters to your customers, keep your Bing Places listing as complete as your Google one, and check that your site is submitted in Bing Webmaster Tools.",
  ),
  bing_impressions: G(
    "How often your site appeared in Bing results. It moves with how well Bing understands your pages.",
    "Check that your sitemap is submitted in Bing Webmaster Tools so Bing sees every page.",
    "Treat Bing as a second channel: the same clear pages that win on Google win here, and the business listing needs the same care.",
  ),
  gsc_ctr: G(
    "Of the people who saw your site in Google, the share who clicked. A low click-through rate means people see you and choose someone else, usually because of the title and description they read.",
    "Rewrite the title and description of your highest-impression page so it names the service, the town and one reason to choose you.",
    "If people keep scrolling past you, look at what the top results promise (prices, reviews, speed) and make sure your listing promises something better and true.",
  ),
  gsc_avg_position: G(
    "Where your site typically sits in Google results, across every search it appears for. Lower is better: 1 is the top result, 11 is page two.",
    "Strengthen the pages behind your falling keywords with internal links and updated content.",
    "If your average position keeps drifting down, it often means competitors are publishing more and better pages. Decide which services you want to own and invest in those pages first.",
  ),
  comp_share_top10: G(
    "Of all the page-one spots across the searches you track, the share that belongs to you instead of a competitor. It shows who is winning your market on Google.",
    "Pick the one search where a competitor beats you by the most and compare their page with yours side by side.",
    "If competitors keep taking page-one spots, decide where you can realistically win (a town, a service, a niche) and focus your content there instead of everywhere at once.",
  ),
  comp_avg_gap: G(
    "On average, how many positions behind (or ahead of) your closest competitor you sit. A shrinking gap means you are catching up.",
    "Find the search with the largest gap and add the one thing the competitor's page has that yours lacks, such as a price range, photos or an FAQ.",
    "A widening gap means the competitor is investing more. Decide whether to compete head to head or to win a related search they ignore.",
  ),
  referring_domains: G(
    "How many different websites link to yours. Google treats each one like a vote of trust, which makes links one of the strongest reasons a site ranks.",
    "Ask one partner, supplier or local association you already work with to link to your site.",
    "If links are stalling, plan a steady way to earn them: local sponsorships, guest articles, directory listings and case studies other sites want to share.",
  ),
  backlinks: G(
    "The total number of links pointing at your site, counting several from the same website. Quality matters more than the count.",
    "Look in Backlink quality for any spammy-looking site linking to you, and note it so it can be disavowed if needed.",
    "Chase links from real, relevant local sites rather than volume. One link from a respected local site beats dozens from directories nobody reads.",
  ),
  // ══ ARION: Local Presence ══
  gbp_impressions: G(
    "How many times your Google Business Profile (the box with your map pin, hours and reviews) was shown in Search and Maps. For a local business it is often seen more than the website.",
    "Add five new photos to your Google Business Profile this week: your team, your work and your storefront.",
    "If fewer people see your listing, review its categories and services so Google knows every search you should appear for, and keep posting and collecting reviews every month.",
  ),
  gbp_impr_maps: G(
    "Views of your listing that came from Google Maps. People searching Maps usually want to visit or call soon, so these are high-intent views.",
    "Check that your pin, address and service area on Google are exactly right, and add your opening hours for holidays.",
    "If Maps views lag, make sure your primary category is the one customers search for, and ask happy customers to mention your service and town in reviews.",
  ),
  gbp_impr_search: G(
    "Views of your listing that came from Google Search, the panel that appears beside or above the results.",
    "Add the services you offer to the Services section of your profile, with a sentence for each.",
    "Search views follow how well Google matches your listing to searches. Keep the profile complete and active so it keeps qualifying.",
  ),
  gbp_action_rate: G(
    "Of everyone who saw your listing, the share who called, asked for directions or clicked to your website. It shows whether the listing convinces people, not only whether it is seen.",
    "Add photos, hours and a compelling description to your Google profile so viewers act.",
    "If people look and do not act, compare your listing with the top competitor's: rating, number of reviews, photos and how fast they answer. Fix the biggest difference first.",
  ),
  gbp_calls: G(
    "Calls placed by tapping the call button on your Google listing. For many local businesses this is the most valuable action of all.",
    "Make sure your phone number is prominent on the profile and site, and answer during business hours.",
    "If calls drop while views hold, check your hours, rating and recent reviews. If calls go unanswered, plan who picks up and how missed calls get a call back the same day.",
  ),
  gbp_directions: G(
    "People asking Google for directions to you. It usually means a visit is coming.",
    "Check that your address and pin are right on Google Maps and that the entrance is described in your profile.",
    "If direction requests fall, look at whether your hours, photos and reviews still make people want to come in, and post a reason to visit (an offer or a new service).",
  ),
  gbp_website_clicks: G(
    "Clicks from your Google listing through to your website. These visitors already know who you are and want more detail.",
    "Make sure the website link on your profile goes to the most useful page (often your services or booking page), not only the home page.",
    "If website clicks fall, the listing may answer everything on its own, which can be fine. Check that calls and directions are holding before changing anything.",
  ),
  gbp_rating: G(
    "Your average star rating on Google. It is the first thing a local customer compares, and listings under 4 stars lose a lot of calls.",
    "Ask recent happy customers for a review. Steady positive reviews lift the average.",
    "If the rating slips, read the last five lower reviews for a common thread (wait times, price, communication) and fix that in the business, then reply to each review saying what changed.",
  ),
  gbp_review_velocity: G(
    "How many new reviews you get each month. A steady flow tells customers and Google that the business is active today, not only in the past.",
    "Re-launch your review request after each job. Text requests get far more replies than email.",
    "If reviews dry up, make asking part of how every job ends: one person owns it, the request goes out the same day, and the link goes straight to the review box.",
  ),
  gbp_response_rate: G(
    "The share of your Google reviews you have replied to. Replies show customers you care, and Google uses them as a quality signal.",
    "Reply to every unanswered review this week. Response rate is a published ranking signal.",
    "Make replying a weekly routine with one owner. A short, personal thank you is enough for good reviews, and a calm offer to fix it is right for bad ones.",
  ),
  gbp_posts: G(
    "Posts you published on your Google Business Profile. Posts fade after about a week, so a steady rhythm keeps the listing looking active.",
    "Publish one Google post a week: a service highlight, a photo of recent work or a seasonal offer.",
    "If posting keeps slipping, plan a month of posts at once in Social Hub and schedule them, so it does not depend on remembering.",
  ),
  // ══ ARION: Audience & Conversion ══
  ga_sessions: G(
    "The number of visits to your website where the person stayed or clicked (GA4 engaged sessions). Bot and drive-by visits aren't counted. One person can make several visits. It is the top of your website funnel: more of the right visits gives more chances for an inquiry.",
    "Share one useful page from your site in your next newsletter or social post to bring people back.",
    "If visits keep falling, check which channel dropped in Traffic by channel and decide whether to win it back (search, listings, email) or invest in a channel that is growing.",
  ),
  ga_users: G(
    "The number of different people who visited your site. It shows how many people your website reaches, separate from how often they come back.",
    "Add a link to your website in your email signature and your Google listing if it is missing.",
    "If reach is shrinking, review where new people come from (search, ads, referrals) and strengthen the one that brings the best customers.",
  ),
  ga_new_users: G(
    "First-time visitors to your site. It measures new demand: people who did not know you before.",
    "Publish one helpful page or post that answers a question new customers ask before they buy.",
    "If new visitors fall, your marketing may be reaching the same people over and over. Look for one new audience or town to reach next.",
  ),
  ga_engagement_rate: G(
    "The share of visits where the person actually did something: stayed a while, viewed another page or took an action. Low engagement means people arrive and leave.",
    "Check whether a recent change slowed the page or buried the content people came for.",
    "If engagement keeps dropping, look at which landing pages lose people (Engagement by landing page) and make the top of each page answer the visitor's question straight away.",
  ),
  ga_bounce_rate: G(
    "The share of visits that left without engaging. It is the opposite of the engagement rate, so lower is better.",
    "Match your page content to the search intent that brings people there.",
    "If bounce rate climbs, check page speed on phones and whether the ads or searches sending visitors promise something the page does not deliver.",
  ),
  ga_avg_duration: G(
    "How long a visit lasts on average, in seconds. Longer visits usually mean people are reading and considering you.",
    "Add a short, clear next step (call, book, get a quote) near the top of your most visited page.",
    "If visits get shorter, review whether your pages still answer the questions customers have, and whether they load fast on a phone.",
  ),
  ga_pages_per_session: G(
    "How many pages a visitor views on average. More pages usually means people are exploring your services.",
    "Add links between related services at the bottom of each service page.",
    "If people stop exploring, review your menu and page links so the next useful page is always one obvious click away.",
  ),
  ga_mobile_share: G(
    "The share of visits made on a phone. It does not mean good or bad on its own; it tells you which screen to design for first.",
    "Open your site on your own phone and tap through to a booking or contact form, noting anything awkward.",
    "If most visitors are on phones, make every important page work perfectly on a phone first: big buttons, short forms, fast loading.",
  ),
  ga_returning_share: G(
    "The share of visits from people who came before. Returning visitors are often customers comparing options or coming back to buy.",
    "Invite past visitors back with a useful email or post that links to a page on your site.",
    "If few people return, give them a reason to: helpful articles, seasonal reminders or a newsletter worth reading.",
  ),
  ga_conversion_rate: G(
    "The share of visits that became an inquiry, booking or other goal. It is the website number that turns most directly into revenue.",
    "Review the top landing pages for a clear call to action and a short, easy form.",
    "If conversion keeps falling, look at the whole path: is the right audience arriving, is the offer clear, and is getting in touch quick on a phone? Fix the weakest step.",
  ),
  form_submissions: G(
    "Inquiries sent through the forms on your website. Each one is a real person asking to talk to you.",
    "Shorten your forms and make the submit button obvious on mobile.",
    "If form inquiries fall, check that forms still arrive (send a test), then review whether the pages with forms still bring the right visitors.",
  ),
  ga_conversions: G(
    "Every goal tracked on your website: forms, calls from the site, bookings and other actions you chose to count.",
    "Send yourself a test inquiry through each form to confirm every conversion is still being counted.",
    "If conversions slide, compare which sources still convert in Conversions by source and put more effort into the ones that do.",
  ),
  // ══ ARION: Content ══
  content_pageviews: G(
    "How many times the pages on your site were viewed. It shows whether your content as a whole is earning attention.",
    "Update your most viewed page with something new: a recent photo, a new FAQ or this year's prices.",
    "If page views fall, find which pages lost the most in Top pages and decide whether to refresh them or write new pages for what customers ask now.",
  ),
  content_engaged_pages: G(
    "How many of your pages actually get engaged visits. A site where only a few pages work is fragile.",
    "Link from your busiest page to one useful page that gets few visits.",
    "If fewer pages earn engagement, review which pages to improve, merge or retire, so every page does a job.",
  ),
  content_top_page_share: G(
    "The share of all traffic that lands on your single busiest page. If one page carries everything, a ranking drop on it hurts the whole site. Lower is safer.",
    "Add a clear link from your top page to two other service pages.",
    "If one page dominates, spread the load: build out the services and towns you sell so more pages can rank on their own.",
  ),
  content_fresh_ratio: G(
    "The share of your pages updated in the last 90 days. Google and customers both trust pages that look current.",
    "Refresh your oldest high-traffic pages. Decayed content loses rankings.",
    "If content keeps going stale, set a simple rotation: review a few pages each month so every important page is refreshed at least twice a year.",
  ),
  content_avg_age_days: G(
    "The average number of days since your pages were last updated. Lower is better: newer content tends to rank and convert better.",
    "Pick the three oldest pages that still get visits and update one paragraph and the date on each.",
    "If the average age keeps rising, plan updates as a regular task, not a one-time project.",
  ),
  media_alt_coverage: G(
    "The share of images on your site with alt text: a short description that screen readers announce and Google reads to understand the picture.",
    "Add alt text to the images on your home page and top service page, describing what each photo shows.",
    "If coverage is low, make alt text part of how every new image is added, so it never falls behind again.",
  ),
  content_rankmath_avg: G(
    "The average on-page SEO score of your pages, from the Rank Math plugin. It checks things like titles, headings and keyword use on each page.",
    "Open the page with the lowest SEO score and fix the first two suggestions Rank Math lists.",
    "If scores stay low, agree a short checklist for every new page (title, description, headings, links) so pages are built right the first time.",
  ),
  content_avg_words: G(
    "The average number of words on a page. Very short pages rarely rank or convince; the right length is whatever fully answers the visitor.",
    "Add a short FAQ to one service page, answering three questions customers ask on the phone.",
    "If pages stay thin, plan each important page around the questions customers ask, so length follows usefulness.",
  ),
  content_thin_ratio: G(
    "The share of pages too short to rank or to convince anyone. Lower is better.",
    "Expand one thin page that matters (a service or town page) with real detail, photos and a clear next step.",
    "If many pages are thin, decide which to expand, which to merge and which to remove, rather than keeping pages that do no work.",
  ),
  content_gap_count: G(
    "Searches where Google already shows you but no page on your site really answers the question. Each gap is an easy page to write. Lower is better.",
    "Create pages for the searches you get impressions for but do not yet answer.",
    "If gaps keep growing, make the gap list your content plan: write the pages for the gaps with the most searches first.",
  ),
  // ══ ARION: Technical & Site Health ══
  psi_mobile_perf: G(
    "Google's PageSpeed score for your site on a phone, out of 100. Slow phone pages lose visitors before they see anything and rank lower.",
    "Compress the hero image and defer non-critical scripts to lift mobile speed.",
    "If mobile speed stays low, review what the site loads (plugins, sliders, fonts, chat widgets) and remove what does not earn its weight.",
  ),
  cwv_pass: G(
    "Core Web Vitals are Google's three checks on real visitors' experience: how fast the main content appears, how quickly the page responds to a tap, and how much it jumps around while loading. Passing them is a direct ranking factor.",
    "Fix the failing Core Web Vital (usually Largest Contentful Paint). It is a direct ranking factor.",
    "If vitals keep failing, treat speed as part of the site itself: lighter images, fewer plugins and good hosting, checked after every change.",
  ),
  lcp_ms: G(
    "Largest Contentful Paint: how long it takes for the biggest thing on the page (usually the main image or heading) to appear. Under 2.5 seconds is good. Lower is better.",
    "Your largest element is loading slowly. Optimize the hero image or the web font it waits on.",
    "If load times stay slow, review hosting, caching and the size of the top section of your pages together, since they add up.",
  ),
  psi_desktop_perf: G(
    "Google's PageSpeed score for your site on a computer, out of 100. Usually higher than mobile, so a drop here is a clear warning sign.",
    "Check whether a new plugin, video or tracking script was added recently, and remove it if it is not needed.",
    "If desktop speed falls, review the site's plugins and scripts and keep only what earns its place.",
  ),
  cls: G(
    "Layout shift: how much the page jumps around while it loads, which makes people tap the wrong thing. Lower is better.",
    "Set fixed sizes for images and ads near the top of the page so nothing pushes the content down.",
    "If pages keep jumping, review banners, pop-ups and late-loading fonts across the site, since they are the usual cause.",
  ),
  psi_accessibility: G(
    "Google's accessibility score, out of 100: whether people using screen readers, larger text or keyboards can use your site. It also helps everyone else.",
    "Fix the first item in the Accessibility checks report, often color contrast or missing button names.",
    "If the score stays low, make accessibility part of design choices (contrast, labels, alt text), not a one-time fix.",
  ),
  psi_seo: G(
    "Google's technical SEO score, out of 100: basic checks that let Google read your pages, such as titles, descriptions and crawlable links.",
    "Fix the first failing check in Technical SEO checks.",
    "If technical SEO keeps slipping, check it after every site change, since themes and plugins often undo these settings.",
  ),
  audit_errors: G(
    "Critical problems found by the site audit, such as broken pages or missing titles. Each one can stop a page from ranking or working. Lower is better.",
    "Open Audit issues and fix the error that affects the most pages first.",
    "If errors keep coming back, find the cause (a theme, a plugin, how pages are created) rather than fixing them one by one.",
  ),
  audit_warnings: G(
    "Less urgent problems found by the site audit, worth cleaning up. Lower is better.",
    "Clear the warnings on your five most visited pages first.",
    "If warnings pile up, schedule a monthly clean-up so they never become errors.",
  ),
  security_vulns: G(
    "Known security holes in the software your site runs, such as outdated plugins. Each one is a way in for attackers. Lower is better, and zero is the goal.",
    "Update the flagged plugins straight away. Out-of-date plugins are the most common way sites get broken into.",
    "If vulnerabilities keep appearing, switch on automatic updates for trusted plugins and remove the ones nobody uses.",
  ),
  security_blocked: G(
    "Attacks and suspicious requests your firewall stopped. A higher number is not bad news: it means the protection is working.",
    "Nothing urgent. Check that the firewall is still on and up to date.",
    "If blocked attacks jump sharply, review logins (strong passwords, two-step sign in) and make sure backups are current.",
  ),
  ssl_valid: G(
    "Whether your site's security certificate is valid. Without it, browsers warn visitors that the site is not secure.",
    "Open your site and check the padlock in the address bar.",
    "Make sure the certificate renews automatically and that someone is alerted if renewal fails.",
  ),
  upkeep_updates_pending: G(
    "Plugins and themes running behind their latest release. Each pending update is a published fix you have not taken yet. Lower is better.",
    "Apply the pending updates on a quiet day, after a backup.",
    "If updates pile up, agree a regular update day, or switch on automatic updates for trusted plugins.",
  ),
  upkeep_health_critical: G(
    "Critical items from WordPress's own Site Health check, such as an outdated PHP version or failing background tasks. Lower is better.",
    "Open Site Health in WordPress and fix the first critical item, or ask your host to.",
    "If critical items return, review your hosting plan and setup with your host.",
  ),
  upkeep_core_behind: G(
    "Whether WordPress itself has an update waiting. Running an old version misses security fixes. Lower is better.",
    "Take a backup and update WordPress.",
    "Plan core updates as routine maintenance so the site never falls far behind.",
  ),
  upkeep_health_recommended: G(
    "Site Health items that are worth fixing but not urgent. Lower is better.",
    "Clear one recommended item each week.",
    "If recommended fixes keep growing, include them in a monthly maintenance check.",
  ),
  indexable_pages: G(
    "Pages Google is allowed to include in its results. If an important page is not indexable, it cannot rank at all.",
    "Check that your main service pages are not set to no-index in your SEO plugin.",
    "If the number drops unexpectedly, review recent site changes, redirects and robots settings with whoever manages the site.",
  ),
  content_broken_links: G(
    "Links on your own pages that point to pages that no longer exist. Each one wastes a visitor's click and a little of Google's trust. Lower is better.",
    "Fix or redirect the dead links. They waste crawl budget and frustrate visitors.",
    "If links keep breaking, set up redirects whenever a page is renamed or removed, as part of the change itself.",
  ),
  content_orphan_ratio: G(
    "The share of pages that nothing on your site links to and no menu points at. A page nobody can reach is a page nobody finds. Lower is better.",
    "Link to one orphan page from a related service page.",
    "If orphan pages are common, review your menu and page structure so every page has a home.",
  ),
  hosting_ssl_days: G(
    "Days until your security certificate expires. When it lapses, browsers block the site with a warning.",
    "Check that automatic renewal is switched on with your host.",
    "Make sure someone is alerted well before expiry, in case automatic renewal fails.",
  ),
  hosting_domain_days: G(
    "Days until your web address registration expires. If it lapses, the website and email stop working, and someone else can buy it.",
    "Switch on auto-renew for the domain and check the card on file.",
    "Renew important domains for several years at a time, and keep the registrar login somewhere safe.",
  ),
  hosting_email_records: G(
    "Whether the three email records (SPF, DKIM and DMARC) are set on your domain. Missing records are the usual reason business email lands in spam.",
    "Open Hosting, domain and email records and add the missing record, or ask your host to.",
    "Keep these records in place whenever you change email or marketing tools, since each new tool needs to be listed.",
  ),
  // ══ ARION: Social Presence ══
  social_reach: G(
    "The number of different people who saw your social posts. It shows how far your message travels.",
    "Post one photo of real work this week and tag the location.",
    "If reach shrinks, look at which post types reached the most people and plan more of them.",
  ),
  social_impressions: G(
    "How many times your posts were shown, counting repeat views by the same person.",
    "Post at the time your audience is most active, usually early evening.",
    "If impressions fall, post more consistently. Platforms show active pages more often.",
  ),
  social_engagement_rate: G(
    "Of the people who saw your posts, the share who liked, commented or shared. It shows whether the content connects.",
    "Ask a simple question in your next post and reply to every comment.",
    "If engagement stays low, post more about people (customers, team, before and after) and less about offers.",
  ),
  social_engagements: G(
    "Likes, comments and shares on your posts.",
    "Reply to every comment within a day.",
    "If engagement falls, review which posts got the most response and build the plan around those.",
  ),
  social_followers: G(
    "The total number of people following your pages. It is the audience you can reach without paying.",
    "Add your social links to your email signature and website footer.",
    "If followers stall, give people a reason to follow: tips, offers or stories they cannot get elsewhere.",
  ),
  social_follower_growth: G(
    "How much your audience grew this month compared with last month.",
    "Invite customers to follow you when a job is done.",
    "If growth stalls, try one new kind of content for a month and measure it.",
  ),
  social_posts: G(
    "How many posts you published this month. Platforms favor pages that post steadily.",
    "Schedule next week's posts in one sitting.",
    "If posting keeps slipping, plan a month at a time in Social Hub, or let your agent draft them for approval.",
  ),
  // ══ SPARK: Contact Health ══
  contacts_total: G(
    "The size of your marketable list: everyone you can reach with email, text or calls. A bigger list of the right people means more customers from each campaign.",
    "Add a simple sign-up form to your website's contact page or footer.",
    "If the list stops growing, review where contacts come from (forms, lead search, events) and add one new source.",
  ),
  contacts_new: G(
    "Contacts added this month. It shows how much new demand is entering your list.",
    "Make sure every inquiry form adds the person as a contact automatically.",
    "If new contacts slow down, look at which sources used to bring the most and decide whether to restart or replace them.",
  ),
  contacts_active: G(
    "Contacts who opened, clicked or replied in the last 90 days. These are the people your marketing actually reaches.",
    "Send a short, useful email to people who have not opened in a while, with a clear subject line.",
    "If activity keeps falling, review how often you send and whether the content is useful to the reader, not only to you.",
  ),
  email_coverage: G(
    "The share of contacts with a valid email address. Contacts without one cannot get your campaigns.",
    "Ask for an email address on every form and at every booking.",
    "If coverage is low, collect emails as part of normal work: quotes, invoices and bookings.",
  ),
  phone_coverage: G(
    "The share of contacts with a phone number, needed for texts and calls.",
    "Make the phone number field part of your quote and booking forms.",
    "If coverage is low and calls matter to you, collect numbers at the first conversation.",
  ),
  active_ratio: G(
    "The share of your list that is actually engaged. A big list where few people engage hurts deliverability and costs more to send to.",
    "Send a win-back email to contacts who stopped engaging, and stop mailing the ones who still do not respond.",
    "If the active share keeps falling, focus on list quality over size: better sources, clearer sign-ups and regular clean-ups.",
  ),
  optout_rate: G(
    "The share of your list that has unsubscribed or opted out. Some opt-outs are normal; a rising rate means people are getting mail they do not want. Lower is better.",
    "Check whether a recent campaign went to people who did not expect it.",
    "If opt-outs keep rising, send less often or segment so each person only gets what is relevant to them.",
  ),
  stale_ratio: G(
    "The share of contacts with no engagement in six months or more. They drag down deliverability. Lower is better.",
    "Run a re-engagement email to dormant contacts and remove those who never respond.",
    "If dormant contacts pile up, schedule a list clean-up every quarter.",
  ),
  // ══ SPARK: Lead Pipeline ══
  leads_new: G(
    "Fresh leads captured this month from every source: forms, lead search, ads, referrals. It is the top of your sales pipeline.",
    "Check that every lead source is still connected and sending leads into SPARK.",
    "If new leads fall, compare sources in Leads by source and put more into the ones that bring customers, not just volume.",
  ),
  leads_sources: G(
    "How many different sources are bringing you leads. Relying on one source is risky if it dries up.",
    "Restart one source that used to work, such as a referral ask or a lead search.",
    "If you depend on one or two sources, plan a third, so a quiet month on one does not empty the pipeline.",
  ),
  leads_qualified: G(
    "Leads that reached a qualified stage: they fit what you sell and are ready for a real conversation.",
    "Follow up with every new lead within one business day.",
    "If qualified leads fall while new leads hold, the sources may be sending the wrong people. Review targeting and the questions on your forms.",
  ),
  pipeline_velocity: G(
    "The average number of days from a lead arriving to becoming a customer. Shorter is better: a faster pipeline means cash sooner and fewer leads going cold.",
    "Set a reminder to follow up on any lead that has had no contact for three days.",
    "If deals keep slowing, map the steps from first contact to signed work and remove the slowest one (often waiting on a quote).",
  ),
  lead_conversion_rate: G(
    "The share of leads that became paying customers. It shows how well your follow-up and offer turn interest into revenue.",
    "Call the five most recent leads who have not answered an email.",
    "If conversion keeps falling, review the whole follow-up: speed, the offer, the price and who handles the conversation.",
  ),
  customers_new: G(
    "Leads that turned into customers this month.",
    "Thank each new customer and ask for a referral or a review.",
    "If new customers fall, look at where in the pipeline leads stop (Pipeline by stage) and fix that step first.",
  ),
  attributed_conversions: G(
    "Won deals whose path from first touch to customer was tracked, so your marketing can explain where they came from.",
    "Make sure every form and booking link carries tracking, so each new customer is traced to a source.",
    "If tracked conversions fall, check that tracking survived recent website or campaign changes.",
  ),
  attribution_channels: G(
    "How many different marketing channels helped win a customer this month, by the tracking on each path.",
    "Add tracking links to the channels that are not being traced yet.",
    "If one channel brings almost every customer, test a second channel for a month and measure it.",
  ),
  // ══ SPARK: Campaign Performance ══
  emails_sent: G(
    "Emails delivered this month across all campaigns and journeys. It shows how much you are talking to your list.",
    "Plan one useful email for this month if you have not sent one.",
    "If sending drops, set a steady rhythm (for example one newsletter a month plus your journeys) so the list stays warm.",
  ),
  campaigns_run: G(
    "Distinct campaigns sent this month.",
    "Schedule your next campaign now, even a short one.",
    "If campaigns are rare, plan a simple calendar for the quarter so each month has one.",
  ),
  open_rate: G(
    "The share of delivered emails that were opened. It mostly reflects your subject line, your sender name and whether people trust you.",
    "Test a shorter, more specific subject line on your next campaign.",
    "If open rates keep falling, review who you send to (clean out inactive contacts) and how often.",
  ),
  unique_opens: G(
    "The number of different people who opened your emails.",
    "Send your next campaign at the time your audience opens most (see Best send times).",
    "If unique opens fall, grow the engaged part of your list rather than sending more to the same people.",
  ),
  click_rate: G(
    "The share of delivered emails where someone clicked a link. It shows whether the email made people want to act.",
    "Put one clear button near the top of your next email.",
    "If clicks keep falling, make each email about one thing with one action, instead of a newsletter of everything.",
  ),
  click_to_open: G(
    "Of the people who opened, the share who clicked. It measures the content itself, separate from the subject line.",
    "Move the main link higher and make the button say what happens next.",
    "If people open but do not click, the content is not matching the promise of the subject line. Review both together.",
  ),
  // ══ SPARK: Deliverability ══
  bounce_rate: G(
    "The share of emails that could not be delivered, usually because the address is wrong or the mailbox is gone. High bounces damage your sender reputation. Lower is better.",
    "Remove hard-bounced addresses from your list.",
    "If bounces keep rising, review where contacts come from and verify new addresses before the first send.",
  ),
  delivery_rate: G(
    "The share of emails accepted by the receiving mail provider. Anything well under 98% needs attention.",
    "Check the bounce list in Email outcomes and remove bad addresses.",
    "If delivery keeps dropping, check your domain's email records and warm-up status in Deliverability.",
  ),
  complaint_rate: G(
    "The share of people who marked your email as spam. It is the fastest way to lose access to the inbox. Lower is better, and it should stay well under 0.1%.",
    "Make the unsubscribe link easy to find at the top and bottom of your emails.",
    "If complaints rise, only email people who asked to hear from you, and send less to contacts who never open.",
  ),
  unsub_rate: G(
    "The share of people who unsubscribe per send. A small amount is healthy list cleaning; a rise means the emails are not wanted. Lower is better.",
    "Check whether your last campaign went to a broader group than usual.",
    "If unsubscribes keep rising, segment your list so people only get emails relevant to them.",
  ),
  // ══ SPARK: Automation & Retention ══
  automations_active: G(
    "Automated journeys currently running, such as a welcome series or a quote follow-up.",
    "Turn on one simple follow-up journey for new leads if you do not have one.",
    "If few automations run, list the emails you send by hand every week and automate the most common one.",
  ),
  automation_executions: G(
    "How many times your automations ran this month: emails sent, tasks created and steps taken without you lifting a finger.",
    "Check that each journey's trigger still fires (for example a new contact or a new lead).",
    "If executions drop, review whether journeys stopped receiving new people when a form or list changed.",
  ),
  automation_conversion: G(
    "The share of people in an automation who reached its goal, such as booking or replying.",
    "Rewrite the first email in your best journey so it asks for one clear action.",
    "If automation results fall, review each journey's steps and timing, and remove steps nobody acts on.",
  ),
  retention_high: G(
    "The share of contacts scored as healthy and engaged.",
    "Send your healthiest contacts a referral ask.",
    "If the healthy share shrinks, look at what used to keep people engaged and bring it back.",
  ),
  retention_at_risk: G(
    "The share of contacts cooling off and likely to drift away. Lower is better.",
    "Start a win-back email to contacts who have gone quiet.",
    "If at-risk contacts grow, review how often you stay in touch with customers between jobs.",
  ),
  // ══ OLIVER: Revenue & Cash ══
  revenue_collected: G(
    "Payments actually received this month. It is the cash that pays the bills, as opposed to work billed but not yet paid.",
    "Send a friendly reminder on every invoice that is more than 7 days overdue.",
    "If collected revenue falls, check whether less work was done or less was collected, and fix the one that moved.",
  ),
  revenue_invoiced: G(
    "Everything you billed this month.",
    "Invoice finished jobs the same day they are completed.",
    "If invoicing falls, review the pipeline of quotes and scheduled work, since billing follows them.",
  ),
  collection_rate: G(
    "The share of what you billed that has been paid. A falling rate means cash is stuck with customers.",
    "Turn on automatic invoice reminders.",
    "If collection keeps slipping, ask for deposits on large jobs and offer card payment on every invoice.",
  ),
  outstanding_ar: G(
    "Money customers owe you that has not been paid yet (accounts receivable). Lower is better: it is your money, sitting in someone else's account.",
    "Call the customer with the largest overdue balance this week.",
    "If receivables keep growing, tighten terms: deposits up front, shorter due dates and reminders that go out automatically.",
  ),
  avg_days_to_pay: G(
    "How many days invoices take to get paid on average. Fewer days means healthier cash flow.",
    "Add a pay-now link to every invoice.",
    "If payment keeps getting slower, review your terms and which customers pay late, and change terms for those customers.",
  ),
  avg_invoice: G(
    "The average value of an invoice.",
    "Offer one related add-on service when you quote your next job.",
    "If the average keeps falling, review pricing and whether small jobs crowd out bigger ones.",
  ),
  revenue_per_customer: G(
    "The average revenue from each active customer.",
    "Offer your current customers a seasonal service they have not bought yet.",
    "If revenue per customer falls, look at packages or recurring plans that make each customer worth more.",
  ),
  // ══ OLIVER: Jobs & Operations ══
  jobs_completed: G(
    "Jobs finished this month. It is your output: the work that becomes invoices.",
    "Check the schedule for jobs that are done but not marked complete.",
    "If completed jobs fall, look at whether demand, crew time or rescheduling is the limit, and fix that first.",
  ),
  jobs_scheduled: G(
    "Jobs booked into the calendar. It shows the demand coming up.",
    "Contact customers due for repeat work and offer them a slot.",
    "If bookings slow, review where jobs come from and restart the strongest source.",
  ),
  on_time_rate: G(
    "The share of jobs completed on schedule. A late or missed visit is the failure customers notice most.",
    "Send customers an automatic reminder the day before each job.",
    "If on-time work keeps slipping, review how jobs are scheduled: travel time, job length and how much the day is overbooked.",
  ),
  reschedule_rate: G(
    "The share of jobs moved to another day. Some is unavoidable (weather); a rising rate costs time and trust. Lower is better.",
    "Check Reschedule reasons for the most common cause this month.",
    "If rescheduling keeps rising, plan buffer time and backup crews for the causes you can predict.",
  ),
  open_jobs: G(
    "Jobs booked but not yet done. A growing backlog can mean demand is strong, or that the team cannot keep up. Lower is better here.",
    "Look at the oldest open jobs and give each one a date.",
    "If the backlog keeps growing, decide whether to add crew time or to slow down new bookings.",
  ),
  unassigned_jobs: G(
    "Jobs with no crew assigned. Each one is a visit that could be missed. Lower is better.",
    "Assign every job scheduled in the next seven days.",
    "If unassigned jobs pile up, set a rule that jobs are assigned when they are booked.",
  ),
  // ══ OLIVER: Sales Pipeline ══
  quotes_sent: G(
    "Quotes you sent this month. More quotes usually means more work later.",
    "Send any quote that has been sitting in draft.",
    "If quoting slows, check whether requests are coming in and whether quoting takes too long to prepare.",
  ),
  quote_response_time: G(
    "How long it takes to send a quote after a request. Speed predicts winning: the first good quote often gets the job. Lower is better.",
    "Use a saved template for your most common job so quotes go out the same day.",
    "If responses stay slow, decide who owns quoting and set a same-day or next-day promise.",
  ),
  quote_win_rate: G(
    "The share of quotes that became jobs.",
    "Follow up on every quote three days after sending it.",
    "If wins keep falling, compare won and lost quotes: price, speed and how clearly the quote explains the value.",
  ),
  quotes_accepted: G(
    "Quotes that turned into work this month.",
    "Call customers with open quotes and ask if they have any questions.",
    "If accepted quotes drop, review pricing and follow-up together, since both move this number.",
  ),
  avg_quote_value: G(
    "The average value of a quote you sent.",
    "Add a clearly priced optional extra to your next quotes.",
    "If quote values fall, review whether you are quoting the jobs you want, and price packages instead of single tasks.",
  ),
  // ══ OLIVER: Crew & Capacity ══
  crew_utilization: G(
    "The share of available crew hours that were booked with work. Too low wastes payroll; too high burns people out.",
    "Fill gaps in next week's schedule with repeat customers or small jobs.",
    "If utilization stays off target, adjust crew size or hours to match the work you can reliably book.",
  ),
  jobs_per_crew: G(
    "The average number of jobs completed per crew member.",
    "Group nearby jobs on the same day to cut travel time.",
    "If output per crew falls, review routes, job lengths and tools together.",
  ),
  booked_ahead_days: G(
    "How far ahead your schedule is filled. It shows demand health: a schedule booked weeks out means steady work.",
    "Offer recurring visits to customers who book one job at a time.",
    "If the schedule empties sooner, invest in marketing and follow-up before the quiet weeks arrive.",
  ),
  idle_capacity: G(
    "The share of crew hours with no work booked. Lower is better.",
    "Offer a quick-turnaround slot to customers on your waiting list.",
    "If idle time keeps growing, either grow demand or adjust crew hours.",
  ),
  // ══ OLIVER: Customer Retention ══
  recurring_revenue: G(
    "Revenue from repeat and subscription customers. It is the most predictable money in the business.",
    "Offer a recurring plan to one-time customers from the last three months.",
    "If recurring revenue falls, review which plans customers cancel and why.",
  ),
  recurring_share: G(
    "The share of revenue that is recurring. A higher share makes the business steadier and worth more.",
    "Add a recurring option to every quote.",
    "If the share falls, package your most repeated services as plans.",
  ),
  repeat_rate: G(
    "The share of customers who booked again.",
    "Send a thank-you and a reminder of when the next service is due after each job.",
    "If repeat business falls, check reviews and complaints for a pattern, and keep in touch between jobs.",
  ),
  churn_rate: G(
    "The share of recurring customers who stopped. Lower is better.",
    "Call the customers who cancelled this month and ask why.",
    "If churn rises, fix the most common reason customers give, then reach out to at-risk customers before they cancel.",
  ),
  customer_ltv: G(
    "The average total revenue a customer brings over their whole relationship with you. It tells you how much a new customer is worth.",
    "Ask your best customers for a referral.",
    "If lifetime value falls, focus on keeping customers longer and offering them more of what they need.",
  ),

  // ══ ARGUS: Customer Journey (Insights round 3, 11 Nov 2026) ══
  // ARGUS reads across the products, so each number here is built from theirs
  // (argusDashboards.argusMetricsFrom); the words say where it comes from.
  journey_impressions: G(
    "How many times your business was shown in Google search, Bing search and on your Google Business Profile, added together. It is the top of the whole journey: everyone who could have found you this month.",
    "Post one update to your Google Business Profile this week and make sure your hours, services and photos are current.",
    "If impressions keep falling, look at which channel dropped in Impressions by channel, then plan the pages and listing updates that win back the searches you lost.",
  ),
  journey_visits: G(
    "Visits to your website, the same number as Visits on ARION Insights. It shows how many of the people who found you came to look closer.",
    "Check that your Google listing and your social profiles link straight to your website.",
    "If visits keep falling while impressions hold, people see you but do not click. Review your search titles and listing so they promise what customers want.",
  ),
  journey_leads: G(
    "New leads in SPARK: people who asked about your work, from a form, a call, a chat or a contact you added. It is where interest turns into a conversation.",
    "Answer every new lead within the hour this week, and add a clear call to action to your busiest page.",
    "If leads keep falling, look at Leads by source to see which source dried up, and put your effort into the sources that bring buyers.",
  ),
  journey_visit_to_lead: G(
    "Of every 100 website visits, how many became a lead in SPARK. It shows whether your website turns lookers into people who reach out.",
    "Put your phone number and a short contact form at the top of your most visited page.",
    "If the rate stays low, review the pages people land on: are prices, photos, reviews and the next step easy to find? Fix the page that gets the most visits first.",
  ),
  journey_customers: G(
    "Leads in SPARK that became paying customers this month. It is the number that turns the rest of the journey into revenue.",
    "Follow up today on every quote or lead older than a week that has not answered.",
    "If new customers keep falling while leads hold, the problem is between the first call and the sale. Review how fast you quote and how you follow up.",
  ),
  journey_lead_to_customer: G(
    "Of every 100 leads, how many became customers. A low rate means leads are coming in but not closing.",
    "Call back your last five lost leads and ask what made them choose someone else.",
    "If the rate keeps falling, look at Leads by source: some sources bring people who buy and some do not. Spend more on the ones that close.",
  ),
  journey_revenue: G(
    "Revenue traced back to where the customer first found you. ARGUS cannot trace revenue to a channel yet, so this stays blank until it can.",
    "Ask every new customer how they heard about you and note it on their record.",
    "Once revenue can be traced to a channel, put more of your budget into the channels that bring paying customers, not just leads.",
  ),

  // ══ ARGUS: Automation & Data Health ══
  platform_events: G(
    "Things that happened in your products and were passed between them: a new lead, a job finished, an invoice paid. More events means your products are talking to each other.",
    "Open your automations and check that each one you rely on ran this month.",
    "If events stop flowing, check Connected Accounts in Settings for anything disconnected and reconnect it.",
  ),
  automation_runs: G(
    "How many times your automations ran across products, such as sending a welcome email when a lead arrives. It shows how much work runs on its own.",
    "Pick one task you do by hand every week and set up an automation for it.",
    "If runs fall, look for an automation that was switched off or whose trigger no longer happens, and fix or retire it.",
  ),
  integrations_healthy: G(
    "Of the accounts you have connected (Google, your email, payments and others), the share that are delivering data on time. Anything below 100% means a number somewhere is out of date.",
    "Open Connected Accounts in Settings and reconnect any account that shows a problem.",
    "If connections keep dropping, check whether the person who connected them still has access, and connect them with an account the business owns.",
  ),
  data_freshness: G(
    "The share of your data sources that updated when expected. Stale data makes every other number on these pages less trustworthy.",
    "Open Connected Accounts in Settings and check the last update time of each source.",
    "If data keeps arriving late, move the sources that matter most to accounts the business owns and that are checked every week.",
  ),

  // ══ ARGUS: Cross-Platform Performance (each product's areas, as ARGUS rolls them up) ══
  search_visibility: G(
    "ARION's score for how well you are found in search: your rankings, search clicks and impressions, and how you compare with competitors.",
    "Open ARION Insights, Search Visibility, and act on its top Focus item.",
    "If this score keeps falling, review which searches matter most to your revenue and plan pages to win them.",
  ),
  local_presence: G(
    "ARION's score for your Google Business Profile: how often it is seen, how many people call or ask for directions, and your reviews.",
    "Ask two happy customers for a Google review this week and reply to every review you have.",
    "If this score keeps falling, keep your listing as complete and active as your best local competitor's: photos, posts, services and replies.",
  ),
  audience_conversion: G(
    "ARION's score for your website visitors: how many come, how engaged they are and how many become an inquiry.",
    "Open ARION Insights, Audience & Conversion, and fix the page its top Focus item names.",
    "If this score keeps falling, review the pages people land on most and make the next step obvious on each.",
  ),
  content: G(
    "ARION's score for your website's pages: how much they are read, how fresh they are and how well they are written for search.",
    "Refresh your oldest page that still gets visits: update the date, a photo and one paragraph.",
    "If this score keeps falling, plan a steady rhythm of new and refreshed pages around the services you most want to sell.",
  ),
  technical: G(
    "ARION's score for your website's health: speed, security, software updates and whether Google can read every page.",
    "Open ARION Insights, Technical & Site Health, and fix its top Focus item.",
    "If this score keeps falling, ask whoever looks after your website for a monthly health check and a plan for the slowest pages.",
  ),
  social_presence: G(
    "ARION's score for your social accounts: how many people you reach, how they engage and how your audience grows.",
    "Post one useful photo or tip from a recent job this week.",
    "If this score keeps falling, decide which one or two networks your customers use and post there on a steady schedule.",
  ),
  contact_health: G(
    "SPARK's score for your contact list: how it grows, how complete each record is and how many people are still active.",
    "Open SPARK Insights, Contact Health, and fill in the missing details its top Focus item names.",
    "If this score keeps falling, review where new contacts come from and clean out the ones you can no longer reach.",
  ),
  lead_pipeline: G(
    "SPARK's score for your leads: how many come in, how many are qualified and how many become customers.",
    "Answer every open lead older than a day.",
    "If this score keeps falling, look at which lead sources dried up and how fast leads are answered, and fix the slower of the two.",
  ),
  campaign_performance: G(
    "SPARK's score for your emails: how many you send and how many people open and click them.",
    "Rewrite the subject line of your next email so it says what the reader gets.",
    "If this score keeps falling, send less often with more useful content, and send it to the people most likely to care.",
  ),
  deliverability: G(
    "SPARK's score for whether your emails reach the inbox: bounces, complaints and unsubscribes.",
    "Remove contacts whose emails bounced from your next send.",
    "If this score keeps falling, check your sending domain settings and only send to people who asked to hear from you.",
  ),
  automation_retention: G(
    "SPARK's score for the automations that keep customers close and for how many contacts stay healthy rather than at risk.",
    "Turn on a follow-up email for customers you have not heard from in 90 days.",
    "If this score keeps falling, review which automations are running and whether they still fit how you sell.",
  ),
  revenue_cash: G(
    "OLIVER's score for your money: revenue invoiced and collected, how fast customers pay and what is still owed.",
    "Send a friendly reminder on every invoice more than 30 days overdue.",
    "If this score keeps falling, ask for deposits on larger jobs and make paying online the easy default.",
  ),
  jobs_operations: G(
    "OLIVER's score for your work: jobs scheduled and finished, how often they run on time and what is waiting.",
    "Assign every unassigned job this week.",
    "If this score keeps falling, look at why jobs are rescheduled and fix the most common reason.",
  ),
  sales_pipeline: G(
    "OLIVER's score for your quotes: how many go out, how fast and how many are accepted.",
    "Follow up on every quote that has had no answer for a week.",
    "If this score keeps falling, review your quotes for the services you lose most and make the value clearer.",
  ),
  crew_capacity: G(
    "OLIVER's score for your crews: how fully booked they are and how far ahead the calendar is filled.",
    "Fill next week's open slots with the jobs waiting in your backlog.",
    "If this score keeps falling, match your crew hours to the season, and market harder in the weeks that are empty.",
  ),
  customer_retention: G(
    "OLIVER's score for keeping customers: repeat business, recurring plans and how many stop.",
    "Offer a recurring plan to customers whose job finished this month.",
    "If this score keeps falling, find out why customers leave and fix the most common reason first.",
  ),
});

/** The guide for a data point, with a plain fallback built from its own line and direction. */
export function guideFor(key: string, label: string, what: string | undefined, higherIsBetter: boolean): MetricGuide {
  const g = METRIC_GUIDE[key];
  if (g) return g;
  const l = label.toLowerCase();
  return {
    why: `${what ? `${plainWords(what)} ` : ""}${higherIsBetter ? "Higher is better." : "Lower is better."}`,
    small: `Look at what changed in ${l} this month and fix the first cause you find.`,
    strategy: `If ${l} keeps moving the wrong way, review the plan behind it with whoever owns it.`,
  };
}

// ── words on screen ─────────────────────────────────────────────────────────

const EM_DASH = new RegExp(`\\s*${String.fromCharCode(0x2014)}\\s*`, "g");
const EN_RANGE = new RegExp(`(\\d)\\s*${String.fromCharCode(0x2013)}\\s*(\\d)`, "g");
const EN_DASH = new RegExp(`\\s*${String.fromCharCode(0x2013)}\\s*`, "g");
const ARROW = new RegExp(`\\s*${String.fromCharCode(0x2192)}\\s*`, "g");

/**
 * Words on screen carry no em dash (Brandon's rule). Some of the model's
 * existing sentences (insightGen, reportNotes, the dashboards' questions and
 * labels) were written with one; here it reads as a comma, a number range
 * reads "1 to 3", and an arrow in a label ("Lead → Customer Rate") reads "to".
 */
export function plainWords(s: string | null | undefined): string {
  return String(s ?? "").replace(EN_RANGE, "$1 to $2").replace(EM_DASH, ", ").replace(EN_DASH, ", ").replace(ARROW, " to ");
}

// ── "What is this?" for each kind of chart ──────────────────────────────────

export type ChartKind = "trend" | "multi" | "forecast" | "anomaly" | "bars" | "donut" | "funnel" | "columns" | "movers" | "bullet" | "scores" | "toplist" | "reports" | "mini" | "opportunity";

export const CHART_HELP: Readonly<Record<ChartKind, string>> = Object.freeze({
  trend: "A line of one number, month by month for the last 12 months. The colored line is now; the gray line is the period you compare with. The shaded months are the date range you picked. Hover a month to read both.",
  multi: "Several numbers on one timeline, month by month for the last 12 months, so you can see whether they rise and fall together. Hover a month to read every line.",
  forecast: "The solid line is what happened, month by month. The dashed line is where the model expects it to go over the next three months, and the shaded band is the likely range: the wider it is, the less certain the projection.",
  anomaly: "The line is the number month by month. Amber dots mark months that fell outside the normal range for this number: worth a look to see what happened that month.",
  bars: "Each bar is one item, longest first, for the date range you picked. The thin gray tick on a bar is the same item in the period you compare with. Click a bar to filter the page to that item; click it again to clear it.",
  donut: "How the total splits between a few items, as shares of the whole. Click a slice to filter the page to it.",
  funnel: "Each step is a smaller group than the one before: of the people at one step, how many reached the next. The percentage on the right is how many made it from the step above.",
  columns: "One column per month for the last 12 months, stacked when it is split into parts. The shaded months are the date range you picked. Hover a column to read its value.",
  movers: "Every number in this view, ranked by how much it changed against the period you compare with. Green bars moved the right way, red bars the wrong way (for a number where lower is better, going down is green).",
  bullet: "Each bar is where a number is now, out of 100, and the black line is the target it should reach. A bar past its line is on target.",
  scores: "Each area's score out of 100, from your own data. The dot is the band: green 80 and up, yellow 65 to 79, orange 45 to 64, red under 45. The gray tick is the score in the period you compare with. Click a bar to filter the page to that area; the arrow opens it.",
  toplist: "The first rows of this area's main report, so you can see the detail without leaving the page. Click a row to open the full table at that row.",
  reports: "Every full report in this area, grouped by section, with how many reports each section holds. Each one opens as a full table you can sort, search, filter and export.",
  mini: "This area's score and its main number over the last 12 months (for Intelligence, with the next three months projected). Click it to open the area.",
  opportunity: "Where the model sees the most room to grow, area by area, from 0 to 100. A higher bar is a bigger opportunity. Click the arrow to open the area.",
});

// ── the product note: doing well or badly, in one line ──────────────────────

export interface NoteInput {
  /** "ARION", "SPARK", "OLIVER" (or IDA for a cross-area view). */
  who: string;
  label: string;
  /** Raw change of the value against the compare period, %; null when there is nothing to compare. */
  changePct: number | null;
  higherIsBetter: boolean;
  /** "vs previous period" */
  against: string;
  format?: ValueFormat;
  /** Points change (percent and score formats read better in points). */
  points?: number | null;
  /** The values themselves: a position reads "from 10.4 to 8.9" (a smaller number is higher on the page). */
  from?: number | null;
  to?: number | null;
}

/** "ARION: Search Clicks is moving the right way, up 8.1% vs previous period." */
export function productNote(n: NoteInput): { text: string; tone: "good" | "bad" | "flat" | "none" } {
  if (n.changePct == null || !isFinite(n.changePct)) {
    return { text: `${n.who}: not enough history yet to say whether ${n.label.toLowerCase()} is improving.`, tone: "none" };
  }
  if (n.format === "position" && n.from != null && n.to != null && isFinite(n.from) && isFinite(n.to)) {
    if (Math.abs(n.to - n.from) < 0.1) return { text: `${n.who}: ${n.label} is holding steady at ${n.to.toFixed(1)} ${n.against}.`, tone: "flat" };
    const better = n.to < n.from;
    return { text: `${n.who}: ${n.label} is ${better ? "doing well" : "worth a look"}, ${better ? "up the page" : "down the page"} from ${n.from.toFixed(1)} to ${n.to.toFixed(1)} ${n.against}.`, tone: better ? "good" : "bad" };
  }
  const usePts = n.points != null && isFinite(n.points) && (n.format === "percent" || n.format === "score");
  const size = usePts ? Math.abs(n.points!) : Math.abs(n.changePct);
  if (size < (usePts ? 0.5 : 1)) return { text: `${n.who}: ${n.label} is holding steady ${n.against}.`, tone: "flat" };
  const up = (usePts ? n.points! : n.changePct) > 0;
  const good = up === n.higherIsBetter;
  const amount = usePts ? `${size.toFixed(1)} points` : `${size < 10 ? size.toFixed(1) : size.toFixed(0)}%`;
  return {
    text: `${n.who}: ${n.label} is ${good ? "doing well" : "worth a look"}, ${up ? "up" : "down"} ${amount} ${n.against}.`,
    tone: good ? "good" : "bad",
  };
}

/** One line for a score: "ARION: Search Visibility scores 73, steady (65 to 79)." */
export function scoreNote(who: string, label: string, score: number | null, prior: number | null): { text: string; tone: "good" | "bad" | "flat" | "none" } {
  if (score == null) return { text: `${who}: ${label} has no score yet. It needs connected data and a month to compare.`, tone: "none" };
  const band = score >= 80 ? "strong" : score >= 65 ? "steady" : score >= 45 ? "needs attention" : "at risk";
  const d = prior == null ? null : score - prior;
  const move = d == null || d === 0 ? "" : `, ${d > 0 ? "up" : "down"} ${Math.abs(d)} since last month`;
  return { text: `${who}: ${label} scores ${Math.round(score)} of 100, ${band}${move}.`, tone: score >= 65 ? "good" : "bad" };
}
