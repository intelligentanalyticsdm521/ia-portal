import type { HelpTopic } from "./types";

export const TOPIC: HelpTopic = {
  id: "booking-customer-portal",
  group: "oliver",
  title: "Set up your booking page and customer portal",
  short: "Booking page and customer portal",
  answer:
    "Your booking page lets customers book an open time without an account; the customer portal lets them see their jobs, quotes and invoices and pay. The booking pages live in {path}, which lists each page with its link. The portals are next to it, under Customer & Crew Portals.",
  learn: "To learn how to set them up:",
  path: ["Invoicing & Administration", "Customers", "Booking"],
  open: { label: "Open Booking", route: "/app/services/oliver_booking" },
  tour: ["oliver.oliver_booking", "oliver.oliver_service_requests", "oliver.oliver_portals_hub"],
  selfGuided: ["oliver.oliver_booking"],
  asks: [
    "where is my booking page",
    "how do I set up the customer portal",
    "set up online booking",
    "let customers book online",
    "booking link",
    "add booking to my website",
    "customer portal",
    "crew portal",
    "where do bookings go",
    "publish my customer portal",
    "how do I put a book now button on my website",
    "how do I embed my booking page",
    "how do I add a question to my booking page",
    "how do I add a category to my booking page",
  ],
  minutes: 5,
  updated: "2026-11-16",
  sections: [
    {
      heading: "What they are",
      text: [
        "A booking page is your services and open times. A customer picks one and it books straight into OLIVER. With booking pages each page also has a public link, a button for your website, an embed code and a QR code, and customers don't need an account.",
        "Booking pages come with Pro and Business. On Payments and Standard they are an add-on. On Standard without the add-on, customers book your page from the customer portal (Book a visit), and you confirm each booking.",
        "The customer portal is your customers' own sign-in: their jobs, quotes and invoices, and paying online. The crew portal is the same for your workers: their schedule and jobs.",
      ],
    },
    {
      heading: "Make a booking page",
      asks: ["how do I set up a booking page", "how do I create an online booking page", "how do I let customers book online"],
      steps: [
        "Open Invoicing & Administration → Customers → Booking and click + Create new.",
        "Under What you're booking, type the Title customers will see.",
        "Pick what can be booked: Job scopes, Products & services catalog, or Custom.",
        "Under Anything else you need to know?, add the questions you want answered.",
        "Choose Show the price on the booking page? and set When you're available (your opening hours come from your business profile).",
        "Check the Live preview, then click Publish booking page.",
        "On Pro and up, or with the booking pages add-on, Your booking link now shows the link, the website button, the embed code and the QR code, and each card on the Booking page has Copy link, Open, Edit and Switch off. On Standard without the add-on, Your booking link says customers book from your customer portal, and each card has Edit and Switch off.",
      ],
    },
    {
      heading: "Where bookings go",
      steps: [
        "A new booking waits on Invoicing & Administration → Customers → Service Requests. Open it, click Confirm booking, then Yes, confirm it: it becomes a job and the customer gets the confirmation.",
        "Booked times also show on Invoicing & Administration → Jobs → Schedule.",
      ],
    },
    {
      heading: "Connect your own calendar",
      asks: ["add bookings to my google calendar", "add bookings to my outlook calendar", "sync bookings with my calendar", "stop double booking"],
      steps: [
        "On Invoicing & Administration → Customers → Booking, find Calendar sync and click Connect Microsoft 365 or Connect Google Calendar. Sign in and allow it.",
        "From then on, times you are busy on that calendar are hidden from your booking pages. On Google, Choose calendars picks which of your calendars count as busy.",
        "To put your bookings and jobs on that calendar too, switch on Add bookings to my calendar under the connected calendar. It is off until you switch it on. The first time, you are sent to Microsoft or Google once more to allow it to add events; allow it and you come back with the switch on.",
        "With it on: a booking request shows as Requested on your calendar, and becomes the job when you confirm it. A booking or job moved or cancelled here moves or goes there within a few minutes.",
        "Move one of those events on your own calendar and it moves here too, if the new time is one of your start times and is free. If it is not, it goes back to its booked time and Calendar sync says why. Deleting it on your calendar does not cancel it here; cancel it here.",
        "Switch it off and the events already on your calendar stay where they are; they just stop being kept in step.",
      ],
    },
    {
      heading: "Set up the customer portal",
      steps: [
        "Open Invoicing & Administration → Customers → Customer & Crew Portals.",
        "On the Customer Portal card, click Edit portal.",
        "The first time, it walks you through Name (pick a subdomain), Look, Signup, Workflow and Publish. Pick the subdomain carefully: it can't change after publishing without breaking customers' links.",
        "Click through to Publish. The card then shows the portal's URL and Open portal.",
        "Later changes: Edit portal opens the Look, Signup form, Domain and Workflow tabs. Domain is where your own address (like portal.yourbusiness.com) goes, if your plan includes it.",
        "The Crew Portal card works the same way for your workers.",
      ],
    },
    {
      heading: "Good to know",
      text: [
        "Switch off on a booking page stops it taking bookings; existing bookings keep working. With every page off, online booking is paused for the whole business until you click Switch back on.",
        "To invite customers to the portal, tick them on Invoicing & Administration → Customers → Contacts and click Invite to portal.",
      ],
    },
    {
      heading: "Steps: put a Book now button on your website",
      asks: ["how do I let customers book from my website", "how do I get the booking link", "how do I show my booking page on my site"],
      steps: [
        "Open Invoicing & Administration → Customers → Booking and publish your booking page first. The copy buttons stay grey until it is live.",
        "Under How to use it, find Add to your website. Click Copy link to point a Book now button on your site at the page, or click Copy button code and paste it into your website (on WordPress, a Custom HTML block).",
        "To show the booking page inside your own site so customers never leave it, use the Booking Widget card: click Copy embed code and paste it where the page should appear.",
        "Customers can also scan the QR code shown with the link.",
      ],
    },
    {
      heading: "Steps: add a question or a category to a booking page",
      asks: ["how do I ask customers more when they book", "how do I add a type of job to my booking page", "how do I change what my booking page says"],
      steps: [
        "Open Invoicing & Administration → Customers → Booking and click Edit on the card for the page.",
        "Under the questions section, click + Add a question to ask something you need before the visit, and remove one with its X.",
        "To add a job category, type a name into New category name and click Add, or pick + Add a category from the list. A name can be up to 50 characters.",
        "A new booking page starts with the title Book an Appointment. Change the Title to your own words.",
        "Your opening hours and brand color come from your business profile. Click Edit business profile to change them (Settings, then your business profile), then come back and check the Live preview.",
        "Click Publish booking page to save your changes.",
      ],
    },
    {
      heading: "Steps: turn a portal button on or off, and change the portal's words",
      asks: ["how do I rename the buttons in my customer portal", "how do I hide request service from customers", "how do I change the greeting in the portal"],
      steps: [
        "Open Invoicing & Administration → Customers → Customer & Crew Portals and click Edit portal on the Customer Portal card, then open the Look tab.",
        "Pick which buttons and functions customers get: Book a visit, Request service, Invoices & pay, Quotes & proposals, Messages, Change a visit time, Documents and Report cards & photos. My visits and Account are always on.",
        "Under the wording fields, change the line under your business name, the Home page greeting ({time} becomes morning, afternoon or evening, and {name} the customer's first name), the Book a visit button, the Request service button and the Change of time card.",
        "Colors and fonts come from your brand: click Change them in Brand Identity to edit them there.",
        "On the Workflow tab, Reset to defaults puts the portal's workflow rules back to the standard ones, and Save workflow keeps your changes.",
      ],
    },
    {
      heading: "Steps: change the customer signup form",
      asks: ["how do I ask customers for their address when they sign up", "where is the customer signup form", "how do I add a question to customer signup"],
      steps: [
        "Open Settings (the gear) → OLIVER → Workflow Settings and go to the Signup form part of the page. (The Invoicing & Administration Dashboard's Edit signup form button opens the same place.)",
        "Say what you need from a customer when they sign up: their preferred contact, their service address and your key questions, instead of the defaults.",
        "Save. The new questions show to the next customer who signs up through your portal.",
        "You can also reach it from Invoicing & Administration → Customers → Customer & Crew Portals: click Edit portal and open the Signup form tab.",
      ],
    },
    {
      heading: "Troubleshooting: booking and the customer portal",
      steps: [
        "Customers say the booking page does not load: open Invoicing & Administration → Customers → Booking and check the card says live. If it is switched off, click Switch on, then open the link yourself in a private window.",
        "A booking came in but you cannot see it: open Invoicing & Administration → Customers → Service Requests. A new booking waits there until you click Confirm booking.",
        "The Book now button on your website does nothing: copy the link or button code again from Add to your website and paste it over the old one. Make sure your site shows the whole code, with no characters cut off.",
        "A customer cannot sign in to the portal: open Invoicing & Administration → Customers → Contacts, find them, and check Portal status. If it says Never invited or Invited, not signed in, use Invite to portal to send the link again.",
        "A customer asks to change a visit time and you never saw it: open Invoicing & Administration → Jobs → Reschedule Queue.",
        "Still wrong? Open Ask IDA, click the I'm stuck button and send the support ticket. It carries what you tried.",
      ],
    },
  ],
};
