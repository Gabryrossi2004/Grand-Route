// Zefiro's guided tour in British English: same steps as tour.ts, keyed by id (only the text changes)
type StepText = {
  title: string;
  text: string;
  points?: string[];
  shortText?: string;
  submitLabel?: string;
  clickLabel?: string;
  fill?: string[];
};

export const DEMO_CLIENT_SUFFIX_EN = " (sample)";
export const DEMO_TRIP_PREFIX_EN = "Sample: ";

export const tourStepsEn = (name?: string): Record<string, StepText> => ({
  welcome: {
    title: name ? `Hi ${name}, I’m Zefiro` : "Hi, I’m Zefiro",
    text: "I’m Grand Route’s assistant. In about ten minutes I’ll show you the workspace page by page and we’ll try the main things together: we’ll create a sample client and trip, publish it and see what the client receives.",
    points: [
      "At the end you can delete the sample data with one click.",
      "You can skip whenever you like and take the tour again from Account → “Take the tour with Zefiro again”.",
      "You can drag me wherever you prefer; the speech bubble moves from its top row.",
    ],
  },
  briefing: {
    title: "Your daily briefing",
    text: "Every day I prepare a summary here of what needs your attention, so you don’t have to open trips one by one.",
    points: [
      "Trips: upcoming departures, itineraries still preliminary, missing documents and visas, supplier reconfirmations.",
      "Accounts: payments to receive, payments to suppliers, invoices to pay or to issue.",
      "Urgent items are in red: tap a line and I’ll take you where you need to go.",
    ],
  },
  departures: {
    title: "Upcoming departures",
    text: "Here you see the trips leaving soon, with the days to go: tap one to open its page.",
    points: [
      "Next to them are the reminders set on trips, with their due dates.",
      "At the top of Home, “Statistics” shows departures and income month by month, best-selling destinations and most loyal clients.",
    ],
  },
  calendar: {
    title: "The departures calendar",
    text: "All the month’s trips at a glance, each from departure to return. It helps you spot busy periods and avoid overlapping departures handled by the same person.",
  },
  menu: {
    title: "The menu at the top",
    text: "From here you reach every part of the workspace. We’ll visit them one by one shortly.",
    points: [
      "Home, Trips and Operations: everyday work.",
      "Messages: chat with clients and Partner mail.",
      "Contacts: clients, suppliers, supplier orders and invoices.",
      "Resources: the Atlas of countries and your Library.",
      "Community: the board for agencies and verified Partners.",
      "Account: settings, team, user guide and this tour.",
    ],
  },
  "client-new": {
    title: "Let’s create a client",
    text: "Every client has a record with contacts, documents and trips. A name and email are enough: you can complete the rest (passport, address, tax code) when needed, for example for a visa.",
    points: [
      "With an email address, the client can sign in to the client area and see their trips on their own.",
      "Press “Fill it in for me” for a made-up client (or type your own), then “Create client”.",
    ],
    submitLabel: "Create client",
    shortText: "A name and email are enough. Press “Fill it in for me” (or type your own), then “Create client”.",
    fill: ["Anna Green (sample)", "anna.green@example.com", "07700 900123"],
  },
  "client-card": {
    title: "The client record",
    text: "The client has been created. You can edit their details here whenever you like; further down you’ll find the loyalty programme and all of this person’s trips.",
    points: [
      "Passport with expiry date: I’ll warn you if it expires before the return.",
      "Document details are protected: only you and your team can see them.",
      "“View as this client”, at the top, shows you their private area exactly as they see it.",
    ],
  },
  "trip-new": {
    title: "Now a trip",
    text: "A trip holds everything: itinerary, services, payments and the link for the client. A title is enough; if you add the dates, I’ll prepare every day of the itinerary.",
    points: [
      "You link it to the client from the “Client” field: for the sample I’ll choose Anna.",
      "Further up you can have me write it: paste the client’s request, or start from a ready-made itinerary in the Library.",
      "Press “Fill it in for me”, then “Create trip”.",
    ],
    submitLabel: "Create trip",
    shortText: "A title is enough. Press “Fill it in for me”, then “Create trip”.",
    fill: ["Sample: Rome in 4 days", "Rome", "(sample)"],
  },
  "trip-cover": {
    title: "The trip page",
    text: "Here’s the trip. At the top you have the title, destination, dates, client and status: “Draft” until you publish it, then “preliminary” or “final”.",
    points: [
      "Double-click the title to change it; change the cover photo with the button on the photo.",
      "The trip code takes you straight to its rows in Operations.",
    ],
  },
  "trip-actions": {
    title: "The trip buttons",
    text: "This bar is the trip’s control centre.",
    points: [
      "Publish: makes the trip visible to the client (we’ll try it shortly).",
      "Preview: see the page exactly as the client will see it.",
      "Services and suppliers: the internal panel, never visible to the client, with services to book, costs, margins and payments.",
      "The three dots: “Mark as final”, “Create a variant”, “Save to the Library as an itinerary idea”.",
    ],
  },
  "trip-details": {
    title: "The trip sections",
    text: "These sections open with a click and complete the trip.",
    points: [
      "Trip details: dates and one of 10 visual styles.",
      "Budget and total: the client’s budget, the net and gross of the booking, and what the client sees (no price, the total, or cost and commission).",
      "Chat with the client: their messages about this trip.",
      "Rate & terms: what the price includes and doesn’t include; the terms come from Settings.",
      "Emergency: the SOS button with your number, in the client’s area. Reminders: things to do, which you’ll find on Home.",
    ],
  },
  "trip-itinerary": {
    title: "The day-by-day itinerary",
    text: "The heart of the trip, the part the client actually reads: the days on the left, each day’s activities beside them.",
    points: [
      "Add flights, hotels, transfers, trains, visits, restaurants and info: each type has its own fields (flight number, hotel confirmation…).",
      "For a flight, the number and date are enough: I’ll look up times and airports.",
      "Drag activities and days to reorder them; double-click an activity to edit it.",
      "The Library alongside keeps the activities you reuse: one click and they’re already written.",
    ],
  },
  "trip-zefiro": {
    title: "Me, inside the itinerary",
    text: "I’m in this blue bar, with the tools that use artificial intelligence.",
    points: [
      "I write the itinerary from a description or from the client’s request.",
      "I check the trip and flag anything forgotten or inconsistent.",
      "I suggest activities, write missing descriptions and translate into another language.",
      "There’s a daily spending cap: you can see it in Settings → Zefiro’s archive.",
    ],
  },
  "trip-docs": {
    title: "Trip documents",
    text: "Tickets, vouchers, insurance: upload them here by dragging them in or choosing them from your computer. The client finds them in their area, always to hand, during the trip too.",
  },
  "trip-publish": {
    title: "How to send it to the client",
    text: "When the itinerary is ready, press this green button, “Publish”: the trip becomes visible to the client and its link appears. Try it now, or I’ll do it for you.",
    shortText: "Press “Publish”: the trip becomes visible to the client and its link appears.",
    clickLabel: "Publish it for me",
  },
  "trip-share": {
    title: "The link for the client",
    text: "This is the link to send: the client sees a page with your logo and colours, can ask you for changes and approve the trip.",
    points: [
      "“Copy link” to send it however you like (WhatsApp, email…), or “Send to client” and I’ll write to them.",
      "Every trip starts as “preliminary”: the client sees that it’s a proposal. Once you’ve confirmed the services, choose “Mark as final” from the three dots.",
    ],
    shortText: "This is the link to send to the client: copy it with “Copy link” or press “Send to client”.",
  },
  operativo: {
    title: "Operations",
    text: "The working sheet for whoever handles departures: every trip service day by day, with supplier, person in charge and reconfirmation status.",
    points: [
      "When an itinerary becomes “final”, its services appear here by themselves.",
      "Filters by date or by a single trip, and a calendar.",
      "Colours by status: no reconfirmation gets left behind.",
    ],
  },
  suppliers: {
    title: "Your suppliers",
    text: "The address book of hotels, guides, drivers and local agencies: you add them once and link them to trip services.",
    points: [
      "They’re grouped by country and region: on a country page in the Atlas you see who you have in that area.",
      "With the supplier’s email you prepare availability requests that are already written.",
      "When a Grand Route Partner accepts a collaboration, they appear here by themselves.",
    ],
  },
  orders: {
    title: "Supplier orders and invoices",
    text: "With Grand Route Partners you work through service orders: you order, the supplier confirms, and every change of date or price must be reconfirmed.",
    points: [
      "The day after the service, it’s marked as done automatically.",
      "The supplier’s invoice arrives already filled in and linked to the order.",
      "If you already have a request email, paste it in: date, people and route fill in by themselves.",
    ],
  },
  messages: {
    title: "Client messages",
    text: "Here you read and reply to client chats, trip by trip, with a counter for unread messages.",
    points: [
      "Clients write to you from their area, during the trip too.",
      "In Settings you switch on automatic notifications for the day before departure, the first day and the return.",
    ],
  },
  mail: {
    title: "Partner mail",
    text: "It works like email, but stays entirely inside Grand Route: you write to your partners and every service order has its own conversation.",
    points: [
      "Attachments, forwarding and a Starred folder.",
      "I can summarise a long conversation or draft a reply.",
      "With a team, every message has someone handling it and can be passed to a colleague or a department.",
    ],
  },
  atlante: {
    title: "The Atlas",
    text: "A guide to 215 countries and the Italian regions, so you can sell well even the destinations you know less about.",
    points: [
      "Documents and visas, currency, time zone and the climate area by area, month by month.",
      "Places, experiences, typical dishes and recommended itineraries.",
      "Ask a question (“When is the best time to go to Phuket?”): I answer from the country pages, free of charge whenever possible.",
      "Every country page can be shared with the client.",
    ],
  },
  library: {
    title: "Your Library",
    text: "Everything you reuse, in three tabs.",
    points: [
      "Blocks: saved activities, such as a hotel or a guided tour.",
      "Itineraries: your complete programmes, by country. One click turns one into a new trip.",
      "Styles: your way of writing, which I follow when I prepare an itinerary.",
    ],
  },
  community: {
    title: "Community and Partners",
    text: "The board for agencies: questions, supplier reviews and chat, in open or invite-only groups. Clients can’t see it.",
    points: [
      "From Community → Partner you’ll find verified guides, drivers, accommodation and local agencies in every country.",
      "Type as you’d say it (“guide Kyoto”, “transfer Sicily”) and find the right person.",
      "Propose a collaboration: the details go into both address books.",
    ],
  },
  team: {
    title: "Your team",
    text: "If you work with colleagues, invite them from here, each with a role: Operations, Accounts or Booking.",
    points: [
      "Everyone sees their own work; as the owner, you see everything.",
      "In “Extensions and routing” you decide who handles mail, who receives reconfirmations and who stands in for whom during holidays.",
      "The “Change log” shows who changed what and when.",
    ],
  },
  settings: {
    title: "Your settings",
    text: "The choices you make just once, which then apply to every trip.",
    points: [
      "The agency’s logo, colours and name: the client sees them on their pages.",
      "Standard Terms and Conditions and the emergency number for the SOS button.",
      "Automatic messages to clients and a loyalty programme with exclusive offers.",
      "Settings about me: outfit, size and how much I can work each day.",
      "From Account: the features you use (agency or tour operator), the colour theme and, just for you, compact view, menu, start page and language.",
    ],
  },
  help: {
    title: "When you need help",
    text: "When the tour is over I go back to being small, wherever you leave me. Click me from any page and I’ll help you with that very page.",
    points: [
      "In Account → “User guide” every feature is explained with pictures.",
      "You can take the tour again whenever you like: Account → “Take the tour with Zefiro again”.",
    ],
  },
  finish: {
    title: "The tour is over",
    text: "Now it’s your turn. If you like, I’ll keep the sample client and trip so you can practise, or I’ll delete them straight away. If the sample trip is published, deleting it also removes its link.",
  },
});
