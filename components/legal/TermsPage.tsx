import { ContactLink, LegalList, LegalPage, LegalSection as Section } from "@/components/legal/LegalPage";

/*
 * Terms of use: the plain rules for the public site and the member portal.
 * Update UPDATED whenever the text changes.
 */

const UPDATED = "13 December 2026";

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of use"
      intro="The simple rules for using the Kaziranga House website and member portal."
      updated={UPDATED}
      other={{ href: "/privacy", label: "Privacy policy" }}
    >
      <Section id="about" title="About this site">
        <p>
          This website and its member portal are run by the Kaziranga House team, students of the IIT Madras BS degree,
          for the members of Kaziranga House. It is separate from the official IIT Madras websites. By using the site,
          you agree to these terms.
        </p>
      </Section>

      <Section id="who" title="Who can use it">
        <p>
          Anyone can read the public pages. The member portal is for members of Kaziranga House, who sign in with their
          IIT Madras study Google account. Access ends if you leave the house, and the house can close an account that
          breaks these terms.
        </p>
      </Section>

      <Section id="fair-use" title="Using the portal fairly">
        <LegalList
          items={[
            "Give true details when you sign up and register for events.",
            "Use only your own account, and don't try to get into anyone else's or into parts of the portal you haven't been given.",
            "Use other members' details only for house work, such as running an event, and never share them outside the house.",
            "Be respectful in everything you submit, post or send.",
            "Don't upload anything unlawful or harmful, or anything you don't have the right to share.",
            "Don't disrupt the site, for example with spam, automated scraping or attacks.",
          ]}
        />
      </Section>

      <Section id="your-content" title="What you submit">
        <p>
          Event entries, answers and anything else you submit stay yours. You allow the house to use them for the purpose
          you submitted them for, such as judging an event or showing entries and results. We may remove anything that
          breaks these terms.
        </p>
      </Section>

      <Section id="events" title="Events">
        <p>
          Event details can change, and an event may be moved or cancelled; we post updates on the portal. Results are
          decided by each event&apos;s organisers and judges.
        </p>
      </Section>

      <Section id="study" title="Study material and links">
        <p>
          Notes, sessions and links are shared to help, and we try to keep them right. For exam dates, grading and rules,
          always check the official IIT Madras sources. Links to other sites, such as YouTube, follow those sites&apos;
          own terms.
        </p>
      </Section>

      <Section id="no-guarantee" title="No guarantees">
        <p>
          The site is run by volunteers and is provided as it is. We may change, pause or remove features at any time.
          As far as the law allows, the house is not responsible for any loss that comes from using the site.
        </p>
      </Section>

      <Section id="changes" title="Changes to these terms">
        <p>
          If these terms change, we update the date at the top. Using the site after a change means you accept the new
          terms.
        </p>
      </Section>

      <Section id="contact" title="Contact">
        <p>
          Questions about these terms: write to the house web team at <ContactLink />.
        </p>
      </Section>
    </LegalPage>
  );
}
