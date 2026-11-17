import type { HelpTopic } from "./types";

// Words read 31 Oct 2026 from src/components/IconRail.tsx (the rail's labels,
// Home at the top, the Settings gear at the bottom, the lock on a product you
// don't have), src/components/SubNav.tsx (Dashboard and Insights on top, then
// the groups), src/components/AccountMenu.tsx (My account: Your account &
// sign-in, Help; Business settings; Platform: Data & Privacy; All settings),
// src/components/GuidedTourLauncher.tsx (Help, the ? at the top) and
// src/components/argus/ArgusChatbot.tsx (Ask ARGUS, bottom right).
// 9 Nov 2026 (SCOPE_ARGUS_RUNS_THE_BUSINESS section 5): On a phone, from src/lib/phoneStop.ts and
// src/components/mobile/PhoneStop.tsx (the stop for the hands-on editors) and the approved mockup's lists.
export const TOPIC: HelpTopic = {
  id: "find-your-way-around",
  group: "start",
  title: "Your first login: find your way around",
  short: "Find your way around",
  answer:
    "Everything starts from {path}: the left rail has one button per product, each product's menu opens beside it, your name at the top right opens the account menu, the gear at the bottom of the rail holds each product's setup, Help (the ? at the top) has every topic, and Ask IDA is the bubble at the bottom right (and the full chat page at the top of the rail).",
  learn: "To see each one in turn:",
  path: ["Home"],
  open: { label: "Open Home", route: "/app/overview" },
  tour: [
    "platform.find_welcome",
    "platform.find_rail",
    "platform.find_menu",
    "platform.find_account",
    "platform.find_gear",
    "platform.find_help",
    "platform.find_ask_argus",
    "platform.find_next",
  ],
  selfGuided: [
    "platform.find_rail",
    "platform.find_account",
    "platform.find_gear",
    "platform.find_help",
    "platform.find_ask_argus",
  ],
  asks: [
    "how do I find my way around",
    "where do I start",
    "finish setup",
    "continue setup",
    "I just logged in what do I do",
    "first login",
    "take a tour of the platform",
    "what is the left rail",
    "where is the account menu",
    "where is help",
    "how do I get around the portal",
    "can I use this on my phone",
    "what works on a phone",
    "why can't I edit on my phone",
  ],
  minutes: 3,
  updated: "2026-11-17",
  sections: [
    {
      heading: "What you see",
      text: [
        "Every screen has the same frame: the left rail, the open product's menu beside it, the header across the top (Search, Help, and your name), and Ask IDA at the bottom right.",
      ],
    },
    {
      heading: "Steps",
      steps: [
        "Look at the left rail. Each button is a product, named for what it does: Digital Presence (your website, SEO, listings and Creative Studio), Invoicing & Administration, CRM & Marketing, Ledger & Reporting, Custom Software and Automations. Home is at the top.",
        "Click a product. Its menu opens beside the rail: Dashboard and Insights at the top, then its groups. Click a group's name to open its pages. For example, CRM & Marketing → Outreach → Campaigns.",
        "A product with a lock is one you don't have yet. You can still open it and look around; each page says which plan has it.",
        "Click your name at the top right. The account menu has My account (Account Settings, Tutorials and Install the app), then Business settings: Your business, Business Profile, Brand Identity, Plan & Pricing, AI and agent usage, Team Members, Connected Accounts, Email Sender Domain and IDA Learning. Data & Privacy, All settings and Sign out are at the bottom.",
        "Click the gear at the bottom of the rail. Settings opens with one group per product (ARION, OLIVER, SPARK, STELLA, ARGUS): the pages you set up once, like Settings (the gear) → SPARK → Senders.",
        "Click Help (the ? at the top). Every topic is listed by product, each with Tour, Self Guided and How To.",
        "Click Ask IDA at the bottom right and ask in your own words, for example \"how do I create an email campaign\". It says what the thing is and where it lives, then offers Tour, Self Guided, Read it and a button to open the page. Read it opens that How To, for example When you reach a plan limit, written out with its steps. It is free (IDA Basic).",
        "To read every How To, click Help (the ? at the top), then Every How To, to read at the foot of the list. Each product lists its walkthroughs and sections, then its How Tos (How To: When you reach a plan limit, How To: Add or remove an add-on, and so on).",
        "To go back to where you started, click Home at the top of the rail.",
      ],
    },
    {
      heading: "On a phone, a tablet and a computer",
      text: [
        "On a phone you do everything by talking to IDA: Ask IDA and every chat (the chat list, then the chat), proposals IDA makes (read them, change them by asking, send them), anything that waits for your OK, and the daily screens: jobs, schedule, invoices, receipts, leads, calls and reviews. To change a website, an email or a workflow on a phone, ask IDA (for example \"change the headline to...\").",
        "These are for a tablet or computer only: Design Studio editing (website pages, emails, newsletters and documents), the Workflow Builder canvas, the proposal builder's block editing (layout, sections and signatures), and the FORGE grid and its report tables.",
        "Open one of those on a phone and it says Open this on a tablet or computer, with why (for example Editing a page by hand needs a bigger screen.). Email me the link emails you the link to that screen at your sign-in email, so you can open it on your computer. Or ask IDA to change it opens Ask IDA on a new chat, so you can ask for the change in your own words.",
        "A tablet (768 pixels wide and up, including a phone held sideways when it is that wide) keeps every editor.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "Most pages also have Explain this page at the top: it tours just that screen.",
        "A tour never changes anything. Self Guided waits for you to click and type; it stops before anything is sent or paid.",
        "Home shows a Finish setup card until your business is set up: press Finish setup (Continue setup once you have saved a step) and go through your business profile, your own details, how your sales work and each product's setup. What you entered anywhere in the Portal is already filled in, every step saves as you go, and the product steps are optional. Press Save & Finish on the last step and the card goes away. Nothing is emailed. On the website step, picking I need a new site built starts building your site, so leave it unpicked to do it later.",
        "The name, logo, colors, tab icon and sign-in page follow the web address you opened the Portal from, so IDA's address shows IDA AI and an agency's address shows that agency's logo and its own sign-in words. It is the same Portal: your sign-in, your businesses and your data are the same on either, and the pages and steps in every Tour and How To are the same.",
        "Your plans live in one place: click your name, then Plan & Pricing (a product you do not have yet is bought on the pricing page; the How To Pick your plans shows both). Each product's card shows its plan; STELLA's card, for example, shows Free with See paid plans, or a paid plan with Move to STELLA Free (the move happens when the paid period ends, and your books stay).",
        "Home also has Get started: the next few things to do in each product you have (your first contacts, quote, invoice, crew and so on). Each one ticks itself once it is done, and stays ticked. Press Done beside a step to tick it yourself, or the X at the top of the list to hide the whole list. Both stick for this business on every computer you sign in on. The slim next step strip under the top bar has its own X that works the same way. To bring either back, open Tutorials from the account menu (top right) and turn on Get started on Home or Next step under the header.",
      ],
    },
    // 16 Nov 2026 (D-ASKIDA-BASIC-MISSES-HOWTO-AND-TROUBLESHOOTING): what IDA Basic answers from.
    {
      heading: "Troubleshooting: signing in",
      asks: ["it keeps logging me out", "I keep getting signed out", "I can't sign in"],
      steps: [
        "Forgot your password? On the sign-in screen, choose Forgot password. A reset goes to your email. Nobody here, including us, can set a password for you.",
        "Signed out by itself: after 90 minutes without using the platform you are signed out to keep your account safe. Sign in again.",
        "To change your password while signed in: Account menu (top right) → Account Settings, press the Sign-in tab, press Sign out, then choose Forgot password on the sign-in screen.",
        "Still can't get in: email us from your account's email address and say what the sign-in screen shows.",
      ],
    },
    {
      heading: "Get help: open a support ticket",
      steps: [
        "Press the Ask IDA bubble at the bottom right of any page and ask your question. IDA answers from these How Tos and your own setup.",
        "If the answer didn't fix it, press That didn't work: IDA gives the next thing to try.",
        "After that, IDA offers Open a support ticket. Press it: the form is filled in with your question, your business, the part of the platform and what you tried. Add anything else, pick How urgent, and press Send the ticket.",
        "You get a ticket number in the chat, and our team answers at your account email.",
        "You can also press I'm stuck in the bubble at any time to open the ticket form.",
      ],
    },
    {
      heading: "Where to find: the consulting workspace (for a consultant or agency)",
      asks: ["where are my consulting projects", "where do I keep documents for my clients", "where are the deliverables I made for a client"],
      steps: [
        "Consulting is the workspace of a consultant or agency, with its clients. Open Consulting → Projects for the project list: filter it by status, client or category, newest activity first, and click a row to open the whole project.",
        "Open Consulting → Deliverables for the library of what was made: logos, code, copy and designs, from projects and from files uploaded on their own.",
        "Open Consulting → Document Library for the consultant's own forms, proposals, reports and scopes of work, with an intake form builder.",
        "Open Consulting → Clients for every client business. A click opens that client's workspace, scoped to their business.",
        "Open Consulting → Overview for a snapshot of activity, alerts and recent numbers, and Consulting → Work for the board of tasks and the requests your clients raised.",
      ],
    },
    // 17 Nov 2026 (the question bank written from the screens): the person's own account, read from
    // src/pages/settings/PersonalSettings.tsx (Account Settings: the Profile, Notifications and Sign-in tabs),
    // src/components/AccountMenu.tsx, IdleLogout.tsx, HeaderBar.tsx + GlobalSearch.tsx, SettingsRoutes.tsx (the
    // All settings tiles), SettingsTutorialsPage.tsx, TenantSettings.tsx (ConnectedAccountsTab) and SenderDomainPage.tsx.
    {
      heading: "Which profile is which: your own, your business's, your brand and your Google listing",
      asks: ["which profile do I change", "my profile or the business profile", "what is the difference between my profile and the business profile"],
      steps: [
        "Your own profile is you, the person who signs in: your first and last name, and the email you sign in with. Open Account menu (top right) → Account Settings. It opens on the Profile tab.",
        "The business profile is the company: its name, address, phone, email, hours and logo, printed on invoices, quotes and emails. Open Account menu (top right) → Business settings → Business Profile.",
        "Brand Identity is the look: logo, colors, fonts, voice and tagline. Open Account menu (top right) → Business settings → Brand Identity.",
        "Your Google Business Profile is your listing on Google Search and Maps: its hours, photos, reviews and posts. Open Digital Presence → Business Profile → Overview.",
        "What your agents know about the business (what you sell, where you work, how you talk, your time zone) is one more page: Account menu (top right) → Business settings → Your business.",
      ],
    },
    {
      heading: "Steps: change your own name (your profile)",
      asks: ["how do I update my own profile", "change my name on my account", "add a profile photo"],
      open: { label: "Open Account Settings", route: "/app/account" },
      steps: [
        "Open Account menu (top right) → Account Settings. It opens on the Profile tab (the other tabs are Notifications and Sign-in).",
        "Type your First name and Last name. This is the name shown on anything you send or approve inside the platform.",
        "Press Save changes. It says Name saved. Until you change something the button is gray and says No unsaved changes.",
        "Email shows the address you signed in with. It cannot be changed on this page (see the Sign-in tab).",
        "There is no profile photo to upload: the circle beside your name shows your initials.",
        "Account Settings holds no phone number, job title or time zone for you. The business's phone is on Business Profile and the business's time zone is on Your business, both under Business settings in the account menu.",
      ],
    },
    {
      heading: "Steps: change your password",
      asks: ["how do I change my password", "reset my password", "where is the password field"],
      steps: [
        "Open Account menu (top right) → Account Settings and press the Sign-in tab. Signed in as shows your sign-in email, and Password & two-factor says Managed by your sign-in provider. There is no password field in the Portal: we never store or see your password.",
        "Press Sign out (on that tab, or the last line of the account menu).",
        "On the sign-in screen, choose Forgot password. A reset goes to your sign-in email. Follow it and choose the new password.",
        "Sign in with the new password. This is the only way to change it: nobody here, including us, can set a password for you.",
        "Two-factor is managed by the sign-in provider too, as the tab says. There is no switch for it in the Portal.",
      ],
    },
    {
      heading: "Steps: change the email you sign in with (what exists today)",
      asks: ["change my login email", "sign in with a different email", "update the email on my account"],
      steps: [
        "Open Account menu (top right) → Account Settings. On the Profile tab, Email shows the address you signed in with. It cannot be changed there, or anywhere else in the Portal, because the sign-in provider holds it.",
        "To sign in with another address, have an admin of the business invite that address: Account menu (top right) → Business settings → Team Members, Invite teammate, the new email and your role. Sign in with the new address and you join the business.",
        "The old address keeps its sign-in until our team removes it: ask IDA \"remove a team member\" and press Open a support ticket under the answer.",
        "The emails your customers see are different. Contact email, Billing email and Support email are on Account menu (top right) → Business settings → Business Profile.",
      ],
    },
    {
      heading: "Steps: sign out, and the Still there? box",
      asks: ["how do I log out", "where is sign out", "what is the still there box"],
      steps: [
        "Click your name at the top right. Sign out is the last line of the account menu, in red.",
        "The same button is on Account menu (top right) → Account Settings, on the Sign-in tab.",
        "After 90 minutes without using the Portal a box asks Still there? and counts down 60 seconds. Press Stay signed in to keep working, or Sign out now.",
        "If the count runs out you are signed out, to keep your account safe. Sign in again and carry on. The 90 minutes is the same for everyone and there is no setting to change it.",
        "Signing out is not disconnecting. The accounts your business connected (Google, your bank, your social channels) stay connected for everyone; to cut one off, use Disconnect on its own page.",
      ],
    },
    {
      heading: "Steps: jump to any page with Search",
      asks: ["how do I search for a page", "is there a search bar", "what does ctrl k do"],
      steps: [
        "Press Search in the header at the top of any page, or press Ctrl and K together (Command and K on a Mac). On a narrow screen it is the magnifying glass.",
        "The box asks Where do you want to go? Type a page or a walkthrough, for example Contacts, cold email or agents.",
        "Use the up and down arrows and press Enter to open the page.",
        "Under Walkthroughs each result has Tour, Self Guided and Read it.",
        "It finds pages and walkthroughs. It does not look through your contacts, invoices or other records: open that list, or ask IDA.",
      ],
    },
    {
      heading: "Steps: open All settings, and what the gear is for",
      asks: ["where are all my settings", "what is the gear for", "where is the settings page"],
      steps: [
        "Settings are in three places. Your own (your name, your notifications, how you sign in): Account menu (top right) → Account Settings.",
        "The business's: click your name at the top right and look under Business settings, or press All settings at the bottom of that menu. All settings is one page with a tile for each: Your business, The Responder, Business Profile, Brand Identity, Plan & Pricing, AI and agent usage, Team Members, Connected Accounts & Integrations, Email Sender Domain, Phone & texting and IDA Learning, then Account Settings, Data & Privacy and Tutorials.",
        "Each product's setup: click the gear at the bottom of the left rail. Its menu has a group for IDA, ARION, OLIVER, SPARK, STELLA and ARGUS, for example Settings (the gear) → SPARK → Senders.",
        "On any settings page, All settings at the top left goes back to the tiles.",
      ],
    },
    {
      heading: "Steps: turn the tours and tips on or off (Tutorials)",
      asks: ["turn off the welcome tour", "stop the tips popping up", "run onboarding again"],
      steps: [
        "Open Account menu (top right) → Tutorials.",
        "Under What you are shown are four switches: Welcome walk-through (the tour that plays by itself once you finish setup), Builder tips (the short welcome box when you start building a page, an email or a proposal), Get started on Home (the list of first steps on Home) and Next step under the header (the slim strip under the top bar). The last two are for this business only.",
        "Press a switch to turn it off or on. It saves at once. Turning one off never takes a tour away: you can still take any of them from Help (the ? at the top).",
        "Run onboarding again walks you back through your setup from the first question. Everything you already entered is filled in, and nothing is cleared.",
        "The table lists each Walkthrough with Last taken, and Tour and Self Guided to take it again.",
      ],
    },
    {
      heading: "Steps: connect or disconnect Google, Bing or Stripe on Connected Accounts",
      asks: ["how do I connect google analytics", "disconnect bing webmaster tools", "where is connected accounts"],
      steps: [
        "Open Account menu (top right) → Business settings → Connected Accounts. The page is headed Connected Accounts & Integrations, and each card says Connected or Not connected. The Google and Bing cards work for your website, so they need a website in Digital Presence first.",
        "Google Analytics: press Connect and sign in with Google. Once connected, the button says Reconnect (sign in again to refresh it or to use a different Google account) and Change property picks which Analytics property this website reads.",
        "Google Search Console uses the same Google connection as Analytics: Connect, then Reconnect. Neither Google card has a Disconnect button. To take the access away, remove the app under Third-party connections in your Google Account.",
        "Bing Webmaster Tools: press Connect. It adds and verifies your website by itself, usually in a minute or two. If it says Bing has not verified yet, wait a few minutes and press Connect again. Advanced: use my own Bing account takes your own Bing API key, with Verify & Connect. Once connected, Disconnect removes it, after it asks.",
        "Google Business Profile: Connect signs in with Google, Select Business chooses which listing this website shows, Reconnect signs in again, and Disconnect stops reading your listing.",
        "Exclude internal traffic keeps your own visits out of your website numbers: press Exclude my current network, or type an address.",
        "Stripe (Payments): Connect opens the payment provider's own setup pages, Continue setup finishes them, and once it says Connected: ready to charge the button is Manage. There is no Disconnect button for it.",
        "Lead Intake (forms / Zapier): Show reveals the web address and key an outside form posts to, which makes a service request in Invoicing & Administration. Rotate key makes a new key, and the old one stops working at once.",
        "Apple Business Connect says Coming soon. Your bank, social channels, QuickBooks, calendar, payroll and AI app are connected on their own pages: see Where every connection lives.",
      ],
    },
  ],
};
