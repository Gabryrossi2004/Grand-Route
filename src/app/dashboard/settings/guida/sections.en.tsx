import type { Section } from "./guide.types";

// User guide, in British English (same structure and anchors as sections.it.tsx)
export const sections: Section[] = [
  {
    id: "impostazioni",
    title: "1. Initial setup",
    intro: "The first time, before creating trips, it’s worth setting up your agency: this information is reused automatically everywhere.",
    steps: [
      {
        id: "funzioni",
        title: "Workspace features: travel agency or tour operator",
        body: (
          <>
            When you first sign in, every feature is switched on. In <strong>Settings → Workspace features</strong> (also from the
            Account menu) choose what your business uses. The <strong>Travel agency</strong> quick choice switches off Operations,
            with its service-by-service reconfirmations, and starts new itineraries “by full day”; <strong>Tour operator</strong>{" "}
            keeps everything on, with itineraries “by activity”. You can then switch individual features on or off (Operations,
            Partner network, supplier address book, Atlas, Library, Community board) and press <strong>Save features</strong>.
            A feature that’s switched off disappears from the menu, the Home page and the guided tour, but its data is kept: if you
            open the page from a link (an email or a notification) you’ll still find it, with a note to switch it back on. The
            choice is made by an owner and applies to the whole team.
          </>
        ),
      },
      {
        id: "colori",
        title: "Agency colours",
        body: (
          <>
            In <strong>Account → Colours and your workspace</strong> (or from Settings) an owner chooses the <strong>theme</strong>:
            Grand Route, Night, Ocean, Indigo, Slate, Teal, Emerald, Sage, Olive, Terracotta, Burgundy or Plum. The theme colours the
            software for the whole team and, with its main colour, the pages your clients see too (trip page, client area, PDFs).
            The <strong>background</strong> (Sand, warm, or White, more minimal) only applies to the software. The preview changes
            straight away; then press <strong>Save colours</strong>. If a colour is too light for text to be easy to read, Grand
            Route darkens it slightly by itself.
          </>
        ),
      },
      {
        id: "il-tuo-gestionale",
        title: "Your workspace: compact view, menu, start page and language",
        body: (
          <>
            In <strong>Account → Colours and your workspace</strong> (or from Settings) everyone chooses for themselves, without
            changing anything for colleagues: the <strong>compact view</strong> (less white space, more rows per screen: you see it
            straight away in the preview), the <strong>order of the menu</strong> at the top (with the arrows; Account stays at the
            end) and the <strong>start page</strong>, the one that opens after you sign in (Home, Trips, Quotes, Operations, Messages,
            Clients or Mail). Here you also choose the <strong>language</strong> of the workspace, Italian or English: it only
            applies to you and follows you to another computer; in English you also get the automatic emails and notifications in
            English. Trips and client documents keep their own language. Press <strong>Save my settings</strong>.
          </>
        ),
      },
      {
        id: "profilo",
        title: "Agency name, colour and logo",
        body: (
          <>
            In <strong>Settings</strong> (top menu) set the name your clients will see and upload your logo; the colour is chosen
            with the theme in <strong>Agency colours</strong>. This is also where you choose whether you work as an individual or as
            an agency.
          </>
        ),
      },
      {
        id: "carta-intestata",
        title: "The letterhead on printouts and PDFs",
        body: (
          <>
            Quick quotes, itineraries, country sheets, operations: everything you print, and everything your clients print, comes out
            with your logo and agency name. If you don’t have a logo yet, the Grand Route balloon takes its place. In{" "}
            <strong>Settings → Letterhead</strong> enter the contact details to show on the right (address, phone, email, VAT number),
            up to four lines, and see straight away how they look. The name and page number are at the bottom of every sheet.
          </>
        ),
      },
      {
        id: "termini",
        title: "Standard Terms and Conditions",
        body: (
          <>
            In the same place you’ll find a “Standard Terms and Conditions” field: write the text you usually use here just once
            (deposit required, cancellation policy and so on). This text is suggested automatically every time you switch on the
            “Rate &amp; terms” box on a trip (more on this later), so you never have to rewrite it.
          </>
        ),
        images: [{ src: "/guide/02-impostazioni.png", caption: "The Settings page, with the Terms and Conditions field." }],
      },
    ],
  },
  {
    id: "clienti",
    title: "2. Creating a client",
    intro: "Every trip can be linked to a client record: personal details, contacts and documents.",
    steps: [
      {
        id: "nuovo-cliente",
        title: "Client record",
        body: (
          <>
            Go to <strong>Clients → New client</strong>. A name and email are enough to start; the other fields (documents,
            address…) are optional and you can fill them in when needed, for example for a visa. If you enter the email, the
            client will later be able to sign up to the client area and see their trips on their own.
          </>
        ),
        images: [{ src: "/guide/03-nuovo-cliente.png", caption: "The form for creating a new client." }],
      },
      {
        id: "documento-cliente",
        title: "Filling in the record from a photo of the document",
        body: (
          <>
            At the top of a client record, new or already saved, you&apos;ll find <strong>Fill in from a document</strong>.
            Choose the photo or PDF of the passport or electronic ID card: Zefiro reads the name, date and place of birth,
            sex, nationality, number, issue and expiry dates, and for Italian ID cards the tax code and address too. It
            fills in the empty fields; if something different is already there, it shows you and you decide. Anything it
            can&apos;t verify on its own is marked “to check”: always compare it with the document, then save. It needs the
            lines with the “&lt;&lt;&lt;” symbols: the photo page of a passport, or the back of an ID card (together with the
            front for the issue date). The photo is read on your computer: it is not sent or saved. It&apos;s free and
            doesn&apos;t use AI. Old paper ID cards can&apos;t be read.
          </>
        ),
      },
      {
        id: "importa-clienti",
        title: "Importing clients from another program",
        body: (
          <>
            If you already have your clients in another system or an Excel sheet, there&apos;s no need to retype them. Export
            them as Excel (.xlsx) or CSV, then go to <strong>Clients → Import from file</strong>. Zefiro recognises the columns
            (name, phone, email, birth details, tax code, documents, address), in Italian or English: check they&apos;re right
            and correct any that aren&apos;t. Before saving you see the full list, showing who is{" "}
            <strong>already saved</strong>, who is repeated in the file and who only has the <strong>same name</strong> (you
            decide). For existing clients you can fill in just the missing details: what you wrote doesn&apos;t change. If
            something&apos;s wrong, use <strong>Undo the import</strong> straight afterwards. It&apos;s free, uses no AI, and
            handles up to 3,000 clients per file.
          </>
        ),
      },
      {
        id: "importa-viaggi",
        title: "Importing trips from another program",
        body: (
          <>
            Go to <strong>Trips → Import from file</strong>. You can choose <strong>Word or PDF programmes</strong> (up to 20
            at once): Zefiro recognises the days (“Day 1”, “12 April”), the dates, the client and what the price includes, and
            leaves your text as you wrote it. Or an <strong>Excel or CSV list</strong> with one row per trip, or one row per
            flight, hotel and visit. Or an <strong>.ics calendar</strong>. Before saving you see a preview: you can correct
            the title, destination, departure and client, and trips you already have are flagged. Missing clients can be added
            to your address book. Imported trips are <strong>drafts</strong>: no link is public and no message is sent.
            However, clients who already use their client area will see their trips there. Suppliers, booking numbers and notes
            go to <strong>Notes from the imported file</strong>, which only the agency sees. Use{" "}
            <strong>Undo the import</strong> to go back. It&apos;s free and uses no AI. Scans and photos can&apos;t be read.
          </>
        ),
      },
    ],
  },
  {
    id: "viaggio",
    title: "3. Creating a trip",
    intro: "A trip holds everything: itinerary, services, payments and, if you like, the link to give your client.",
    steps: [
      {
        id: "nuovo-viaggio",
        title: "New trip",
        body: (
          <>
            From <strong>Trips → New trip</strong> a title is all you need to start. If you also enter the start and end dates,
            the software automatically creates every day of the itinerary, ready to be filled with activities (you can still add
            more later with “+ Add”). With <strong>Start from a request</strong> you paste the email from the client or another
            agency (in English too): Zefiro analyses it for free, without AI, and shows dates, stops with nights, travellers, budget,
            requested experiences and hotels, then the critical points (nights that don’t add up, public holidays, museums closed
            that day, long transfers, stops that are too close, cars and ZTL…) and what to ask the client. “Use this data” fills in
            the trip; for photos and PDFs, or a finer reading, there is “Read with AI”.
          </>
        ),
        images: [{ src: "/guide/04-nuovo-viaggio.png", caption: "The form for creating a new trip." }],
      },
      {
        id: "zefiro-nuovo",
        title: "Zefiro: the assistant that drafts the itinerary",
        body: (
          <>
            Zefiro is Grand Route’s assistant: you’ll find it in the round button at the bottom right of every page. When you
            create a trip it offers two routes. <strong>Browse itinerary ideas</strong> (ready-made itineraries, free) shows you
            the hand-written itineraries for the country or region you choose, plus those you’ve saved in your Library: pick one
            and the trip starts with every day already filled in. <strong>Generate itinerary</strong> (created with AI) asks you a
            few questions (length, style, what your client likes) and writes one or more tailored drafts, with realistic
            transfer times and attention to the season. If you tick <strong>Suggest accommodation</strong>, when you save
            Zefiro searches the web for 2-3 places to stay at each stop and adds them to the trip&apos;s internal notes (the
            client can&apos;t see them; check availability and prices). Every draft can be edited: Zefiro doesn’t make up
            prices, opening hours or venue names.
          </>
        ),
      },
      {
        id: "zefiro-barra",
        title: "The “What would you like to do?” bar",
        body: (
          <>
            In the top bar, type what you need (it also opens with <strong>Ctrl/⌘+K</strong>). Without AI, and free of
            charge, it finds pages, clients, suppliers, trips and the day of a trip, and answers about departures, document
            expiry dates, birthdays, quotes (“quotes to follow up”), services to confirm, payments and messages, and questions about countries and places already in the country pages (“How much do people tip in the USA?”). It can also do things for you (new client,
            confirmed service, copy of a trip) but <strong>only after you confirm</strong>. If your question is open-ended, it
            answers with AI and flags this with the <strong>star</strong>: in that case Zefiro only receives the name, phone
            and email of clients and suppliers and the trip data needed for the answer; tax codes, documents, dates of birth
            and addresses are never sent to it.
          </>
        ),
      },
      {
        id: "scheda-viaggio",
        title: "The trip page",
        body: (
          <>
            Everything is here: at the top, the main buttons — <strong>Publish</strong> (creates the link for your client),{" "}
            <strong>Preview</strong> (see what your client sees), <strong>Mark as final</strong> (more on this later) and{" "}
            <strong>Services and suppliers</strong> (an internal panel, never visible to the client). Further down: basic details,
            Rate &amp; terms, Reminders and the itinerary itself.
          </>
        ),
        images: [{ src: "/guide/05-scheda-viaggio.png", caption: "The top of the trip page with the main buttons." }],
      },
      {
        id: "preventivi",
        title: "Quotes: to send, sent, in discussion, confirmed and not confirmed",
        body: (
          <>
            In <strong>Trips → Quotes</strong> you see where each quote stands. The stage changes by itself:{" "}
            <strong>To send</strong> when you link a client to the trip, <strong>Sent</strong> when you send it by email or for
            approval, <strong>In discussion</strong> when the client requests changes, <strong>Confirmed</strong> when they approve it,
            when you record the first payment or when you mark the itinerary as final. If you send it on WhatsApp or get a reply
            by phone, choose the stage yourself from the list or the trip page: it stays until something new happens, and{" "}
            <strong>Back to automatic</strong> lets it change by itself again. For quotes that were <strong>not confirmed</strong> you can give the
            reason: the page shows the most frequent reasons and your confirmation rate. Those with no news for 5 days or more are{" "}
            <strong>To follow up</strong> and also appear in the Home briefing. With <strong>Choose when to follow up</strong> you
            set the day yourself (tomorrow, in a week or an exact date), even for a quote still to send: nothing is flagged until that
            day, then it appears among those to follow up. With <strong>Write to the client</strong> you get a ready-made
            message, in Italian or English: you read it, change it and send it yourself from WhatsApp or your email. Variants of the same trip count as one quote. The
            client never sees the stage, the reason, the note or the date. It&apos;s free and uses no AI.
          </>
        ),
      },
      {
        id: "preventivo-rapido",
        title: "Quick quote: net, gross and commission in one table",
        body: (
          <>
            In <strong>Trips → Quick quote</strong> you can work out figures on the spot, for example while you’re on the phone,
            without creating a trip. Press <strong>New quick quote</strong> and enter the items: hotel, transfer, insurance… For each
            one you only need two of <strong>net</strong> (what it costs you), <strong>gross</strong> (the price for the client) and{" "}
            <strong>commission percentage</strong>: the third works itself out and is shown in italics. The percentage is on the gross:
            with a gross of €100 and 20%, the commission is €20 and the net is €80. The totals are at the bottom. For a discount, enter
            an amount with a minus sign; press Enter to move to the row below. With the <strong>quantity</strong> (nights, people,
            rooms…) you enter the cost of one unit and the totals are multiplied. Under the table there is space for{" "}
            <strong>notes</strong>. <strong>Print</strong> puts it on paper or in a PDF, on your letterhead: it includes net and
            commission, so it’s for internal use. To show it to a client, press <strong>Hide commission</strong> first: only item,
            quantity and price stay on screen and in print. The net goes too, because the difference would give the commission away, and
            so do the notes, which you can put back. When the client accepts, press <strong>Turn into a trip</strong>: New trip opens already filled in, you add
            destination and dates, and the items become the trip’s services, with the total under Budget and total. The quick quote
            stays where it is. It saves by itself and your team colleagues can see it too. Clients never see it on the site. It&apos;s free and
            uses no AI.
          </>
        ),
      },
      {
        id: "word-excel",
        title: "Word and Excel: itineraries, quotes and lists to download",
        body: (
          <>
            On the trip page choose <strong>More → Download as Word</strong>: you get the same itinerary the client sees, on your
            letterhead, with photos and a heading for each day, ready to edit in Word before you send it. What you change in Word stays in
            the file: the trip on the site doesn’t change. In a <strong>Quick quote</strong>, <strong>Download as Word</strong> follows
            what’s on screen: complete for internal use, or without net price and commission if you’ve pressed{" "}
            <strong>Hide commission</strong>. In <strong>Clients</strong>, <strong>Trips</strong> and <strong>Quotes</strong> you’ll find{" "}
            <strong>Download as Excel</strong>, and in Quotes also <strong>All payments as Excel</strong>: numbers can be added up,
            columns have filters, and totals only count the rows you leave visible. The client list has names, contact details and trips:
            document details stay on the site, because a file can get lost. You can also ask Zefiro: “make a Word document of the Japan
            trip”, “Word of the quote Rossi”, “clients in Excel”. It’s free and uses no AI. The files also open in LibreOffice and Google
            Docs.
          </>
        ),
      },
      {
        id: "informazioni",
        title: "Details and visual style",
        body: (
          <>
            In the “Trip details” section you complete the destination and dates (if you haven’t already) and, by opening
            “Customise the trip page”, pick one of 10 visual styles for the page your client will see.
          </>
        ),
      },
      {
        id: "budget-totale",
        title: "Client’s budget and booking total",
        body: (
          <>
            On the trip page open <strong>Budget and total</strong>. Enter the <strong>client’s budget</strong>, in total or per
            person, and the booking figures: two numbers are enough out of <strong>net</strong> (what it costs you),{" "}
            <strong>commission as a percentage</strong> (on the gross) and <strong>gross</strong> (the client’s total); the third is
            worked out for you. If the total goes over the budget you see it straight away in red. If you’ve already entered costs in
            Services and suppliers, copy them with <strong>Use these figures</strong>. Then choose{" "}
            <strong>what the client sees</strong>: no price, only the total, or cost and commission listed separately. They never see
            the budget, and the figures stay saved even if you choose to show no price. You can change them whenever you like. The
            total and the budget also appear on the Quotes page, and you can ask Zefiro: “what’s the budget for Japan?”.
          </>
        ),
      },
    ],
  },
  {
    id: "tariffa-termini",
    title: "4. Rate & terms (optional)",
    intro:
      "A tour-operator-style box listing what is and isn’t included in the price, plus the Terms and Conditions — your client only sees it if you switch it on.",
    steps: [
      {
        id: "rate-block",
        title: "What the price includes / doesn’t include",
        body: (
          <>
            Open the “Rate &amp; terms” section on the trip page. Write one item per line in “The price includes” and “The price
            does not include”. You don’t write the Terms and Conditions here: they come automatically from the ones set once and
            for all in Settings. Tick <strong>“Show this box to the client in the itinerary”</strong> only when you’re ready to
            show it — it stays hidden until you switch it on.
          </>
        ),
        images: [{ src: "/guide/07-tariffa-termini.png", caption: "The Rate & terms panel, filled in." }],
      },
    ],
  },
  {
    id: "itinerario",
    title: "5. Building the itinerary",
    intro: "The heart of the trip: days and activities, the part your client actually reads.",
    steps: [
      {
        id: "giorni",
        title: "Days and activities",
        body: (
          <>
            In the “Itinerary” section you’ll find the days of the trip on the left and, for each one, the{" "}
            <strong>+ Activity</strong> button to add flights, accommodation, transfers, trains, ferries, restaurants, activities
            or general information. Each type has its own colour, icon and dedicated fields (e.g. flight number, hotel confirmation
            number…).
          </>
        ),
        images: [{ src: "/guide/09-itinerario.png", caption: "The itinerary with the days of the trip and the activities." }],
      },
      {
        id: "nuova-attivita",
        title: "Adding an activity",
        body: (
          <>
            Choose the type, write a title and, if you like, a description and the specific details. For flights you can look up
            times and airports automatically just by entering the flight number. You can edit an existing activity by
            double-clicking its card or with the pencil; double-click the title to change just the title, in a field that shows it in full.
          </>
        ),
        images: [{ src: "/guide/08-nuova-attivita.png", caption: "The form for adding a new activity (e.g. a flight)." }],
      },
      {
        id: "libreria",
        title: "The Library",
        body: (
          <>
            If you often reuse the same activities (a hotel, a guided tour…), save them to the Library with the bookmark icon on
            an activity you’ve already written. Next time you create an activity of the same type, the software suggests (with a
            star ⭐) the template closest to the title you’re typing: one click and the title, description and photo are filled
            in — everything can still be edited before you save.
          </>
        ),
        images: [{ src: "/guide/10-libreria.png", caption: "The Library panel open next to the itinerary." }],
      },
      {
        id: "libreria-pagina",
        title: "The Library page: blocks, itineraries and styles",
        body: (
          <>
            The <strong>Library</strong> menu has three tabs. <strong>Blocks</strong>: the activities you’ve saved.{" "}
            <strong>Itineraries</strong>: your complete programmes, grouped by country or region. <strong>Styles</strong>: your
            way of writing (tone, length, things to avoid), which Zefiro follows when it generates an itinerary. To save a
            finished trip among your itineraries, use <strong>Save to the Library as an itinerary idea</strong> in the trip’s
            three-dot menu: from then on it appears in “Browse itinerary ideas” and on the country page in the Atlas, and you can
            create a new trip from it with one click.
          </>
        ),
      },
      {
        id: "mappa-percorso",
        title: "The route map",
        body: (
          <>
            Above the itinerary there’s a <strong>Route map</strong> button: it opens a map with the trip’s stops numbered
            in day order and joined by a line; tap a number to see the place and the days spent there. Stops are worked out
            automatically from the <strong>day titles</strong> (“Arrival in Kyoto”) and the <strong>activities’ location</strong>{" "}
            (accommodation first): if a city is missing, add it there. Your client sees the same map in their area, and so
            does anyone who opens the trip’s public link, in your agency’s colour.
          </>
        ),
      },
      {
        id: "foto-attivita",
        title: "Activity photos with Zefiro",
        body: (
          <>
            Once the itinerary is ready, choose <strong>Add photos to the activities</strong> from the{" "}
            <strong>Zefiro</strong> menu: for each activity without photos it finds about ten large photos in free photo
            libraries (Unsplash and Wikimedia Commons), looks at them and suggests the 4 best: the place you visit, the{" "}
            <strong>arrival city</strong> for flights and transfers, the area for hotels and restaurants. It looks first in
            the <strong>Grand Route library</strong>: photos other agents already kept for the same places, which arrive
            at once and at no cost. “Redo” looks for new photos and replaces the ones it added before. Tap a photo to
            remove it, then confirm: the photos go into the client’s itinerary and the public page, and the ones you keep
            join the library. The photographer’s name, required by the licence, appears in small print in the corner of
            the photo. You can remove any photo just like the ones you upload.
          </>
        ),
      },
    ],
  },
  {
    id: "servizi",
    title: "6. Suppliers, services and payments (optional)",
    intro:
      "An internal panel, never shown to the client, for keeping track of what needs booking with suppliers and of the money involved in the trip. It isn’t compulsory: you can build a trip without ever opening it.",
    steps: [
      {
        id: "fornitori",
        title: "The supplier address book",
        body: (
          <>
            From <strong>Suppliers</strong> in the main menu you build your address book: hotels, carriers, guides… Enter their
            email if you want to send availability requests straight from here (we’ll see how shortly).
          </>
        ),
        images: [
          { src: "/guide/11-nuovo-fornitore.png", caption: "Creating a new supplier." },
          { src: "/guide/12-rubrica-fornitori.png", caption: "The agency’s supplier address book." },
        ],
      },
      {
        id: "nuovo-servizio",
        title: "Creating a service",
        body: (
          <>
            On the trip page, open <strong>Services and suppliers → + New service</strong>. Give it a title, link (if you like) a
            supplier from your address book and the itinerary activity it relates to, and set the status (to book, requested,
            confirmed…). Add the confirmation number and net cost when you have them.
          </>
        ),
        images: [{ src: "/guide/13-nuovo-servizio.png", caption: "Creating a new service linked to a supplier and an activity." }],
      },
      {
        id: "sync",
        title: "The confirmation number updates itself in the itinerary",
        body: (
          <>
            As soon as a service linked to an activity gets a confirmation number, it appears automatically in that activity’s
            details in the itinerary (e.g. a flight’s PNR or a hotel confirmation number) — no need to copy it across by hand.
          </>
        ),
        images: [{ src: "/guide/14-lista-servizi.png", caption: "The list of services for a trip." }],
      },
      {
        id: "pagamenti",
        title: "Payments and due dates",
        body: (
          <>
            In the “Payments and due dates” tab of the same panel you record payments from the client and payments to suppliers,
            with a due date and a tick for “received/paid”. This data also feeds the “Actually received” figure on the Home page.
          </>
        ),
        images: [{ src: "/guide/18-pagamenti.png", caption: "Adding a payment due date." }],
      },
    ],
  },
  {
    id: "email",
    title: "7. Requesting a service by email",
    intro:
      "The software doesn’t send emails by itself: it prepares the text and opens YOUR real mailbox, so the supplier receives a normal email from a real address.",
    steps: [
      {
        id: "invio",
        title: "Where the request starts",
        body: (
          <>
            If a service is linked to a supplier with an email address, you’ll see the envelope icon “Send request by email”.
            Clicking it opens a box with the subject and text ready (you can edit them). Pressing{" "}
            <strong>“Open in your email”</strong> opens your usual email program (Gmail, Outlook, Mail…) with everything already
            written: you check it and press send yourself, from your real mailbox.
          </>
        ),
        images: [{ src: "/guide/15-email-composer.png", caption: "The box for writing the email request." }],
      },
      {
        id: "risposta",
        title: "When the supplier replies",
        body: (
          <>
            Go back to the service and click “Paste the supplier’s reply”. Paste the text of the reply and press{" "}
            <strong>Analyse reply</strong>: the software looks for the confirmation number and amount in the text by itself and
            suggests updating the status. Check the suggested values (they can always be edited) and press{" "}
            <strong>Apply to service</strong> to save them — at that point, as seen above, the confirmation number also reaches
            the itinerary activity.
          </>
        ),
        images: [
          { src: "/guide/16-incolla-risposta.png", caption: "The text of the supplier’s reply, pasted in." },
          { src: "/guide/17-risposta-analizzata.png", caption: "The details extracted automatically from the reply." },
        ],
      },
      {
        id: "zefiro-email",
        title: "Any other email: Zefiro writes it",
        body: (
          <>
            Type to Zefiro “send an email to example@example.com asking when the winter catalogues will be sent”: it prepares the
            recipient, the subject and the text, with a greeting and your agency’s name. Instead of the address you can use the name of
            a client or supplier in your contacts. Check it, change anything you like and press <strong>Open in your email</strong>: your
            email program opens and you send it from there. It’s free and uses no AI. You don’t need this to send an itinerary to the
            client: publish the trip and send it from its page.
          </>
        ),
      },
      {
        id: "zefiro-voli",
        title: "Flight advice: routes, alliances and baggage",
        body: (
          <>
            Ask Zefiro “flights from Rome to Bangkok”, “which airline for the Maldives”, “can I combine ITA and Air France?”, “who is in
            Star Alliance” or “Ryanair cabin bag”. It tells you who flies nonstop and which one-stop combinations exist, always with the
            same airline or within the same alliance (Star Alliance, SkyTeam, oneworld), and says which one every time. For the
            day&apos;s fares and times there is a ready-made Google Flights link. The list covers scheduled airlines&apos; flights out of
            Europe from the main Italian airports; low-cost flights within Europe are not included. Routes and baggage show the date they
            were last checked: before confirming, the ticket is what counts. Free, and without AI.
          </>
        ),
      },
      {
        id: "zefiro-mestiere",
        title: "Trade advice: clients, mishaps, trip ideas",
        body: (
          <>
            Ask Zefiro the way you would ask a colleague: what to answer when a client says it is too expensive, what to do when a
            suitcase has not arrived, where to send a couple in February. You get a short answer first, the rest is behind{" "}
            <strong>Read more</strong> and, when a message to the client helps, there is also <strong>text ready to copy</strong> with
            the parts to fill in between square brackets. If you name a country it adds climate, documents and tips from the country
            sheets. It never makes up prices, availability or times, and visas, health and safety must always be checked at the source.
            These answers are free and without AI. For now they are only available when the site is in Italian.
          </>
        ),
      },
      {
        id: "zefiro-internet",
        title: "Searching the internet with Zefiro",
        body: (
          <>
            Ask for example “the 5 best 5-star hotels in Sukumvit”, or start with “search online…”. Zefiro searches, checks its
            sources and suggests places with a photo, description, ratings and a link to the website. For hotels it only keeps those
            rated 8 or more on Booking. <strong>Keep in archive</strong> saves the hotel: next time Zefiro suggests it first, including
            when you ask for accommodation inside a trip. Each new search uses AI (see the cost in Settings); the same question is free
            for 30 days. Find them again in <strong>Your internet searches</strong>, below Zefiro’s bar, or by typing “my searches”: only
            you can see them, and you can delete them. If the answer is right press <strong>It’s right, remember it</strong>, or <strong>Correct</strong> to fix it
            first: Zefiro remembers it for good and gives it to your whole agency for free. If someone asks for it after 30 days, Zefiro
            checks it on the internet again (this uses AI, at most once a month); if something has changed it shows you the new version and
            you choose. You’ll find them all in Settings → Zefiro’s archive. Always check prices and availability, and use the photos only to choose: they belong to the websites they come
            from.
          </>
        ),
      },
      {
        id: "zefiro-impara",
        title: "Zefiro learns how you ask for things",
        body: (
          <>
            If Zefiro doesn’t understand a sentence and you write it another way, it asks whether to remember it: “when you write ‘stuff
            for …’, do you mean ‘trip …’?”. It also learns the lists you often ask for, which then appear ready to press, and the greeting
            and closing of your emails. It never saves names, numbers or email addresses and it uses no AI. Under{" "}
            <strong>Account → Colours and your workspace</strong> you can see everything it has learned, delete it or switch it off. To
            improve faster, sentences it doesn’t understand reach Grand Route without names and without saying who wrote them: Zefiro
            tells you before it starts, and you can turn it off straight away or whenever you like on the same page.
          </>
        ),
      },
    ],
  },
  {
    id: "pubblicazione",
    title: "8. Publishing and sharing with the client",
    intro: "When the itinerary is ready to show, you publish it and get a link to send to your client.",
    steps: [
      {
        id: "pubblica",
        title: "Publish",
        body: (
          <>
            The <strong>Publish</strong> button makes the trip reachable from the link shown at the top right: share it with your
            client (by email, WhatsApp, however you like). While it stays a “Draft”, the link isn’t active.
          </>
        ),
      },
      {
        id: "stadio",
        title: "“Preliminary” or “final” itinerary",
        body: (
          <>
            Every trip starts as a <strong>preliminary itinerary</strong>: your client sees a note saying the details are still
            indicative — useful at the proposal stage, before services are actually booked. When you’ve confirmed everything with
            suppliers, press <strong>“Mark as final”</strong>: the note disappears and your client sees the itinerary as
            definitive. It’s a single switch: you don’t have to manage two different trips.
          </>
        ),
        images: [
          { src: "/guide/19-pubblica.png", caption: "A published trip, still at the preliminary stage." },
          { src: "/guide/22-finale.png", caption: "After pressing “Mark as final”." },
        ],
      },
    ],
  },
  {
    id: "cliente",
    title: "9. What your client sees",
    intro: "A clean page, branded with your logo and colours, showing only the information you’ve chosen to show.",
    steps: [
      {
        id: "portale",
        title: "The client’s itinerary",
        body: (
          <>
            Your client sees the trip summary, the day-by-day details with photos, the price if any and, if you’ve switched them
            on, the Rate &amp; terms box and the “preliminary itinerary” note. They never see services, suppliers, payments or
            internal notes.
          </>
        ),
        images: [{ src: "/guide/20-itinerario-cliente.png", caption: "The itinerary as your client sees it, with the preliminary banner." }],
      },
    ],
  },
  {
    id: "dashboard",
    title: "10. The Home page / dashboard",
    intro: "An overview of all your trips.",
    steps: [
      {
        id: "home",
        title: "Statistics and upcoming departures",
        body: (
          <>
            The Home page shows how many trips are in progress, the next departures and some statistics, including{" "}
            <strong>Actually received</strong>, calculated from the payments you’ve marked as received. You’ll also find client
            messages, reminders to do, the departures calendar and <strong>Who to contact today</strong>: birthdays, travel
            anniversaries, clients close to a loyalty level and referred friends, with a button to write to them straight away.
            At the top is <strong>Zefiro’s briefing</strong>, in two columns: <strong>Trips</strong> (departures, itineraries
            still preliminary, documents and entry permits, reconfirmations, quotes to follow up, supplier orders to confirm and, for trips departing
            in the next 3 weeks, the critical points from the automatic checks) and{" "}
            <strong>Accounts</strong> (trip payments in and out, supplier invoices to pay, unpaid invoices issued, services to
            invoice, drafts and price changes). Urgent items are in red; tap a line to go where you need to.
          </>
        ),
        images: [{ src: "/guide/21-dashboard.png", caption: "The Home page with the statistics." }],
      },
      {
        id: "sconto-rotta",
        title: "Route Discount and invitations",
        body: (
          <>
            At the bottom of the Home page, after the calendar, and in <strong>Account → Route Discount and invitations</strong>{" "}
            (owners only) you see the <strong>Route Discount</strong>: the more verified trips you have on Grand Route in the last
            12 months, the bigger the discount on your plan (10% off from 5 trips, 20% from 15, 30% from 40). The discount will
            apply once paid plans start: in the meantime trips are already being counted. A trip counts when the itinerary is{" "}
            <strong>final</strong> and the client is back, the client has an account in the client area with an email address
            different from yours, and there is independent confirmation (the client taps “Yes, I took the trip”, or a verified
            supplier confirms a service ordered on Grand Route); at most 2 trips per client every 12 months. On the same page,
            whoever opened the account finds <strong>Invite a colleague</strong>: 20% off for 3 months for you both, once they
            are verified and start working.
          </>
        ),
      },
    ],
  },
  {
    id: "zefiro",
    title: "11. Zefiro inside the trip, and what it costs",
    intro: "Zefiro also helps once the trip exists. The AI features have a cost, which you can keep under control.",
    steps: [
      {
        id: "zefiro-viaggio",
        title: "What you can ask it on the trip page",
        body: (
          <>
            Tap Zefiro on the trip page: <strong>Check the trip</strong> reads through the programme and flags anything forgotten
            or inconsistent (first it shows the free automatic checks, with no AI: activities that fall during a flight or
            train, nights without accommodation, days that are too full, time difference and jet lag on arrival, clock changes during the stay, public holidays and Ramadan, major events on the trip dates (Oktoberfest, Palio, Grands Prix, Expo…), weekly closures of over
            100 popular sights, museums closed for renovation, months outside the recommended period, entry documents),{" "}
            <strong>Suggest activities</strong> offers ideas for a day, it writes missing descriptions (first it reuses, for free, those already written for the same activity in your activity Library, your other trips or the country Library; AI only for the rest) and
            prepares the <strong>Trip checklist</strong> for you (free, no AI: documents to check, unconfirmed bookings, open payments; more ideas with AI only if you ask). It can also change the itinerary following a
            written request and translate it into another language.
          </>
        ),
      },
      {
        id: "zefiro-costi",
        title: "Archive, free answers and spending cap",
        body: (
          <>
            In <strong>Settings → Zefiro’s archive</strong> you can see how much you’ve spent today and this month, your plan and
            the answers already given. When a question is already in the archive, or can be answered from the trip or Atlas data,
            Zefiro answers straight away and free of charge, without calling the AI. Every plan has a daily spending cap: once
            it’s reached, the AI features stop until the next day.
          </>
        ),
      },
    ],
  },
  {
    id: "atlante",
    title: "12. The Atlas: country pages and Italy",
    intro: "A guide to 215 countries and to Italy, designed for anyone who has to sell a destination they don’t know inside out.",
    steps: [
      {
        id: "atlante-schede",
        title: "A country page",
        body: (
          <>
            From the <strong>Atlas</strong> menu, search for a country or tap it on the globe. The page has an introduction,
            photos, practical information (documents, currency, time zone, plugs, flights from Italy), places to visit, getting
            around, typical dishes, experiences and recommended itineraries. For agents there’s more: the{" "}
            <strong>month-by-month calendar for each area</strong> of the country (excellent, good, not recommended) and advice
            on what to sell to whom. Italy is divided into regions and areas, with its own itineraries. There is
            also a <strong>Practical guide</strong>: packing, customs, what’s not allowed, water, health, safety and
            scams, emergency numbers, internet, tipping, shopping, opening hours, children, useful phrases, what to book ahead and
            mistakes to avoid. Countries advised against, entirely or for the most part, open with a red <strong>Safety warning</strong>,
            which also opens Zefiro’s answers about that country. Where only some areas are advised against there’s a yellow box,{" "}
            <strong>Areas to avoid</strong>: Zefiro mentions it when you ask about safety or about one of those places. Clients see it too, if you share the page.
          </>
        ),
      },
      {
        id: "atlante-chiedi",
        title: "Ask the Globe, and suppliers",
        body: (
          <>
            On the Atlas page there’s a field where you can type a question (for example “When is the best time to go to
            Phuket?”): the answer comes from the country pages, free of charge whenever possible. You can also ask about a
            city, a place or something practical (“What to see in Kyoto?”, “What should I pack for Morocco?”, “What time is it in Tokyo?”, “How do I get over jet lag in Japan?”, “What events are there in Siena?”), here or in the “What
            would you like to do?” bar. On each country page you also
            see <strong>your suppliers</strong> in that country, and you can share the page with a client.
          </>
        ),
      },
    ],
  },
  {
    id: "voli",
    title: "13. Looking up a flight",
    intro: "When you add a flight activity, the software can fill it in for you.",
    steps: [
      {
        id: "voli-ricerca",
        title: "By flight number or by route",
        body: (
          <>
            In the flight form choose <strong>Flight number</strong> (enter the number and date) or <strong>Route</strong> (for
            example Rome → Delhi, with the date): you’ll see the available flights and, if there’s no direct one, the software
            looks for connections by itself. One tap and the times, airports and airline go into the itinerary, with the
            “Arrival” block already prepared. Times come from a free service: always check them with the airline before
            confirming to your client.
          </>
        ),
      },
    ],
  },
  {
    id: "operativo",
    title: "14. Day-by-day Operations",
    intro: "The working sheet for whoever handles departures: what happens each day and what needs confirming.",
    steps: [
      {
        id: "operativo-scheda",
        title: "Services by day and reconfirmations",
        body: (
          <>
            From the <strong>Operations</strong> menu you see the trips’ services day by day (transfers, hotels, visits) with
            supplier, person in charge and reconfirmation status. You can look at a date range or a single trip, and the rows
            line up with the itinerary by themselves when you change it. It’s designed so you never forget a supplier
            reconfirmation before departure.
          </>
        ),
      },
      {
        id: "operativo-riconferme",
        title: "Sending reconfirmations and reading the replies",
        body: (
          <>
            Under <strong>Reconfirmations</strong> you’ll find tomorrow’s services (on Fridays, up to Monday) grouped by supplier, with
            the message already written to send by WhatsApp or email. If you see <strong>Send email</strong>, the message goes out from
            the site and the supplier’s reply comes back here as well as to your inbox: when they write a clear confirmation (“ok”,
            “confirmed”) Zefiro marks the services as reconfirmed for you. If there’s a doubt, a question or a change of time, nothing
            is marked and you’ll find the reply under <strong>Replies to read</strong>. Reconfirmations and replies are also in your
            partner <strong>Mail</strong>, in the <strong>Reconfirmations</strong> folder. Emails from the site are limited each day: once
            they run out, the button opens your own email app.
          </>
        ),
      },
    ],
  },
  {
    id: "clienti-messaggi",
    title: "15. Clients, messages and client area",
    intro: "Once you’ve sent the link, your client has their own private area: here’s how you follow it from the software.",
    steps: [
      {
        id: "area-clienti",
        title: "What your client sees and can do",
        body: (
          <>
            Your client signs in with their email and finds their trips, documents always available even offline, the weather
            and countdown, the <strong>SOS</strong> button with your emergency number, the chat with you and, during the trip, the{" "}
            <strong>photo journal</strong> for each place. On their Home page they find <strong>To do before you go</strong>:
            reminders based on the details they’ve already entered (a passport that expires too soon or is missing, an ID card that
            expires before they’re back, entry permits such as ESTA or eTA, travel details still to complete when departure is less
            than 45 days away). Their page also shows <strong>Your next trip</strong>: ideas, curiosities and games; the trips they
            dream of are saved with the heart and stay on their phone only. From the client record you can see it all with{" "}
            <strong>View as this client</strong>. Clients can also delete their account from “My account”: your client record
            stays, unlinked.
          </>
        ),
      },
      {
        id: "cliente-inglese",
        title: "Clients who read in English",
        body: (
          <>
            At the top of their area your client chooses <strong>IT | EN</strong> (at first it follows their phone’s language), and the
            choice stays on their account. The site’s texts, notifications, the email you send the trip with and
            Zefiro’s answers all change.{" "}
            <strong>The itinerary stays as you wrote it</strong>: nothing starts by itself and nothing is charged. To send it in English,
            open the trip and use <strong>More → Translate with Zefiro</strong>: it creates a translated copy for you to check before
            sending. Anyone who opens the trip’s public link or a shared country guide will find the IT | EN button too.
          </>
        ),
      },
      {
        id: "mappe-cliente",
        title: "Google Maps and Google Earth in the itinerary",
        body: (
          <>
            Under each stop the client finds <strong>Map</strong> (the place on Google Maps), <strong>Take me there</strong> (directions from
            where they are) and <strong>Earth</strong> (Google Earth). Zefiro offers them too when the client asks “Where is the meeting
            point?”, “Where do I board?” or “Take me to the hotel”: it answers for free, using what you wrote. To open the right
            spot, fill in <strong>Meeting point</strong>, airport, station or port and, in the place field, write name and city
            (“Prado Museum, Madrid”). You can also paste a <strong>Google Maps link</strong> as the meeting point: the client
            opens exactly that. If there is only a city, <strong>See the area</strong> appears, and when the exact spot is missing
            Zefiro says so and suggests checking the voucher or writing to you.
          </>
        ),
      },
      {
        id: "messaggi",
        title: "Messages and notifications",
        body: (
          <>
            From the <strong>Messages</strong> menu you read and reply to client chats, with a counter for unread messages. In{" "}
            <strong>Settings → Automatic messages to clients</strong> you can switch on phone notifications for the day before
            departure, the first day and the return: they’re signed with the agency’s name and don’t use AI. Your client also
            gets an evening notification inviting them to write about their day.
          </>
        ),
      },
      {
        id: "documenti-clienti",
        title: "Documents uploaded by clients (optional)",
        body: (
          <>
            In <strong>Settings → Documents uploaded by clients</strong> (off by default) you let clients with an account upload,
            under “Your travel details” in their area, a copy of their passport or ID card (PDF or photo, up to 8 files of 5 MB).
            The file appears on that client’s record and only the client, you and your team can see it. Both you and the client can
            delete it; deleting the client record also deletes the files. Grand Route hosts the files on your behalf: only ask for
            what you need and delete the copies once the booking is closed.
          </>
        ),
      },
      {
        id: "richieste",
        title: "New requests and quotes",
        body: (
          <>
            On the <strong>Clients</strong> page you’ll find <strong>New requests</strong>: quotes requested by clients, referred
            friends and travellers who chose you from the showcase. With <strong>Make a client</strong> you create the record
            and, if there’s an itinerary, it’s already among your trips. Client requests are serious ones: with{" "}
            <strong>Voglio partire! Chiedi un preventivo</strong> (“I want to go! Ask for a quote”) the client must state the period (within 3 months, 3–6 or 6–12 months),
            how many people and a rough budget per person; they can send at most 3 in 7 days, and not the same destination twice in
            30 days.
          </>
        ),
      },
    ],
  },
  {
    id: "vantaggi",
    title: "16. Client perks and statistics",
    intro: "Tools to bring back people who’ve already travelled with you, and to understand how the agency is doing.",
    steps: [
      {
        id: "vantaggi-programma",
        title: "Loyalty programme and offers",
        body: (
          <>
            In <strong>Settings → Client perks</strong> you switch on the points programme with levels, create{" "}
            <strong>exclusive offers</strong> (discounts on the next trip, group departures, early booking) and add agreements
            with local suppliers. Your client sees them in their area, gets an alert for new offers and can refer a friend with a
            personal link. The itinerary can show the agency’s “verified” badge.
          </>
        ),
      },
      {
        id: "statistiche",
        title: "Statistics",
        body: (
          <>
            The <strong>Statistics</strong> menu shows departures and income by month, best-selling destinations, seasonality,
            the most loyal clients and who to get back in touch with after more than eighteen months. A separate page collects
            the perks figures: referred friends, quotes requested, offers and points.
          </>
        ),
      },
    ],
  },
  {
    id: "viaggiatori",
    title: "17. Showcase for travellers",
    intro: "People who plan on their own can get help from an agency: you can appear in the list.",
    steps: [
      {
        id: "vetrina",
        title: "How it works",
        body: (
          <>
            In <strong>Settings → Showcase for travellers</strong> (off by default) you write an introduction, choose the countries
            you specialise in, your town and address, and upload a cover and up to 6 photos (if you don’t add any, we use the ones
            from your Network showcase). Travellers find you under <strong>Agencies</strong> in their app, even before creating a
            trip: they search by country (specialist agencies first) and by town. They can ask you for a quote with just the idea
            (country, period, people and budget) or send you an itinerary they’ve put together themselves. The request can be{" "}
            <strong>exclusive for 7 days</strong>: during that time no other agency receives it for the same destination; without
            exclusivity it goes to at most 3 agencies. In <strong>Clients → New requests</strong> you see “Exclusive to you
            until…” or “Also sent to N other agencies” (never which ones), and you get a notification. If there’s an itinerary, a
            copy is already among your trips.
          </>
        ),
      },
    ],
  },
  {
    id: "community",
    title: "18. Community",
    intro: "A space for exchanging views with other agencies.",
    steps: [
      {
        id: "community-uso",
        title: "Groups, questions and reviews",
        body: (
          <>
            From the <strong>Community</strong> menu you can post questions, supplier reviews and chat messages, join open or
            invite-only groups and create your own. Content is visible to other registered professionals, not to clients.
          </>
        ),
      },
    ],
  },
  {
    id: "rete",
    title: "19. Partner: the professional network",
    intro:
      "A directory of verified agencies, tour operators, local agencies and suppliers (transport, boats, food and wine, nature and sport, culture and crafts, guides, accommodation, photography and assistance), to find who you need in every country. From the software you get there via Community → Partner.",
    steps: [
      {
        id: "rete-profilo",
        title: "Your profile",
        body: (
          <>
            From the <strong>Partner → My profile</strong> menu you fill in your business details (VAT number, registered
            address, the licences and insurance required for your type of business) and choose countries, languages and
            specialities. Our team checks them: once your profile is <strong>verified</strong> you appear in the directory. Email,
            phone and tax details aren’t public. In <strong>Settings → Type of business</strong> you choose whether you’re an
            agency, a tour operator or a local agency.
          </>
        ),
      },
      {
        id: "rete-fornitori",
        title: "For suppliers (guides, drivers, accommodation…): Home and Diary",
        body: (
          <>
            Suppliers choose their <strong>category</strong> when they sign up: <strong>Transport</strong> (transfers, chauffeur
            service, coaches, car, motorbike and bike hire), <strong>Boats and sea</strong>, <strong>Food and wine</strong>{" "}
            (wineries, truffles, cooking classes, private chefs…), <strong>Nature and sport</strong>,{" "}
            <strong>Culture and crafts</strong> (workshops, hands-on classes), <strong>Guides and tour leaders</strong> (including
            interpreters), <strong>Where to stay and eat</strong> (accommodation, restaurants for groups, wine bars) and{" "}
            <strong>Photography and traveller assistance</strong> (photographers, airport assistance). Within each category they
            choose the exact service, and the form only shows the relevant questions. On the public profile, the{" "}
            <strong>“At a glance”</strong> section shows capacity, season, difficulty, diets and the like; licences, policies and
            authorisations remain private. Changing these descriptive details doesn’t send the profile back for verification;
            changing licences, insurance or category does. People searching can type just “truffles Piedmont” or “boat
            Sardinia”. In service orders: for suppliers working with food (wineries, cooking classes, chefs, restaurants) the
            order always asks for <strong>allergies and intolerances</strong> (or “none”), which the supplier sees highlighted on
            their Home page, day sheet and calendar; they can be updated without a new confirmation and the supplier is notified.
            The <strong>price</strong> can be set <strong>per person</strong> (the total follows the number of people),{" "}
            <strong>per group</strong> or otherwise; if the supplier has set a minimum or maximum number of people, or the months
            they work, you get a warning when the order goes beyond them or falls out of season (you can still send it). For{" "}
            <strong>boats</strong> (hire, charter, trips) the order has a <strong>charter sheet</strong>: boarding and landing
            ports and times, boat, crew, fuel (included, pay as you go or full to full), what’s included and excluded, route,{" "}
            <strong>deposit</strong> (percentage and due date), balance and <strong>security deposit</strong>. The supplier’s
            profile suggests them (usual deposit, security deposit and fuel) and both parties fill them in together; if anything
            changes after confirmation, the order must be reconfirmed. The supplier records when they received the deposit and
            security deposit and when they returned it: these are reminders, the money doesn’t go through Grand Route.{" "}
            <strong>In case of bad weather</strong> the order states what was agreed (it’s part of the agreement: if it changes it
            must be reconfirmed) and the supplier can send a “bad weather” alert as early as the day before. <br />
            Suppliers go straight to their <strong>Home</strong> page: at the top, things to do (requests to confirm, services to
            invoice, overdue invoices, messages), then the services for <strong>today</strong> and the{" "}
            <strong>next 7 days</strong>, with big buttons for phones: <strong>Confirm</strong>, <strong>Call</strong> (the
            agency), <strong>Map</strong> (opens the place in Google Maps) and <strong>Messages</strong> (the order’s
            conversation). Below is a list of what the showcase is missing to be chosen more often. The <strong>Diary</strong>{" "}
            shows services by week (scroll through) or by month (tap a day to open it). On phones the bottom bar has Home, Diary,
            Mail, Services and Profile.
          </>
        ),
      },
      {
        id: "rete-riconferme",
        title: "Reconfirm with your clients the evening before",
        body: (
          <>
            Reconfirmation <strong>from the agency to the supplier</strong> is done in <strong>Operations</strong>. This one goes{" "}
            <strong>from the supplier to agencies and tour operators</strong>: every day after 4pm, for each agency that hasn’t yet
            reconfirmed tomorrow’s services (on Fridays and Saturdays, up to Monday), <strong>a single combined email</strong> is
            prepared with all its services, by day and in time order, already written in your name. In{" "}
            <strong>Diary → Reconfirm with your clients the evening before → Change</strong> you choose how:{" "}
            <strong>Automatic</strong> (it goes out by itself, one per agency per day), <strong>I’ll review it</strong> (we let you
            know and the email waits in the Diary: you read it, edit it and press “Send now”) or <strong>Off</strong>. You can{" "}
            <strong>customise the opening, closing and subject</strong> (with {"{agenzia}"}, {"{fornitore}"}, {"{quando}"}) and see
            the preview straight away. Replies come to you. It isn’t sent if the agency has written to you in Mail today, or if
            you’ve pressed <strong>“Reconfirmation received”</strong> on the service (useful when they reconfirm by WhatsApp or
            phone). Grand Route can’t see reconfirmations that arrive from outside (WhatsApp, phone, other emails): this is
            deliberate, to bring conversations into the site. If you use other channels, change the service status yourself:
            “Reconfirmation received”, and “Remove” to undo it. On free plans the exact time may slip within the hour (roughly
            between 4pm and 5pm).
          </>
        ),
      },
      {
        id: "rete-calendario",
        title: "Calendar and commitments",
        body: (
          <>
            The <strong>Diary</strong> is your calendar inside Grand Route: <strong>Week</strong> (scroll through) and{" "}
            <strong>Month</strong>, with confirmed services and those to confirm. Below it you’ll find{" "}
            <strong>Your commitments</strong>: with “Add” you mark the days you’re <strong>unavailable</strong> (holidays, other
            work: striped in the month view) or a <strong>note</strong>. They’re private and only you can see them. With the{" "}
            <strong>“Show my availability to partners”</strong> switch (off by default), agencies and professionals you have an{" "}
            <strong>active collaboration</strong> with see your unavailable days on your profile and, when they order a service
            from you, get a warning if they pick a date when you’re away. You can also show days already taken by other services,
            without details. They never see reasons, notes, clients or places. At the bottom of the Diary,{" "}
            <strong>“Calendar on your phone”</strong> gives you a secret address to add once to Google Calendar, Apple Calendar or
            Outlook: new, moved or cancelled services appear by themselves. <strong>Day sheet</strong>: from Home and the Diary you
            open the page with everything you need for the day (times, meeting points, clients, phone numbers, notes), with the{" "}
            <strong>Print / Save as PDF</strong> button so you have it offline too. On the day of the service you can use{" "}
            <strong>“Alert the agency”</strong> (“I’m here”, “I’m running late by… minutes”, “I can’t find the client”, “vehicle
            problem”): the alert reaches the agency’s phone and stays in the service conversation. When the service is over,
            press <strong>“Service done”</strong>: the agency sees it and the service is ready to invoice (you can undo it until
            it’s on an invoice). <strong>Documents and expiry dates</strong> (from Home): record the expiry dates of your driving
            licence, insurance, licences, vehicle inspection and certificates (just name, date and a note: no copies of documents
            are uploaded). They’re private and only a personal reminder: Grand Route doesn’t check or certify documents. You get a
            phone notification and an email 30 days before, 7 days before and on the expiry date; when you renew, just change the
            date. On Home, <strong>“Put Grand Route on your phone”</strong> explains how to install the app (an icon on your Home
            screen) and turn on notifications; on iPhone, notifications work after installation.
          </>
        ),
      },
      {
        id: "rete-statistiche",
        title: "Statistics",
        body: (
          <>
            In <strong>Statistics</strong> you choose the period (this month, last 3 months, this year, last 12 months) and see:
            services carried out, <strong>turnover</strong> (excluding VAT) and comparison with the previous period, money
            received and still to receive, how many days agencies take to pay, the month-by-month chart, how many requests you
            receive, how many you accept and how quickly you reply, the agencies that give you the most work and how many times
            your showcase has been viewed. Views don’t show who it was.
          </>
        ),
      },
      {
        id: "rete-cerca",
        title: "Searching and getting in touch",
        body: (
          <>
            In <strong>Partner → Find</strong> type what you’re looking for as you’d say it (“guide Kyoto”, “transfer Sicily”,
            “hotel Morocco”): country and type of business are recognised automatically and the list updates as you type. You
            can also choose country and business type from the two menus. Open a profile to read the introduction and write a
            request: the recipient sees your name and contact details and replies to you directly. Requests received and sent
            are in <strong>Partner → Requests</strong>.
          </>
        ),
      },
      {
        id: "rete-vetrina",
        title: "Your showcase: photos and price lists",
        body: (
          <>
            In <strong>Partner → My profile</strong>, above your business details, you customise how others see you:{" "}
            <strong>cover</strong> (already visible in the search results), <strong>logo</strong>, tagline, profile colour, up
            to 8 photos in the gallery and <strong>price lists</strong> (PDF, Excel or images). For each document you choose
            whether every Grand Route professional can open it or only your partners. Without a cover, the directory shows you
            as before.
          </>
        ),
      },
      {
        id: "rete-collaborazioni",
        title: "Proposing a collaboration",
        body: (
          <>
            On a professional’s profile press <strong>Propose a collaboration</strong>. When they accept, both businesses’ details
            (name, contacts, VAT number, address, countries) are saved automatically in each other’s address books: you’ll find
            them under <strong>Contacts → Suppliers</strong>. Proposals you receive are accepted or declined in{" "}
            <strong>Partner → Requests</strong>. You need to have filled in your own profile.
          </>
        ),
      },
      {
        id: "rete-ordini",
        title: "Supplier orders and jobs",
        body: (
          <>
            You work with a partner through <strong>service orders</strong>. The agency orders from{" "}
            <strong>Contacts → Supplier orders &amp; invoices</strong> or straight from the trip (Services and suppliers → “Order
            from a partner”); the supplier can also record a job themselves. The other party confirms, and every change of date,
            price or conditions must be reconfirmed. On the <strong>day after the date</strong> the service is marked as done
            automatically. It can be cancelled up to the day of the service: free of charge until the stated deadline, then with
            the agreed cancellation fee. Waiting time, expenses paid in advance or discounts are added as{" "}
            <strong>changes</strong>: whoever pays has 3 days to dispute them, after which they count as accepted. When the
            invoice arrives, one tap copies the amount into the cost of the trip’s service. If you’ve already written the request
            email, in the new order press <strong>“Paste the email”</strong>: date, time, people, route (pickup / drop-off), rate
            and lead name fill in by themselves (without AI); you check and send.
          </>
        ),
      },
      {
        id: "rete-fatture",
        title: "Pre-filled invoices for suppliers",
        body: (
          <>
            In <strong>Partner → Services</strong> the supplier finds the services carried out, grouped by client: they tick them
            and press <strong>Prepare the invoice</strong>. The draft fills itself in with both parties’ details, the service and
            change lines, VAT, withholding tax and stamp duty according to the <strong>Billing settings</strong> (set up once). It
            can be adjusted, then issued: the client sees it straight away, linked to the orders. To make it legally valid in
            Italy, download the XML file and upload it to the Revenue Agency’s “Fatture e Corrispettivi” portal or to your own
            software. From the invoices you can also download the list for your accountant (CSV). To correct an issued invoice
            there’s the <strong>credit note</strong>: full (it cancels the invoice and the services go back to being invoiceable)
            or partial (e.g. a price difference: the client only pays the rest). Overdue invoices are{" "}
            <strong>chased automatically</strong> 1, 7, 15 and 30 days after the due date (this can be switched off in the
            settings) and there’s a “Send a reminder now” button. Grand Route doesn’t send invoices to the SDI and doesn’t
            replace your accountant.
          </>
        ),
      },
      {
        id: "rete-posta",
        title: "Mail with partners",
        body: (
          <>
            <strong>Mail</strong> (in the software it’s only under <strong>Messages → Partner mail</strong>; suppliers — guides,
            drivers, accommodation… — who don’t have the software find it in the Partner area menu) works like email, but entirely
            inside Grand Route: you write to one or more partners you collaborate with, with subject, text and{" "}
            <strong>attachments</strong> (up to 20 files of 25 MB, drag and drop too). The folders are{" "}
            <strong>Inbox, Service requests, Sent, Starred, Archived and All</strong>; search covers subject, text, attachment
            names and partners. As in Outlook, the <strong>reply is written at the top</strong> (the box grows as you type and
            the draft is saved if you change page) and the conversation is underneath, newest message first; in long ones the
            messages in between open with “Show earlier messages”. You can reply, <strong>forward</strong> (attachments too), mark
            as unread, star, archive and add a partner to the conversation. Every <strong>service order has its own
            conversation</strong>: the request goes out already written in your usual email format (SERVICE REQUEST – date – name
            × pax) and confirmations, changes, invoices and reminders appear as history lines, with the order card at the top to
            confirm with one tap. New messages trigger a phone notification and, at most every 10 minutes per conversation, an
            email alert. <strong>Zefiro is optional</strong>: “Ask Zefiro” finds conversations from a question (“the Deluca
            transfer confirmation”), and inside a conversation it can summarise it or draft a reply (these cost a few cents from
            the AI counter). For now you can only write to partners registered on Grand Route.
          </>
        ),
      },
      {
        id: "team-posta",
        title: "Team: who handles mail, extensions and routing",
        body: (
          <>
            With a <strong>company account</strong> every conversation has someone handling it (“Handled by”): whoever writes
            first, whoever handles the trip (for service requests) or, if nobody, <strong>General mail</strong>, which owners
            see. Owners see all mail, except conversations another owner makes <strong>private</strong>; other colleagues only
            see the ones they handle. From inside the conversation you can <strong>take it on</strong>,{" "}
            <strong>pass it to a colleague or a department</strong> with an internal note (the partner doesn’t see it) or put it
            back in general mail. Read status, starred and archive are personal. In{" "}
            <strong>Account → Team &amp; departments → Departments &amp; routing</strong> everyone sets their role, <strong>department</strong> (Management,
            Booking, Operations, Accounts), extension number and whether they’re <strong>contactable by partners</strong>: anyone
            writing to the agency can choose a person or department instead of writing to everyone. During holidays you name a{" "}
            <strong>stand-in</strong>: new conversations and alerts go to them, and they also see the open conversations of the
            person they’re covering. Owners decide the <strong>Routing</strong>: who receives supplier{" "}
            <strong>reconfirmations</strong> (each person for their own bookings, or one person only; with a copy to whoever
            handles the booking or the person assigned), new service requests, invoices and general messages.
          </>
        ),
      },
      {
        id: "giro-zefiro",
        title: "Zefiro’s guided tour",
        body: (
          <>
            When you sign up, <strong>Zefiro takes you on a tour of the software</strong>: it appears large, dims everything
            except the part it’s talking about, points at the buttons with a little hand and moves from one stop to the next. Some
            stops are interactive: with “Fill it in for me” it writes <strong>sample data</strong> (a client and a trip labelled
            “sample”) and you press the real buttons to create them. At the end you can <strong>delete the samples</strong> with
            one click or keep them to practise; your real data is never touched. You can <strong>skip the tour</strong> whenever
            you like with “Skip the tutorial”, and you can drag Zefiro wherever you prefer: once the tour is over it stays small
            right there. To take it again: <strong>Account → Take the tour with Zefiro again</strong>.
          </>
        ),
      },
      {
        id: "verifica-due-passaggi",
        title: "Security: two-step verification",
        body: (
          <>
            In <strong>Account → Security &amp; sign-in</strong> you can turn on <strong>two-step verification</strong>: as well
            as your password, signing in requires a 6-digit code generated by an authenticator app on your phone (Google
            Authenticator, Microsoft Authenticator, 1Password, Authy). Scan the QR code, type the first code and you’re done. From
            then on, after your password, Grand Route asks for the code. We recommend registering <strong>two devices</strong>{" "}
            (for example phone and tablet): if you lose your phone, you can still sign in with the other one. If you no longer
            have any device, write to privacy@grandroute.it: once we’ve checked it’s you, we remove the second step from the
            account. It’s optional, but we recommend it for every agency because it protects client data (passports, contacts):
            before launch it will become compulsory for agencies.
          </>
        ),
      },
      {
        id: "cambia-email",
        title: "Changing your sign-in email",
        body: (
          <>
            In <strong>Account → Security &amp; sign-in → Sign-in email</strong> press <strong>“Change email”</strong> and type the
            new address. Two emails are sent, one to the new address and one to your current address: open the link in{" "}
            <strong>both</strong>. Only then does the change take effect, so nobody can take your account from you. Your password
            stays the same. It’s also the address that clients, suppliers and colleagues see: it’s best to use the agency’s, not
            your personal one.
          </>
        ),
      },
      {
        id: "elimina-account",
        title: "Deleting your account",
        body: (
          <>
            Go to <strong>Account → Security &amp; sign-in → Delete my account</strong> (type DELETE to confirm). For
            professionals it’s a <strong>request</strong>, which you can cancel: the Grand Route team completes it within 30
            days. Clients, trips, suppliers and documents are deleted; orders, invoices and messages with partners remain, under
            the name “Deleted account”, because your partners need them too. For clients and travellers deletion is immediate.
          </>
        ),
      },
      {
        id: "chiedi-zefiro",
        title: "Not sure? Ask Zefiro (or the team)",
        body: (
          <>
            Every stop of the tour has <strong>“Not sure? Ask Zefiro”</strong>, and you’ll find the same by clicking Zefiro on any
            page (<strong>“How does… work?”</strong>). Type the question as you’d say it: Zefiro answers straight away by reading
            this guide and the answers the team has already given. If it doesn’t know, or the answer isn’t enough (“Not enough:
            ask the team”), the question goes to the <strong>Grand Route team</strong>, who will reply: you get an alert and the
            answer stays in <strong>Account → My questions</strong>. From Zefiro and from the same page you can also send{" "}
            <strong>an idea or tell us what’s missing</strong>: we read them all and they help us improve the site.
          </>
        ),
      },
      {
        id: "team-zefiro",
        title: "Team: Zefiro, shared budget and alerts",
        body: (
          <>
            <strong>Zefiro’s briefing</strong> on Home has a <strong>My trips / All</strong> switch: with “My trips” it only looks
            at the trips you handle (the default for colleagues; “All” for owners). <strong>Zefiro’s daily budget belongs to the
            agency</strong>: everyone’s usage adds up, and in Settings, under “Zefiro usage”, owners can see who has used how
            much; the limits on requests per hour and per day stay per person. The{" "}
            <strong>“the trip leaves in 3 days” alert</strong> goes to the phone of whoever handles the trip (or their stand-in
            during holidays), and to the owners if nobody handles it. In the chat with the client, colleagues’ messages appear
            with their name, and yours with “You”.
          </>
        ),
      },
      {
        id: "team-registro",
        title: "Team: change log",
        body: (
          <>
            With a company account the site keeps a <strong>change log</strong>: who changed what and when on trips, activities,
            services, payments, documents, clients, suppliers, operations and team roles. Owners read it in{" "}
            <strong>Account → Team &amp; departments → Change log</strong>, with filters by person, type and period. Inside each trip, the{" "}
            <strong>Change history</strong> section shows that trip’s history to all colleagues: useful when, in an emergency,
            someone corrects another person’s work. Repeated changes to the same item within 10 minutes become a single line, and
            activities added one after another (for example from an itinerary created with Zefiro) are grouped. For{" "}
            <strong>clients’ personal data</strong> and supplier contacts, only the field that changed is recorded, never the
            value (no passport numbers in the log). Changes are kept for 12 months; the log starts from when the agency begins
            working as a team.
          </>
        ),
      },
      {
        id: "rete-valutazioni",
        title: "Anonymous ratings",
        body: (
          <>
            You can give a <strong>positive or negative</strong> rating, with no text and no name: nobody, not even the person
            rated, can see who voted, and totals appear from the third vote. You can’t rate people in your own line of work (an
            agency doesn’t rate agencies, a guide doesn’t rate guides).
          </>
        ),
      },
    ],
  },
];
