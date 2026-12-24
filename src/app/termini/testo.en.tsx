import Link from "next/link";

// Traduzione inglese di cortesia: vale il testo italiano (testo.it.tsx). Quando cambia quello, aggiornare anche questa.
const H = "mb-1 font-semibold text-slate-800";
const LINK = "font-medium text-gr-primary hover:underline";
const Mail = () => (
  <a href="mailto:privacy@grandroute.it" className={LINK}>
    privacy@grandroute.it
  </a>
);

export default function TermsEn() {
  return (
    <div className="flex flex-col gap-5 text-sm leading-relaxed text-slate-600">
      <section>
        <p>
          These Terms of Service (the “Terms”) govern the use of the Grand Route platform (the “Service”), provided by Gabriele Rossi (the “Provider”). By
          signing up for or using the Service, the user (the “User”) accepts these Terms in full.
        </p>
      </section>

      <section>
        <h2 className={H}>1. Description of the Service</h2>
        <p>
          Grand Route is a management platform that lets travel agencies and independent organisers (“Agency Users”) create and manage travel itineraries and
          share them with their own clients (“Clients”) through a dedicated area or a public link. It also includes the Atlas (country pages and guides), the
          assistant Zefiro, notifications and the Community, which is reserved for travel professionals.
        </p>
      </section>

      <section>
        <h2 className={H}>2. Registration and account</h2>
        <p>
          To use the Service you need to create an account, providing truthful information and a suitable password. The User is responsible for keeping their
          credentials confidential and for all activity carried out through their account.
        </p>
      </section>

      <section>
        <h2 className={H}>3. Permitted use</h2>
        <p>
          The User agrees to use the Service in accordance with the law, not to upload content that is unlawful, offensive or in breach of third-party rights,
          and not to attempt to access the Service’s data or systems without authorisation.
        </p>
      </section>

      <section>
        <h2 className={H}>4. Content uploaded by the User</h2>
        <p>
          The Agency User remains the owner of the content they enter in the Service (itineraries, photos, documents, Client data) and warrants that they are
          entitled to use it. The Provider processes that content solely to provide the Service and claims no ownership of it.
        </p>
      </section>

      <section>
        <h2 className={H}>5. Availability of the Service</h2>
        <p>
          The Provider undertakes to keep the Service available and working, but does not guarantee that it will run without interruptions or errors. Temporary
          interruptions may occur for maintenance or due to force majeure, including those connected with the third-party providers the Service relies on
          (hosting, database, email delivery).
        </p>
      </section>

      <section>
        <h2 className={H}>6. Limitation of liability</h2>
        <p>
          To the fullest extent permitted by law, the Provider is not liable for indirect damages, loss of data or loss of profit arising from the use of, or
          inability to use, the Service. The Service is provided “as is”, without implied warranties of fitness for a particular purpose, unless otherwise
          provided by applicable consumer protection law.
        </p>
      </section>

      <section>
        <h2 className={H}>7. Suspension and termination of the account</h2>
        <p>
          The Provider may suspend or close an account in the event of a breach of these Terms or unlawful use of the Service. The User may close their account
          at any time by requesting the deletion of their data in writing to <Mail />.
        </p>
      </section>

      <section>
        <h2 className={H}>8. Responsibilities of the Agency User towards their Clients</h2>
        <p>
          When an Agency User enters personal data of their Clients in the Service (including personal details and identity documents), the Agency User acts as
          an independent data controller of that data in relation to their Clients, and is responsible for having an adequate legal basis for the processing (for
          example the Client’s consent or the performance of the travel contract) and for informing their Clients in accordance with applicable data protection
          law. In this context the Provider acts as a data processor under Art. 28 GDPR, supplying only the technical infrastructure. See the{" "}
          <Link href="/privacy" className={LINK}>
            Privacy Policy
          </Link>{" "}
          for further details.
        </p>
      </section>

      <section>
        <h2 className={H}>9. Country pages, guides and travel information</h2>
        <p>
          The country pages and guides in the Atlas (entry documents, visas, safety, health, climate, customs, prices, suppliers and similar) are for
          information only and are meant to support the agency’s work. They may contain errors or be out of date: entry, health and safety rules change often.
          The Agency User must check them against official sources (for example{" "}
          <a href="https://www.viaggiaresicuri.it" className={LINK}>
            viaggiaresicuri.it
          </a>
          , the website of the destination country’s authorities and the transport companies) before passing them on to Clients. The Provider is not liable for
          travel decisions, denied boarding, refused entry or other damage arising from the use of this information without checking it. The photographs in the
          country pages come from public archives (for example Wikimedia Commons) and remain subject to their respective licences and to the rights of their
          authors.
        </p>
      </section>

      <section>
        <h2 className={H}>10. The assistant Zefiro and AI-generated content</h2>
        <p>
          Zefiro answers partly from information already in the Service (the trip, country pages, the agency’s frequently asked questions) and, when that is not
          enough, through a third-party artificial intelligence service. The answers and itineraries it generates may be inaccurate or incomplete and do not
          replace professional advice: the Agency User reviews them and is responsible for them before sending them to Clients. General answers already given may
          be kept in the agency’s archive so that similar questions can be answered more quickly; the agency can correct or delete them at any time. Use of the
          AI may be subject to daily and budget limits.
        </p>
      </section>

      <section>
        <h2 className={H}>11. Shared links and notifications</h2>
        <p>
          The Agency User can create public links (for example a country page to send to a Client): anyone who has the link can see the shared content, which can
          be withdrawn at any time. The User is responsible for what they share. Notifications (trip reminders, automatic messages to Clients, Community) are
          sent only to people who have turned them on and can be turned off in the settings; automatic messages to Clients are active only if the agency enables
          them.
        </p>
      </section>

      <section id="community">
        <h2 className={H}>12. Community and user content</h2>
        <p className="mb-2">
          The Community is a space reserved for travel professionals (agencies and organisers), where they exchange reviews, questions and messages about products
          and suppliers. It is organised into <strong>open</strong> groups (listed for all professionals, who can join with one click) and{" "}
          <strong>private</strong> groups (by invitation from the group manager only). It is not accessible to Clients. By posting in the Community, the User
          agrees to follow these rules:
        </p>
        <ul className="ml-4 list-disc space-y-1">
          <li>
            write in a <strong>respectful and relevant</strong> way: insults, personal attacks, discrimination, threats, harassment and aggressive language are
            forbidden, including towards suppliers and colleagues;
          </li>
          <li>
            <strong>honest reviews</strong>: describe only real, first-hand experiences, with no reviews that are false, arranged, or written to harm or favour a
            competitor or a supplier; facts must be described as they are and kept distinct from opinions;
          </li>
          <li>
            <strong>no personal data of Clients</strong> (names, contact details, documents, recognisable photos, booking details) or of other people without
            their consent;
          </li>
          <li>
            no unsolicited advertising, spam, job offers or sale of unrelated services, and no content that is unlawful or infringes copyright or third-party
            rights;
          </li>
          <li>no content on political, religious or personal matters unrelated to travel work.</li>
        </ul>
        <p className="mt-2">
          <strong>Content and responsibility.</strong> The User is solely responsible for what they post and warrants that it is true and lawful; the opinions
          expressed are those of the individual users and not of the Provider, which does not check them in advance and does not guarantee the accuracy of
          reviews and advice. By posting, the User grants the Provider and the other members of the group a free, non-exclusive licence, limited to the operation
          of the Service, to show the content to its intended recipients; the content remains the User’s property and can be deleted by them at any time.
        </p>
        <p className="mt-2">
          <strong>Reports and moderation.</strong> Any member can report a post or a comment. The group manager (the person who created the group) can review
          reports and remove content and members from their own group; the Provider can remove content and suspend or close the account of anyone who breaks these
          rules, without notice in serious cases, and cooperate with the authorities when the law requires it. A group manager acts on a voluntary basis and is
          not an employee or representative of the Provider. To report unlawful content or ask for it to be removed you can also write to <Mail />. Closing a
          group deletes its content.
        </p>
      </section>

      <section>
        <h2 className={H}>13. Suppliers, reviews and business relationships</h2>
        <p>
          The Service lets users keep notes on suppliers and read colleagues’ reviews, but it does not act as an intermediary for, or guarantee, any purchase,
          booking or business relationship between users or with third parties. Every agreement is made and managed directly by the parties concerned, under their
          sole responsibility.
        </p>
      </section>

      <section>
        <h2 className={H}>14. Intellectual property</h2>
        <p>
          The Grand Route name, its logo and the software that makes up the Service belong to the Provider and may not be reproduced or used without
          authorisation, except as needed for normal use of the Service.
        </p>
      </section>

      <section>
        <h2 className={H}>15. Changes to the Terms</h2>
        <p>
          These Terms may be updated over time. In the event of substantial changes, Users will be informed through the Service or by email. Continuing to use the
          Service after a change means accepting the new Terms.
        </p>
      </section>

      <section>
        <h2 className={H}>16. Governing law</h2>
        <p>
          These Terms are governed by Italian law. Any dispute will fall under the jurisdiction of the courts of the Provider’s place of residence, unless
          mandatory consumer protection law provides otherwise.
        </p>
      </section>

      <section>
        <h2 className={H}>17. Contact</h2>
        <p>
          For any question about these Terms you can write to <Mail />.
        </p>
      </section>

      <section>
        <h2 className={H}>18. Private travellers and requests to agencies</h2>
        <p>
          The traveller area is a tool for organising your own trips: Grand Route does not sell trips, flights or tourist services and is not a party to the
          relationship between the traveller and the agencies. The itineraries offered by the library or written by the assistant are ideas to be checked before
          booking. If a traveller sends a trip to an agency in the list, every agreement, quote, booking and package travel protection concerns only the
          traveller and the agency, which is responsible for its own services. The agencies in the list decide for themselves whether to appear and how to
          present themselves. Some free features, such as itineraries with the assistant, have monthly limits that may change.
        </p>
      </section>

      <section>
        <h2 className={H}>19. Professional tourism network</h2>
        <p>
          The Network is a directory of tourism professionals (agencies, tour operators, local agencies, transport, boats, food and wine, nature and sport,
          culture and crafts, guides, accommodation, photographers, traveller assistance and other suppliers), reserved for people who run a business and declare
          it with truthful information: VAT number or equivalent, licences and insurance required for their business. Grand Route checks that the profile
          information is complete and consistent before publishing it, but does not verify licences, authorisations or insurance (which are declarations made by
          the professional), does not guarantee the quality of the services of the professionals listed and is not a party to their agreements: every contract,
          quote and payment concerns only the parties. Email addresses and phone numbers are not public: you write a request, and the person who receives it sees
          the contact details of the person who wrote it. Ratings are anonymous (positive or negative only, with no text), cannot be given by people in the same
          line of business as the person rated, and are shown as a total from the third vote onwards. Grand Route does not reveal who voted, and may remove
          abusive ratings and suspend profiles that contain false information or breach these Terms. Access may in future require a paid subscription: prices
          will be communicated beforehand.
        </p>
      </section>

      <section>
        <h2 className={H}>20. Partnerships, service orders and invoices between professionals</h2>
        <p>
          By accepting a partnership, the two professionals agree to exchange their business details (name, VAT number, registered office, contact details), which
          are saved in their respective address books. Partners can record service orders between them: any change to the date, price or conditions must be
          confirmed by the other party; the day after the service date the order is marked as completed; cancellation after the deadline carries the penalty
          stated in the order; price changes proposed by the supplier can be disputed within 3 days, after which they count as accepted. These are tools for
          keeping track of the agreements made between the parties, who remain solely responsible for the services and payments. Grand Route prepares a draft
          invoice from the information entered by the parties but does not issue invoices, does not send them to the Italian e-invoicing system (Sistema di
          Interscambio) and does not provide tax advice: whoever invoices remains responsible for the content, issue and transmission of the invoice. At the
          supplier’s request, Grand Route sends the client payment reminders for overdue invoices recorded on the platform; the supplier can turn them off at any
          time. The supplier can also turn on a reminder with which, the day before the services, Grand Route prepares and (in automatic mode) sends on their
          behalf a single reconfirmation email to the agency or tour operator, listing the agreed services; the text is chosen and can be edited by the supplier,
          who is responsible for the content of the messages sent on their behalf and can turn the reminder off at any time from the Diary. The email is simply
          an organisational tool and does not change the conditions of the order (the cancellation deadline and penalty remain as agreed). The supplier can choose
          to show their availability (days when they are unavailable and, if they wish, days already booked) only to partners with whom they have an active
          partnership; the information is indicative and does not bind the supplier, who can turn it off at any time.
        </p>
      </section>

      <section>
        <h2 className={H}>21. Mail between professionals</h2>
        <p>
          Mail lets partners with an active partnership exchange messages and files within Grand Route. Messages and attachments are visible only to the
          participants in the conversation; anyone added to a conversation also sees its earlier messages. Each user is responsible for what they write and attach
          (including travellers’ personal data, which should be shared only if needed for the service) and must not send unlawful content, unsolicited advertising
          or harmful files. Grand Route keeps messages for as long as the account is active, sends email alerts and notifications about new messages and, only at
          the user’s request, processes them with the assistant Zefiro to search, summarise or suggest a reply, within the limits set out in section 10. Messages
          linked to a service order form part of the order’s record.
        </p>
      </section>

      <section>
        <h2 className={H}>22. Service contracts, insurance and licences</h2>
        <p>
          The contract for a service ordered, booked or agreed through Grand Route is made exclusively between the supplier and the agency, tour operator or client
          requesting it. Grand Route is a provider of software tools: it is not a party to the contract, nor a seller, organiser, intermediary, agent, guarantor
          or jointly liable party; it does not set prices, conditions, penalties or times (which are stated by the parties) and is not liable for the performance,
          quality, safety or payment of the service. Every supplier and every professional is responsible for holding the licences, authorisations and insurance
          cover required by law and by the type of service (for themselves, their vehicles, staff, clients and passengers). Grand Route does not offer, arrange,
          verify or guarantee any insurance, is not an insured party, co-insured party or beneficiary of other parties’ policies, and is not a party to any
          insurance relationship. The information on licences, policies and authorisations entered in profiles consists of declarations made by the user: before
          entrusting a service to a supplier, the agency or the client must check it directly with the supplier (for example by asking for a copy of the policy).
          Charter sheets and reminders about advance payments and security deposits are tools for keeping track of the agreements made between the parties: Grand
          Route does not collect, hold or guarantee advance payments, deposits or other payments and is not a party to the charter contract. Anyone who uses Grand
          Route holds Grand Route harmless from third-party claims arising from services provided or received between professionals.
        </p>
      </section>
    </div>
  );
}
