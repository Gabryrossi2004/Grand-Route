import Link from "next/link";

// Traduzione inglese di cortesia: vale il testo italiano (testo.it.tsx). Quando cambia quello, aggiornare anche questa.
const H = "mb-1 font-semibold text-slate-800";
const LINK = "font-medium text-gr-primary hover:underline";
const Mail = () => (
  <a href="mailto:privacy@grandroute.it" className={LINK}>
    privacy@grandroute.it
  </a>
);

export default function PrivacyEn() {
  return (
    <div className="flex flex-col gap-5 text-sm leading-relaxed text-slate-600">
      <section>
        <h2 className={H}>1. Data controller</h2>
        <p>
          The controller of the data collected through the Grand Route platform (the “Service”) is Gabriele Rossi. For any request concerning the processing of
          personal data you can write to <Mail />.
        </p>
      </section>

      <section>
        <h2 className={H}>2. What Grand Route is</h2>
        <p>
          Grand Route is a management platform that lets travel agencies and independent organisers (“Agency Users”) create travel itineraries and share them with
          their own clients (“Clients”), who can view them through a dedicated area or a public link.
        </p>
      </section>

      <section>
        <h2 className={H}>3. Data collected and purposes</h2>
        <p className="mb-2">We collect and process the following categories of data:</p>
        <ul className="ml-4 list-disc space-y-1">
          <li>
            <strong>Account data:</strong> first name, last name, email address and password (stored in encrypted form), needed to create and manage the account
            and to sign in.
          </li>
          <li>
            <strong>Agency profile data:</strong> agency name, logo, brand colour and custom terms and conditions, entered voluntarily by the Agency User to
            personalise the itineraries shared with their Clients.
          </li>
          <li>
            <strong>Trip and itinerary data:</strong> destinations, dates, activities, travel documents, photos and notes entered by the Agency User to build a
            Client’s itinerary.
          </li>
          <li>
            <strong>Clients’ personal details</strong>, entered by the Agency User to manage the trip: date and place of birth, nationality, tax code, home
            address, number and expiry date of identity documents (identity card, passport). Because of their sensitive nature, these data are stored{" "}
            <strong>encrypted</strong> in our database (AES-256 encryption) and can never be read in plain text by anyone who gains direct access to the storage
            systems.
          </li>
          <li>
            <strong>Community content:</strong> reviews, questions, messages, comments, votes, likes and photos that professionals post in groups, together with
            the agency name and logo shown as the author, and reports sent to group managers. The content of open groups is visible to all registered
            professionals; that of private groups only to their members. It is not visible to Clients or to the public. Please do not include Clients’ personal
            data in it.
          </li>
          <li>
            <strong>Preferences and notifications:</strong> your device’s notification subscription and delivery preferences (trip reminders, Community, automatic
            messages to Clients), which can be turned off at any time.
          </li>
          <li>
            <strong>Zefiro’s archive and suppliers:</strong> frequently asked questions written by the agency, general answers already given by the assistant
            (without data of individual clients), the supplier address book and customised country pages; the agency can edit and delete them.
          </li>
          <li>
            <strong>Supplier reconfirmations:</strong> when the agency sends a reconfirmation from the site, we keep the supplier’s address, the services requested
            and the text of their reply (not the attachments), which only the agency can see and of which it receives a copy by email. An automatic check, without
            artificial intelligence, marks the service as reconfirmed when the reply is a clear confirmation. Requests and replies are deleted after 12 months.
          </li>
          <li>
            <strong>Questions and ideas about how the site works:</strong> the questions you ask Zefiro about how Grand Route works and the ideas you send us, with
            your name, the page you are writing from and the date. The Grand Route team reads them to reply to you and to understand what to improve; the reply
            reaches you by email, with a notification and in “My questions”. A reply may become one of those Zefiro gives to everyone, written in general terms
            and without your data.
          </li>
          <li>
            <strong>Zefiro learning from professionals:</strong> for each person it remembers how they ask for things, the lists they often ask for and the
            greeting and closing of their emails, without names, numbers or addresses. Sentences it does not understand reach Grand Route with common words only,
            without saying who wrote them, so that we can teach them to it: this part is active after a notice. Both can be turned off at any time under “Colours
            and your workspace”, where what it has learned can also be deleted.
          </li>
          <li>
            <strong>Private travellers and requests to agencies:</strong> people who use Grand Route without an agency save in their own account their trips,
            packing list, the people and expenses of the trip, photos and diary. Only they can see these data. If they choose to send a trip to an agency in the
            list, by ticking the consent box, the agency receives their name, the contact details given and a copy of the itinerary (not expenses, packing list,
            photos or diary): from then on the agency processes them as controller. The link for sharing a trip shows only the programme and can be turned off at
            any time.
          </li>
          <li>
            <strong>Technical data:</strong> IP address, access logs and application errors, collected automatically to keep the Service secure and stable. We use
            only technical cookies: those for the sign-in session, the one for the language and, in the client area, one that remembers for a year the email of
            anyone who has already signed up from that device, so as to offer them the sign-in page straight away. It can be deleted with “Create your account” on
            the entry page or from the browser settings.
          </li>
        </ul>
      </section>

      <section>
        <h2 className={H}>4. Legal basis for processing</h2>
        <p>
          Processing is based on the performance of the contract for the use of the Service (Art. 6.1.b GDPR) for account and profile data, and on the Controller’s
          legitimate interest in keeping the Service secure and working for technical data and in improving Zefiro with the sentences it does not understand, to which
          you can object by turning the feature off. Clients’ personal details are processed by the Agency User as an
          independent data controller in relation to their Clients (see section 8 of the{" "}
          <Link href="/termini" className={LINK}>
            Terms of Service
          </Link>
          ); for those data Grand Route acts as a data processor under Art. 28 GDPR, doing no more than supplying the necessary technical infrastructure.
        </p>
      </section>

      <section>
        <h2 className={H}>5. Data retention</h2>
        <p>
          Data are kept for as long as the account exists and, if it is closed, for the time needed to meet legal obligations or to establish or defend legal
          claims, and in any case for no longer than 10 years, unless earlier deletion is requested. Content posted in the Community can be deleted by its author at
          any time; the content of a group is deleted together with the group, while the posts of a closed account are deleted with the account.
        </p>
      </section>

      <section>
        <h2 className={H}>6. Third parties that process the data</h2>
        <p className="mb-2">To run the Service we rely on the following providers, which process data on our behalf as data processors:</p>
        <ul className="ml-4 list-disc space-y-1">
          <li>
            <strong>Supabase</strong> — hosting of the database and files (documents, photos, logos).
          </li>
          <li>
            <strong>Vercel</strong> — hosting of the web application.
          </li>
          <li>
            <strong>Resend</strong> — sending of transactional emails (sign-up confirmation, password recovery) and, if the agency sends
            reconfirmations from the site, sending the requests to its suppliers and receiving their replies.
          </li>
          <li>
            <strong>Google (Gmail)</strong> — only if a professional links their own Gmail account: it receives the emails they write with Zefiro and choose to
            send. We ask Google only for permission to send and for the address of the account: we cannot read the mail. We keep the address and the encrypted
            link key until “Unlink” is pressed; the text of the emails is not kept. Our use of information received from Google APIs adheres to the{" "}
            <a href="https://developers.google.com/terms/api-services-user-data-policy" className={LINK}>
              Google API Services User Data Policy
            </a>
            , including the Limited Use requirements: we do not use it for advertising or to train AI, and we do not transfer it to third parties.
          </li>
          <li>
            <strong>Anthropic</strong> — processing of requests to the assistant Zefiro (for example itinerary texts, client requests and price lists that the
            agency chooses to submit, the questions clients ask Zefiro about their own trip and those about how the site works). When Zefiro is used, only the
            text needed for the request and the trip data the client can already see are sent for processing. If an agency asks Zefiro an open question from the
            “What would you like to do?” bar (the answers marked with a star), clients’ and suppliers’ names, phone numbers and email addresses and the trip data
            needed for the answer may also be sent; tax codes, documents, dates of birth and addresses are never sent. If it is asked to search the
            internet, only the question as written is sent; the question stays in the history of the person who asked it, visible only to them, for
            30 days or until they delete it. An approved answer stays, with its question and any corrections, in the agency’s memory until
            the agency removes it; when it is asked for again after more than 30 days, the question and the answer may be sent again to check that it
            still holds.
          </li>
          <li>
            <strong>OpenStreetMap (Overpass)</strong> — search for nearby places (pharmacies, cash machines, restaurants) when the client asks Zefiro for them. It
            receives only approximate coordinates (about 100 metres) and the type of place searched for: the client’s position is not saved.
          </li>
          <li>
            <strong>Wikimedia Commons</strong> — public photographs shown in country pages and, when the agency chooses them, in trip activities. It receives no
            user data other than the technical data of a normal visit.
          </li>
          <li>
            <strong>Unsplash</strong> — photographs for trip activities suggested by Zefiro to the agency. To search for them it receives only the names of places
            (for example “Petra” or “Colosseum”), no personal data; the photos are shown directly from Unsplash’s servers, which therefore receive the technical
            data of a normal visit (such as the IP address).
          </li>
          <li>
            <strong>NASA GIBS</strong> — satellite images for the route map. It receives only the technical data of a normal visit.
          </li>
          <li>
            <strong>Open-Meteo</strong> — weather forecasts in the client area. It receives only the name of the destination, no personal data.
          </li>
          <li>
            <strong>Browser notification services</strong> — deliver push notifications to the devices of people who have turned them on (the content is limited to
            the text of the notification).
          </li>
          <li>
            <strong>Sentry</strong> — technical monitoring of application errors, to keep the Service stable.
          </li>
        </ul>
      </section>

      <section>
        <h2 className={H}>7. Security measures</h2>
        <p>
          We adopt suitable technical and organisational measures to protect the data, including: encryption of Clients’ sensitive data in the database, encryption
          of communications (HTTPS/TLS), access control based on authentication and row-level authorisation (Row Level Security), HTTP security headers and
          monitoring of application errors.
        </p>
      </section>

      <section id="elimina-account" className="scroll-mt-6">
        <h2 className={H}>8. Your rights</h2>
        <p>
          You can exercise the rights set out in Arts. 15-22 GDPR at any time: access, rectification, erasure, restriction, portability and objection to processing,
          by writing to <Mail />. You can delete your account at any time from the site or the app, under “Security and sign-in” → “Delete account” (also from
          the Grand Route and Grand Route Pro apps), or ask for it by writing to privacy@grandroute.it from the account’s email address: for clients and travellers
          deletion is immediate; for professionals it takes place within 30 days, keeping only orders and invoices with partners, made anonymous, to meet legal
          obligations. You can also lodge a complaint with the Italian data protection authority, the Garante per la protezione dei dati personali (
          <a href="https://www.garanteprivacy.it" target="_blank" rel="noopener noreferrer" className={LINK}>
            www.garanteprivacy.it
          </a>
          ).
        </p>
      </section>

      <section>
        <h2 className={H}>9. Minors</h2>
        <p>
          The Service is not intended for people under 16 to create an account. Any data of minors included in itineraries (e.g. children travelling with their
          family) are entered and managed under the responsibility of the Agency User and, where applicable, with the consent of the person with parental
          responsibility.
        </p>
      </section>

      <section>
        <h2 className={H}>10. Changes to this policy</h2>
        <p>
          This policy may be updated over time. In the event of substantial changes, Users will be informed through the Service or by email.
        </p>
      </section>

      <section>
        <h2 className={H}>11. Professional tourism network</h2>
        <p>
          People who join the Network provide their business details (name, VAT number or equivalent, address, phone number, licences and insurance) in order to be
          verified, invoiced and, after verification, listed in the directory. The directory shows only the business name, city and country, presentation, countries,
          languages and specialities, never the email address, phone number or tax details; contact details are visible only to people who receive a contact request
          from that person. Ratings are anonymous: we store who voted only to prevent double votes and do not show it to anyone, not even the person rated. For the
          professional’s statistics we count how many people have viewed their profile (once a day each, without showing who). For the reconfirmation reminder, if
          the supplier chooses it, we send the agency an email with the next day’s services on the supplier’s behalf. Entries in the calendar (unavailable days and
          notes) are private and seen only by the person who wrote them; if the supplier so chooses, only the unavailable days (and, if they wish, those already
          booked) are visible to partners with an active partnership, without reasons, notes, clients or places. The profile can be hidden at any time and is
          deleted when the account is closed. The legal basis is the performance of the registration contract (Art. 6.1.b GDPR).
        </p>
      </section>
    </div>
  );
}
