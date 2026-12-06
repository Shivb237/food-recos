/** Plain-language pages for people who want to know who is behind this and what happens to their data. */
export function About({ onBack }: { onBack: () => void }) {
  return (
    <article class="doc">
      <button class="back" type="button" onClick={onBack} aria-label="Back"><span aria-hidden="true">←</span></button>
      <h1>About Aaj Kya</h1>
      <p class="lead">Every home asks the same question every day: aaj kya order karein? Aaj Kya answers it with a few trusted picks, chosen by time of day, budget and how light you want to eat.</p>

      <h2>How the picks are made</h2>
      <p>People who know their neighbourhood choose the places. Each pick is tagged with the meals it suits, whether it is a lighter option, and what a vegetarian meal costs on the delivery menu (which is often different from dining out). Each place shows when we last checked that it delivers.</p>

      <h2>Curated by Shivang</h2>
      <p>The Manikonda, Hyderabad edition is curated by Shivang, a software engineer who orders a lot and got tired of choosing. More neighbourhoods and more curators are planned.</p>

      <h2>When something is wrong</h2>
      <p>Menus, hours and licences change. Every place has a "Something wrong with this place?" button. Reports are read by a person and wrong places are fixed or removed.</p>

      <h2>Not affiliated</h2>
      <p>Aaj Kya is an independent guide. It is not made by, endorsed by or affiliated with Swiggy, Zomato or Google. Order buttons open those apps and sites. Restaurant photos come from Google Maps contributors and, where shown, from Swiggy, and each photo carries its credit. Ratings are labelled with their source. Prices are from delivery menus as of October 2026 and may have changed.</p>

      <h2>Contact</h2>
      <p>Questions, corrections, a place to suggest, or a security or privacy concern: email shivangb237@gmail.com, or tell the person who shared this link with you.</p>
    </article>
  );
}

export function Privacy({ onBack }: { onBack: () => void }) {
  return (
    <article class="doc">
      <button class="back" type="button" onClick={onBack} aria-label="Back"><span aria-hidden="true">←</span></button>
      <h1>Privacy</h1>
      <p class="lead">There are no accounts and no ads. This is what is kept, in plain words.</p>

      <h2>What we keep</h2>
      <ul>
        <li><b>A random id on your phone.</b> It lets hearts and comments count once per person. We store only a short scrambled fingerprint of it, never the id itself.</li>
        <li><b>Your hearts, comments and reports</b> (the name you type with a comment, the text, the time).</li>
        <li><b>Saved places and recently viewed</b> stay on your device only.</li>
        <li><b>Visit counts</b> from the hosting provider's anonymous analytics, with no names.</li>
      </ul>

      <h2>If you connect Swiggy</h2>
      <p>This is optional and only for tracking your orders. Signing in happens on Swiggy's own page; we never see your phone number or OTP.</p>
      <ul>
        <li><b>What we keep:</b> an encrypted sign-in token for up to 30 days, tied to a random cookie on your phone. Nothing else from Swiggy is stored: no orders, addresses, names or phone numbers.</li>
        <li><b>What we read:</b> only your current order's status, when you open the tracker. We only read; we never place, change or cancel anything.</li>
        <li><b>Not used for anything else:</b> no analytics, advertising or model training on Swiggy data.</li>
        <li><b>To disconnect:</b> use "Disconnect" in the page footer. That deletes the token straight away.</li>
        <li>Powered by Swiggy. Aaj Kya is not affiliated with Swiggy.</li>
      </ul>

      <h2>What we do not do</h2>
      <ul>
        <li>No selling or sharing of data, no advertising, no tracking across other sites.</li>
        <li>We never ask for your phone number, address, payment details or location.</li>
      </ul>

      <h2>Your choices</h2>
      <p>You can delete your own comments from the comment itself. To remove anything else, ask the person who shared this link and it will be deleted. Clearing your browser data removes the id on your phone.</p>
    </article>
  );
}
