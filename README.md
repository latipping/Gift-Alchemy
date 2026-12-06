# Gift Alchemy

Gift Alchemy is a local-first gift planner and card-based discovery app. Start with a person, shuffle a few inspiration decks, or add a present or greeting card directly.

## Open or install

The [Gift Alchemy GitHub Pages site](https://latipping.github.io/Gift-Alchemy/) publishes from the root of `main`. The release becomes available there after the development pull request is merged and Pages finishes building. On iPhone, open the site in Safari and use **Share → Add to Home Screen**. Open it online once to install the offline app shell.

## Use the app

- **People** creates profiles and named groups. Edit a profile and open **Use an address from Contacts** to pick an address where supported or import a shared contact card (.vcf). On iPhone, use Contacts → Share Contact and save the card to Files. The app reads the file locally and copies only the address you choose. Open **Deck progress** to see which decks each person has started or finished, and continue directly from the tracker. Dates can be entered as DD/MM or DD/MM/YYYY.
- **Discover** saves sorting progress per recipient, deck, mode and occasion. Quick shows the broad cards in each built-in deck. Intelligent keeps every applicable card and moves related cards forward as you answer. For custom decks, set a card’s optional parent to keep it out of the first Quick pass. Full uses deck order. The applicable and unanswered counts are shown separately. Choose **Review choices** to revisit answers.
- **Occasions** automatically offers plans for upcoming Christmas, birthdays and anniversaries. Open a plan and choose who to buy for to see who still needs a gift. You can also create other dated plans from Home, Presents or Calendar. Open a plan to add gifts with that occasion already selected and see them grouped by status. Add optional recipients to preselect them on new gifts. From Calendar or Home’s upcoming dates, choose an event to see its people, then choose a person to see their gifts at every status. Gifts linked to the event appear first.
- **Creative combinations** works without a profile or AI. Pick participating decks, lock or replace draws, and save a combination or turn it into a present idea.
- **Presents** keeps ideas in the recipient’s backlog. Use **Propose for occasion** when you’re ready, or choose an idea from the occasion plan. Once you mark it bought or made, it appears in gift history and stays linked to that occasion for delivery and gifting. Joint gifts use one record and one cost. **Yearly presents** lets you save regular Christmas, birthday or anniversary gifts. Add a reminder to that year’s plan when you’re ready, and pause it by editing the yearly present. **Greeting cards** is a separate checklist. Choose who needs a card, then mark it **Bought** and **Sent or given**. Add an occasion only if it helps identify the card.
- **Home** links to spending, calendar and decks. **Settings** contains backup and restore, CSV exports and optional AI configuration.

Use **Preview** in the card or calendar print settings to check the A4 pages. Then choose **Print** or **Download PDF**. On iPhone, open the downloaded PDF in Files and choose **Share → Print** if the in-app print dialog does not open. Print physical cards at actual size and use long-edge duplex when colour backs are included.

The redesigned decks have 234 cards. Quick uses the broad prompts, and Creative combinations generally draws specific shop-bought and homemade ideas. Existing custom cards stay in your decks. On a person’s profile, **Original deck answers** shows their earlier positive and tentative choices. The full original record stays in your backup.

Before changing browsers, changing site addresses or clearing website data, export a JSON backup. Keep backups private. They contain personal information. Data lives on the current browser and site origin and can be lost if browser storage is removed. The browser’s profile and device controls provide the access boundary. There is no cloud account or sync.

## AI providers

**Copy AI prompt** works without credentials and lets you review or edit the text before sending it to an external chat. After you save an OpenAI or Gemini API key, Settings loads available models in a dropdown. If the provider blocks model listing, you can still enter a model ID manually. Each provider’s key stays in this browser’s local site data across app restarts and is excluded from backups. Keys are stored without app-level encryption. Use **Clear API key** to remove the selected provider’s key or **Clear local data** to remove both keys and your records. Clearing the site’s browser data also removes the keys. Browser calls can fail if the provider blocks the request, the model is unavailable or quota is exhausted. Provider charges may apply. Use the copy workflow in those cases. A commercial deployment should route provider calls through a server with its own authentication and secret storage.

Direct requests show an editable preview. Profile observations and card notes are opt-in. Profiles are labelled by number, but gift, preference and free-text fields may still contain personal information. Review the preview before sending. Suggestions are estimates and the app does not perform live product research.

## Run and test locally

```sh
python3 -m http.server 3000
```

Open `http://localhost:3000/`. A secure origin or localhost is needed for the service worker.

```sh
npm ci
npx playwright install chromium
npm test
```

Set `CHROMIUM_PATH` to test with an existing Chromium binary. The suite uses a temporary server, synthetic records and mocked provider responses. It also serves the app under `/Gift-Alchemy/` to check project Pages paths.

Deploy from the repository root on `main` using GitHub Pages. There is no build step or required runtime configuration.
