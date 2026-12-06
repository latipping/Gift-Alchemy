// The broad cards lead Quick rounds. Their children are available in Intelligent and Full.
const SEED = [
  {
    "id": "d0",
    "name": "Interests and hobbies",
    "color": "#c8dcc4",
    "kind": "single",
    "cards": [
      {
        "id": "d0-new-reading-and-stories",
        "text": "Reading and stories",
        "alt": ""
      },
      {
        "id": "d0-new-fiction-and-book-clubs",
        "text": "Fiction and book clubs",
        "alt": "",
        "parent": "d0-new-reading-and-stories"
      },
      {
        "id": "d0-new-poetry-and-spoken-word",
        "text": "Poetry and spoken word",
        "alt": "",
        "parent": "d0-new-reading-and-stories"
      },
      {
        "id": "d0-new-comics-and-graphic-novels",
        "text": "Comics and graphic novels",
        "alt": "",
        "parent": "d0-new-reading-and-stories"
      },
      {
        "id": "d0-new-writing-and-storytelling",
        "text": "Writing and storytelling",
        "alt": "",
        "parent": "d0-new-reading-and-stories"
      },
      {
        "id": "d0-new-audiobooks-and-podcasts",
        "text": "Audiobooks and podcasts",
        "alt": "",
        "parent": "d0-new-reading-and-stories"
      },
      {
        "id": "d0-new-food-and-drink",
        "text": "Food and drink",
        "alt": ""
      },
      {
        "id": "d0-new-cooking-and-trying-new-cuisines",
        "text": "Cooking and trying new cuisines",
        "alt": "",
        "parent": "d0-new-food-and-drink"
      },
      {
        "id": "d0-new-baking-and-breadmaking",
        "text": "Baking and breadmaking",
        "alt": "",
        "parent": "d0-new-food-and-drink"
      },
      {
        "id": "d0-new-coffee-tea-and-brewing",
        "text": "Coffee, tea and brewing",
        "alt": "",
        "parent": "d0-new-food-and-drink"
      },
      {
        "id": "d0-new-restaurants-and-tasting-menus",
        "text": "Restaurants and tasting menus",
        "alt": "",
        "parent": "d0-new-food-and-drink"
      },
      {
        "id": "d0-new-growing-or-preserving-food",
        "text": "Growing or preserving food",
        "alt": "",
        "parent": "d0-new-food-and-drink"
      },
      {
        "id": "d0-new-music-and-performance",
        "text": "Music and performance",
        "alt": ""
      },
      {
        "id": "d0-new-live-music-and-festivals",
        "text": "Live music and festivals",
        "alt": "",
        "parent": "d0-new-music-and-performance"
      },
      {
        "id": "d0-new-playing-an-instrument-or-singing",
        "text": "Playing an instrument or singing",
        "alt": "",
        "parent": "d0-new-music-and-performance"
      },
      {
        "id": "d0-new-vinyl-and-music-collecting",
        "text": "Vinyl and music collecting",
        "alt": "",
        "parent": "d0-new-music-and-performance"
      },
      {
        "id": "d0-new-theatre-comedy-and-dance",
        "text": "Theatre, comedy and dance",
        "alt": "",
        "parent": "d0-new-music-and-performance"
      },
      {
        "id": "d0-new-making-or-recording-music",
        "text": "Making or recording music",
        "alt": "",
        "parent": "d0-new-music-and-performance"
      },
      {
        "id": "d0-new-film-and-screen-culture",
        "text": "Film and screen culture",
        "alt": ""
      },
      {
        "id": "d0-new-cinema-and-independent-film",
        "text": "Cinema and independent film",
        "alt": "",
        "parent": "d0-new-film-and-screen-culture"
      },
      {
        "id": "d0-new-television-and-fandom",
        "text": "Television and fandom",
        "alt": "",
        "parent": "d0-new-film-and-screen-culture"
      },
      {
        "id": "d0-new-animation-and-visual-storytelling",
        "text": "Animation and visual storytelling",
        "alt": "",
        "parent": "d0-new-film-and-screen-culture"
      },
      {
        "id": "d0-new-documentaries",
        "text": "Documentaries",
        "alt": "",
        "parent": "d0-new-film-and-screen-culture"
      },
      {
        "id": "d0-new-making-and-design",
        "text": "Making and design",
        "alt": ""
      },
      {
        "id": "d0-new-drawing-painting-and-printmaking",
        "text": "Drawing, painting and printmaking",
        "alt": "",
        "parent": "d0-new-making-and-design"
      },
      {
        "id": "d0-new-sewing-knitting-and-embroidery",
        "text": "Sewing, knitting and embroidery",
        "alt": "",
        "parent": "d0-new-making-and-design"
      },
      {
        "id": "d0-new-pottery-and-ceramics",
        "text": "Pottery and ceramics",
        "alt": "",
        "parent": "d0-new-making-and-design"
      },
      {
        "id": "d0-new-woodwork-and-repairing-things",
        "text": "Woodwork and repairing things",
        "alt": "",
        "parent": "d0-new-making-and-design"
      },
      {
        "id": "d0-new-photography-and-filmmaking",
        "text": "Photography and filmmaking",
        "alt": "",
        "parent": "d0-new-making-and-design"
      },
      {
        "id": "d0-new-design-interiors-and-architecture",
        "text": "Design, interiors and architecture",
        "alt": "",
        "parent": "d0-new-making-and-design"
      },
      {
        "id": "d0-new-nature-and-the-outdoors",
        "text": "Nature and the outdoors",
        "alt": ""
      },
      {
        "id": "d0-new-walking-and-hiking",
        "text": "Walking and hiking",
        "alt": "",
        "parent": "d0-new-nature-and-the-outdoors"
      },
      {
        "id": "d0-new-gardens-and-houseplants",
        "text": "Gardens and houseplants",
        "alt": "",
        "parent": "d0-new-nature-and-the-outdoors"
      },
      {
        "id": "d0-new-birdwatching-and-wildlife",
        "text": "Birdwatching and wildlife",
        "alt": "",
        "parent": "d0-new-nature-and-the-outdoors"
      },
      {
        "id": "d0-new-camping-and-stargazing",
        "text": "Camping and stargazing",
        "alt": "",
        "parent": "d0-new-nature-and-the-outdoors"
      },
      {
        "id": "d0-new-coasts-rivers-and-open-water",
        "text": "Coasts, rivers and open water",
        "alt": "",
        "parent": "d0-new-nature-and-the-outdoors"
      },
      {
        "id": "d0-new-pets-and-animal-care",
        "text": "Pets and animal care",
        "alt": "",
        "parent": "d0-new-nature-and-the-outdoors"
      },
      {
        "id": "d0-new-sport-and-movement",
        "text": "Sport and movement",
        "alt": ""
      },
      {
        "id": "d0-new-following-a-team-or-athlete",
        "text": "Following a team or athlete",
        "alt": "",
        "parent": "d0-new-sport-and-movement"
      },
      {
        "id": "d0-new-running-and-cycling",
        "text": "Running and cycling",
        "alt": "",
        "parent": "d0-new-sport-and-movement"
      },
      {
        "id": "d0-new-swimming-and-water-sports",
        "text": "Swimming and water sports",
        "alt": "",
        "parent": "d0-new-sport-and-movement"
      },
      {
        "id": "d0-new-gym-training-and-strength",
        "text": "Gym training and strength",
        "alt": "",
        "parent": "d0-new-sport-and-movement"
      },
      {
        "id": "d0-new-yoga-pilates-and-mobility",
        "text": "Yoga, Pilates and mobility",
        "alt": "",
        "parent": "d0-new-sport-and-movement"
      },
      {
        "id": "d0-new-playing-a-team-or-racket-sport",
        "text": "Playing a team or racket sport",
        "alt": "",
        "parent": "d0-new-sport-and-movement"
      },
      {
        "id": "d0-new-games-and-puzzles",
        "text": "Games and puzzles",
        "alt": ""
      },
      {
        "id": "d0-new-board-and-tabletop-games",
        "text": "Board and tabletop games",
        "alt": "",
        "parent": "d0-new-games-and-puzzles"
      },
      {
        "id": "d0-new-video-games",
        "text": "Video games",
        "alt": "",
        "parent": "d0-new-games-and-puzzles"
      },
      {
        "id": "d0-new-crosswords-and-logic-puzzles",
        "text": "Crosswords and logic puzzles",
        "alt": "",
        "parent": "d0-new-games-and-puzzles"
      },
      {
        "id": "d0-new-chess-and-strategy-games",
        "text": "Chess and strategy games",
        "alt": "",
        "parent": "d0-new-games-and-puzzles"
      },
      {
        "id": "d0-new-role-playing-and-worldbuilding",
        "text": "Role-playing and worldbuilding",
        "alt": "",
        "parent": "d0-new-games-and-puzzles"
      },
      {
        "id": "d0-new-places-history-and-culture",
        "text": "Places, history and culture",
        "alt": ""
      },
      {
        "id": "d0-new-travel-and-exploring-new-places",
        "text": "Travel and exploring new places",
        "alt": "",
        "parent": "d0-new-places-history-and-culture"
      },
      {
        "id": "d0-new-local-history-and-family-history",
        "text": "Local history and family history",
        "alt": "",
        "parent": "d0-new-places-history-and-culture"
      },
      {
        "id": "d0-new-museums-galleries-and-exhibitions",
        "text": "Museums, galleries and exhibitions",
        "alt": "",
        "parent": "d0-new-places-history-and-culture"
      },
      {
        "id": "d0-new-languages-and-other-cultures",
        "text": "Languages and other cultures",
        "alt": "",
        "parent": "d0-new-places-history-and-culture"
      },
      {
        "id": "d0-new-maps-trains-and-transport",
        "text": "Maps, trains and transport",
        "alt": "",
        "parent": "d0-new-places-history-and-culture"
      },
      {
        "id": "d0-new-science-and-technology",
        "text": "Science and technology",
        "alt": ""
      },
      {
        "id": "d0-new-coding-and-digital-making",
        "text": "Coding and digital making",
        "alt": "",
        "parent": "d0-new-science-and-technology"
      },
      {
        "id": "d0-new-3d-printing-and-electronics",
        "text": "3D printing and electronics",
        "alt": "",
        "parent": "d0-new-science-and-technology"
      },
      {
        "id": "d0-new-space-and-astronomy",
        "text": "Space and astronomy",
        "alt": "",
        "parent": "d0-new-science-and-technology"
      },
      {
        "id": "d0-new-popular-science-and-experiments",
        "text": "Popular science and experiments",
        "alt": "",
        "parent": "d0-new-science-and-technology"
      },
      {
        "id": "d0-new-gadgets-and-tools",
        "text": "Gadgets and tools",
        "alt": "",
        "parent": "d0-new-science-and-technology"
      },
      {
        "id": "d0-new-style-and-everyday-rituals",
        "text": "Style and everyday rituals",
        "alt": ""
      },
      {
        "id": "d0-new-clothes-and-personal-style",
        "text": "Clothes and personal style",
        "alt": "",
        "parent": "d0-new-style-and-everyday-rituals"
      },
      {
        "id": "d0-new-skincare-and-fragrance",
        "text": "Skincare and fragrance",
        "alt": "",
        "parent": "d0-new-style-and-everyday-rituals"
      },
      {
        "id": "d0-new-making-a-home-feel-welcoming",
        "text": "Making a home feel welcoming",
        "alt": "",
        "parent": "d0-new-style-and-everyday-rituals"
      },
      {
        "id": "d0-new-rest-journalling-and-quiet-time",
        "text": "Rest, journalling and quiet time",
        "alt": "",
        "parent": "d0-new-style-and-everyday-rituals"
      },
      {
        "id": "d0-new-stationery-and-organising",
        "text": "Stationery and organising",
        "alt": "",
        "parent": "d0-new-style-and-everyday-rituals"
      },
      {
        "id": "d0-new-community-collecting-and-causes",
        "text": "Community, collecting and causes",
        "alt": ""
      },
      {
        "id": "d0-new-volunteering-and-local-projects",
        "text": "Volunteering and local projects",
        "alt": "",
        "parent": "d0-new-community-collecting-and-causes"
      },
      {
        "id": "d0-new-sustainability-and-repairing-or-reusing",
        "text": "Sustainability and repairing or reusing",
        "alt": "",
        "parent": "d0-new-community-collecting-and-causes"
      },
      {
        "id": "d0-new-vintage-finds-and-collecting",
        "text": "Vintage finds and collecting",
        "alt": "",
        "parent": "d0-new-community-collecting-and-causes"
      },
      {
        "id": "d0-new-community-events-and-clubs",
        "text": "Community events and clubs",
        "alt": "",
        "parent": "d0-new-community-collecting-and-causes"
      },
      {
        "id": "d0-new-hosting-friends-and-family",
        "text": "Hosting friends and family",
        "alt": "",
        "parent": "d0-new-community-collecting-and-causes"
      }
    ]
  },
  {
    "id": "d1",
    "name": "Gift preferences",
    "color": "#dcd0eb",
    "kind": "pair",
    "cards": [
      {
        "id": "d1-new-an-experience-to-look-forward-to",
        "text": "An experience to look forward to",
        "alt": "A physical gift to keep"
      },
      {
        "id": "d1-new-an-outing-with-company",
        "text": "An outing with company",
        "alt": "Time or an activity for themselves",
        "parent": "d1-new-an-experience-to-look-forward-to"
      },
      {
        "id": "d1-new-a-fixed-date-and-plan",
        "text": "A fixed date and plan",
        "alt": "Flexibility to choose the date",
        "parent": "d1-new-an-experience-to-look-forward-to"
      },
      {
        "id": "d1-new-an-introduction-to-something-new",
        "text": "An introduction to something new",
        "alt": "More time for something they already enjoy",
        "parent": "d1-new-an-experience-to-look-forward-to"
      },
      {
        "id": "d1-new-something-useful",
        "text": "Something useful",
        "alt": "Something mainly meaningful"
      },
      {
        "id": "d1-new-an-upgrade-to-something-they-use",
        "text": "An upgrade to something they use",
        "alt": "Something they would rarely buy themselves",
        "parent": "d1-new-something-useful"
      },
      {
        "id": "d1-new-quiet-and-understated",
        "text": "Quiet and understated",
        "alt": "Bold and expressive",
        "parent": "d1-new-something-useful"
      },
      {
        "id": "d1-new-a-polished-finish",
        "text": "A polished finish",
        "alt": "A more personal, informal finish",
        "parent": "d1-new-something-useful"
      },
      {
        "id": "d1-new-something-to-use-up",
        "text": "Something to use up",
        "alt": "Something that lasts"
      },
      {
        "id": "d1-new-enjoy-it-straight-away",
        "text": "Enjoy it straight away",
        "alt": "Save it for the right moment",
        "parent": "d1-new-something-to-use-up"
      },
      {
        "id": "d1-new-one-excellent-item",
        "text": "One excellent item",
        "alt": "A few small treats",
        "parent": "d1-new-something-to-use-up"
      },
      {
        "id": "d1-new-something-low-maintenance",
        "text": "Something low-maintenance",
        "alt": "Something to tend or develop",
        "parent": "d1-new-something-to-use-up"
      },
      {
        "id": "d1-new-a-surprise",
        "text": "A surprise",
        "alt": "Chosen together"
      },
      {
        "id": "d1-new-a-familiar-favourite",
        "text": "A familiar favourite",
        "alt": "An unexpected discovery",
        "parent": "d1-new-a-surprise"
      },
      {
        "id": "d1-new-ready-to-enjoy",
        "text": "Ready to enjoy",
        "alt": "Something to assemble or customise",
        "parent": "d1-new-a-surprise"
      },
      {
        "id": "d1-new-personalised-with-their-details",
        "text": "Personalised with their details",
        "alt": "Easy to exchange or pass on",
        "parent": "d1-new-a-surprise"
      },
      {
        "id": "d1-new-handmade-by-you",
        "text": "Handmade by you",
        "alt": "Made or sourced by a specialist"
      },
      {
        "id": "d1-new-second-hand-or-refurbished",
        "text": "Second-hand or refurbished",
        "alt": "New",
        "parent": "d1-new-handmade-by-you"
      },
      {
        "id": "d1-new-a-local-maker-or-shop",
        "text": "A local maker or shop",
        "alt": "A trusted favourite brand",
        "parent": "d1-new-handmade-by-you"
      },
      {
        "id": "d1-new-one-purchase",
        "text": "One purchase",
        "alt": "A recurring subscription or membership",
        "parent": "d1-new-handmade-by-you"
      }
    ]
  },
  {
    "id": "d2",
    "name": "Shop-bought gifts",
    "color": "#cddfef",
    "kind": "single",
    "cards": [
      {
        "id": "d2-new-an-outing-or-an-experience",
        "text": "An outing or an experience",
        "alt": ""
      },
      {
        "id": "d2-new-a-pair-of-tickets-and-a-plan-for-getting-there",
        "text": "A pair of tickets and a plan for getting there",
        "alt": "",
        "parent": "d2-new-an-outing-or-an-experience"
      },
      {
        "id": "d2-new-a-guided-visit-somewhere-normally-closed-to-the-public",
        "text": "A guided visit somewhere normally closed to the public",
        "alt": "",
        "parent": "d2-new-an-outing-or-an-experience"
      },
      {
        "id": "d2-new-an-introductory-class-with-equipment-included",
        "text": "An introductory class with equipment included",
        "alt": "",
        "parent": "d2-new-an-outing-or-an-experience"
      },
      {
        "id": "d2-new-an-afternoon-at-a-local-museum-garden-or-gallery",
        "text": "An afternoon at a local museum, garden or gallery",
        "alt": "",
        "parent": "d2-new-an-outing-or-an-experience"
      },
      {
        "id": "d2-new-an-experience-voucher-with-flexible-dates",
        "text": "An experience voucher with flexible dates",
        "alt": "",
        "parent": "d2-new-an-outing-or-an-experience"
      },
      {
        "id": "d2-new-a-food-or-drink-treat",
        "text": "A food or drink treat",
        "alt": ""
      },
      {
        "id": "d2-new-a-tasting-flight-from-a-local-producer",
        "text": "A tasting flight from a local producer",
        "alt": "",
        "parent": "d2-new-a-food-or-drink-treat"
      },
      {
        "id": "d2-new-a-small-hamper-built-around-a-favourite-meal",
        "text": "A small hamper built around a favourite meal",
        "alt": "",
        "parent": "d2-new-a-food-or-drink-treat"
      },
      {
        "id": "d2-new-a-refill-of-their-favourite-coffee-tea-or-chocolate",
        "text": "A refill of their favourite coffee, tea or chocolate",
        "alt": "",
        "parent": "d2-new-a-food-or-drink-treat"
      },
      {
        "id": "d2-new-a-restaurant-or-bakery-voucher-near-home",
        "text": "A restaurant or bakery voucher near home",
        "alt": "",
        "parent": "d2-new-a-food-or-drink-treat"
      },
      {
        "id": "d2-new-an-ingredient-they-would-enjoy-trying",
        "text": "An ingredient they would enjoy trying",
        "alt": "",
        "parent": "d2-new-a-food-or-drink-treat"
      },
      {
        "id": "d2-new-an-upgrade-for-a-hobby",
        "text": "An upgrade for a hobby",
        "alt": ""
      },
      {
        "id": "d2-new-a-better-version-of-a-tool-they-already-use",
        "text": "A better version of a tool they already use",
        "alt": "",
        "parent": "d2-new-an-upgrade-for-a-hobby"
      },
      {
        "id": "d2-new-a-refill-pack-for-the-hobby-materials-they-use-most",
        "text": "A refill pack for the hobby materials they use most",
        "alt": "",
        "parent": "d2-new-an-upgrade-for-a-hobby"
      },
      {
        "id": "d2-new-a-starter-kit-with-clear-instructions-and-few-extras",
        "text": "A starter kit with clear instructions and few extras",
        "alt": "",
        "parent": "d2-new-an-upgrade-for-a-hobby"
      },
      {
        "id": "d2-new-a-repair-or-servicing-voucher-for-treasured-equipment",
        "text": "A repair or servicing voucher for treasured equipment",
        "alt": "",
        "parent": "d2-new-an-upgrade-for-a-hobby"
      },
      {
        "id": "d2-new-a-class-or-specialist-fitting-session",
        "text": "A class or specialist fitting session",
        "alt": "",
        "parent": "d2-new-an-upgrade-for-a-hobby"
      },
      {
        "id": "d2-new-something-to-read-watch-or-listen-to",
        "text": "Something to read, watch or listen to",
        "alt": ""
      },
      {
        "id": "d2-new-a-well-chosen-book-with-a-note-about-why-you-picked-it",
        "text": "A well-chosen book with a note about why you picked it",
        "alt": "",
        "parent": "d2-new-something-to-read-watch-or-listen-to"
      },
      {
        "id": "d2-new-a-reading-light-or-a-book-stand",
        "text": "A reading light or a book stand",
        "alt": "",
        "parent": "d2-new-something-to-read-watch-or-listen-to"
      },
      {
        "id": "d2-new-an-audiobook-or-e-book-credit",
        "text": "An audiobook or e-book credit",
        "alt": "",
        "parent": "d2-new-something-to-read-watch-or-listen-to"
      },
      {
        "id": "d2-new-a-recording-or-edition-they-have-been-missing",
        "text": "A recording or edition they have been missing",
        "alt": "",
        "parent": "d2-new-something-to-read-watch-or-listen-to"
      },
      {
        "id": "d2-new-a-cinema-pass-or-a-screening-and-discussion",
        "text": "A cinema pass or a screening and discussion",
        "alt": "",
        "parent": "d2-new-something-to-read-watch-or-listen-to"
      },
      {
        "id": "d2-new-a-small-everyday-improvement",
        "text": "A small everyday improvement",
        "alt": ""
      },
      {
        "id": "d2-new-a-dependable-travel-mug-or-water-bottle",
        "text": "A dependable travel mug or water bottle",
        "alt": "",
        "parent": "d2-new-a-small-everyday-improvement"
      },
      {
        "id": "d2-new-a-lamp-that-makes-a-favourite-corner-more-useful",
        "text": "A lamp that makes a favourite corner more useful",
        "alt": "",
        "parent": "d2-new-a-small-everyday-improvement"
      },
      {
        "id": "d2-new-a-better-storage-solution-for-equipment-they-already-own",
        "text": "A better storage solution for equipment they already own",
        "alt": "",
        "parent": "d2-new-a-small-everyday-improvement"
      },
      {
        "id": "d2-new-a-comfortable-version-of-a-first-thing-or-last-thing-essential",
        "text": "A comfortable version of a first-thing or last-thing essential",
        "alt": "",
        "parent": "d2-new-a-small-everyday-improvement"
      },
      {
        "id": "d2-new-a-replacement-for-a-worn-out-favourite",
        "text": "A replacement for a worn-out favourite",
        "alt": "",
        "parent": "d2-new-a-small-everyday-improvement"
      },
      {
        "id": "d2-new-something-for-the-outdoors",
        "text": "Something for the outdoors",
        "alt": ""
      },
      {
        "id": "d2-new-a-local-walking-guide-and-a-suitable-map",
        "text": "A local walking guide and a suitable map",
        "alt": "",
        "parent": "d2-new-something-for-the-outdoors"
      },
      {
        "id": "d2-new-a-thermos-and-picnic-supplies",
        "text": "A thermos and picnic supplies",
        "alt": "",
        "parent": "d2-new-something-for-the-outdoors"
      },
      {
        "id": "d2-new-an-entry-pass-for-a-nearby-nature-reserve",
        "text": "An entry pass for a nearby nature reserve",
        "alt": "",
        "parent": "d2-new-something-for-the-outdoors"
      },
      {
        "id": "d2-new-seeds-or-plants-suited-to-their-space",
        "text": "Seeds or plants suited to their space",
        "alt": "",
        "parent": "d2-new-something-for-the-outdoors"
      },
      {
        "id": "d2-new-a-repair-kit-for-their-outdoor-equipment",
        "text": "A repair kit for their outdoor equipment",
        "alt": "",
        "parent": "d2-new-something-for-the-outdoors"
      },
      {
        "id": "d2-new-an-object-with-a-story",
        "text": "An object with a story",
        "alt": ""
      },
      {
        "id": "d2-new-a-second-hand-find-with-a-connection-to-a-shared-memory",
        "text": "A second-hand find with a connection to a shared memory",
        "alt": "",
        "parent": "d2-new-an-object-with-a-story"
      },
      {
        "id": "d2-new-a-locally-made-item-in-their-favourite-colour-or-material",
        "text": "A locally made item in their favourite colour or material",
        "alt": "",
        "parent": "d2-new-an-object-with-a-story"
      },
      {
        "id": "d2-new-a-print-of-a-place-that-means-something-to-them",
        "text": "A print of a place that means something to them",
        "alt": "",
        "parent": "d2-new-an-object-with-a-story"
      },
      {
        "id": "d2-new-a-repaired-or-reframed-keepsake",
        "text": "A repaired or reframed keepsake",
        "alt": "",
        "parent": "d2-new-an-object-with-a-story"
      },
      {
        "id": "d2-new-an-edition-maker-or-material-they-collect",
        "text": "An edition, maker or material they collect",
        "alt": "",
        "parent": "d2-new-an-object-with-a-story"
      },
      {
        "id": "d2-new-useful-help-or-time-back",
        "text": "Useful help or time back",
        "alt": ""
      },
      {
        "id": "d2-new-a-service-voucher-for-a-task-they-have-said-they-dislike",
        "text": "A service voucher for a task they have said they dislike",
        "alt": "",
        "parent": "d2-new-useful-help-or-time-back"
      },
      {
        "id": "d2-new-a-contribution-towards-a-project-they-are-already-planning",
        "text": "A contribution towards a project they are already planning",
        "alt": "",
        "parent": "d2-new-useful-help-or-time-back"
      },
      {
        "id": "d2-new-a-delivery-from-a-favourite-shop-on-a-busy-week",
        "text": "A delivery from a favourite shop on a busy week",
        "alt": "",
        "parent": "d2-new-useful-help-or-time-back"
      },
      {
        "id": "d2-new-a-meal-or-grocery-delivery-with-choices-they-can-change",
        "text": "A meal or grocery delivery with choices they can change",
        "alt": "",
        "parent": "d2-new-useful-help-or-time-back"
      },
      {
        "id": "d2-new-a-flexible-credit-for-a-recurring-expense-they-welcome-help-with",
        "text": "A flexible credit for a recurring expense they welcome help with",
        "alt": "",
        "parent": "d2-new-useful-help-or-time-back"
      },
      {
        "id": "d2-new-a-way-to-take-part-regularly",
        "text": "A way to take part regularly",
        "alt": ""
      },
      {
        "id": "d2-new-a-membership-for-somewhere-they-already-visit",
        "text": "A membership for somewhere they already visit",
        "alt": "",
        "parent": "d2-new-a-way-to-take-part-regularly"
      },
      {
        "id": "d2-new-a-few-prepaid-sessions-of-a-weekly-activity",
        "text": "A few prepaid sessions of a weekly activity",
        "alt": "",
        "parent": "d2-new-a-way-to-take-part-regularly"
      },
      {
        "id": "d2-new-a-community-workshop-pass",
        "text": "A community workshop pass",
        "alt": "",
        "parent": "d2-new-a-way-to-take-part-regularly"
      },
      {
        "id": "d2-new-a-trial-subscription-with-no-automatic-renewal",
        "text": "A trial subscription with no automatic renewal",
        "alt": "",
        "parent": "d2-new-a-way-to-take-part-regularly"
      },
      {
        "id": "d2-new-a-season-ticket-contribution-for-a-team-they-follow",
        "text": "A season ticket contribution for a team they follow",
        "alt": "",
        "parent": "d2-new-a-way-to-take-part-regularly"
      },
      {
        "id": "d2-new-a-gift-that-supports-a-cause",
        "text": "A gift that supports a cause",
        "alt": ""
      },
      {
        "id": "d2-new-a-donation-to-a-cause-the-recipient-has-chosen",
        "text": "A donation to a cause the recipient has chosen",
        "alt": "",
        "parent": "d2-new-a-gift-that-supports-a-cause"
      },
      {
        "id": "d2-new-a-membership-supporting-a-local-project-they-care-about",
        "text": "A membership supporting a local project they care about",
        "alt": "",
        "parent": "d2-new-a-gift-that-supports-a-cause"
      },
      {
        "id": "d2-new-a-practical-item-made-by-a-social-enterprise",
        "text": "A practical item made by a social enterprise",
        "alt": "",
        "parent": "d2-new-a-gift-that-supports-a-cause"
      },
      {
        "id": "d2-new-a-second-hand-purchase-from-a-charity-shop",
        "text": "A second-hand purchase from a charity shop",
        "alt": "",
        "parent": "d2-new-a-gift-that-supports-a-cause"
      },
      {
        "id": "d2-new-a-shared-occasion-at-home",
        "text": "A shared occasion at home",
        "alt": ""
      },
      {
        "id": "d2-new-a-board-game-matched-to-the-people-who-will-play-it",
        "text": "A board game matched to the people who will play it",
        "alt": "",
        "parent": "d2-new-a-shared-occasion-at-home"
      },
      {
        "id": "d2-new-a-film-night-kit-with-a-favourite-snack",
        "text": "A film night kit with a favourite snack",
        "alt": "",
        "parent": "d2-new-a-shared-occasion-at-home"
      },
      {
        "id": "d2-new-a-recipe-kit-sized-for-the-household",
        "text": "A recipe kit sized for the household",
        "alt": "",
        "parent": "d2-new-a-shared-occasion-at-home"
      },
      {
        "id": "d2-new-a-jigsaw-or-game-to-leave-out-and-return-to-together",
        "text": "A jigsaw or game to leave out and return to together",
        "alt": "",
        "parent": "d2-new-a-shared-occasion-at-home"
      }
    ]
  },
  {
    "id": "d3",
    "name": "Homemade gifts",
    "color": "#f2d4be",
    "kind": "single",
    "cards": [
      {
        "id": "d3-new-make-something-to-eat-or-drink",
        "text": "Make something to eat or drink",
        "alt": ""
      },
      {
        "id": "d3-new-their-favourite-biscuit-or-cake-in-a-small-batch",
        "text": "Their favourite biscuit or cake in a small batch",
        "alt": "",
        "parent": "d3-new-make-something-to-eat-or-drink"
      },
      {
        "id": "d3-new-a-jar-of-a-spice-blend-they-would-actually-use",
        "text": "A jar of a spice blend they would actually use",
        "alt": "",
        "parent": "d3-new-make-something-to-eat-or-drink"
      },
      {
        "id": "d3-new-a-family-recipe-written-out-and-bundled-with-ingredients",
        "text": "A family recipe written out and bundled with ingredients",
        "alt": "",
        "parent": "d3-new-make-something-to-eat-or-drink"
      },
      {
        "id": "d3-new-a-freezer-friendly-dinner-with-reheating-instructions",
        "text": "A freezer-friendly dinner with reheating instructions",
        "alt": "",
        "parent": "d3-new-make-something-to-eat-or-drink"
      },
      {
        "id": "d3-new-a-tasting-set-of-three-homemade-versions-of-a-favourite-snack",
        "text": "A tasting set of three homemade versions of a favourite snack",
        "alt": "",
        "parent": "d3-new-make-something-to-eat-or-drink"
      },
      {
        "id": "d3-new-make-a-keepsake",
        "text": "Make a keepsake",
        "alt": ""
      },
      {
        "id": "d3-new-a-small-photo-book-about-one-shared-trip-or-year",
        "text": "A small photo book about one shared trip or year",
        "alt": "",
        "parent": "d3-new-make-a-keepsake"
      },
      {
        "id": "d3-new-a-handwritten-letter-about-a-specific-thing-you-admire",
        "text": "A handwritten letter about a specific thing you admire",
        "alt": "",
        "parent": "d3-new-make-a-keepsake"
      },
      {
        "id": "d3-new-a-recording-of-a-family-story-with-their-permission",
        "text": "A recording of a family story with their permission",
        "alt": "",
        "parent": "d3-new-make-a-keepsake"
      },
      {
        "id": "d3-new-a-mini-calendar-with-family-dates-and-photos-they-like",
        "text": "A mini calendar with family dates and photos they like",
        "alt": "",
        "parent": "d3-new-make-a-keepsake"
      },
      {
        "id": "d3-new-a-memory-map-marking-places-you-have-shared",
        "text": "A memory map marking places you have shared",
        "alt": "",
        "parent": "d3-new-make-a-keepsake"
      },
      {
        "id": "d3-new-make-something-useful",
        "text": "Make something useful",
        "alt": ""
      },
      {
        "id": "d3-new-a-repaired-or-restored-item-they-already-love",
        "text": "A repaired or restored item they already love",
        "alt": "",
        "parent": "d3-new-make-something-useful"
      },
      {
        "id": "d3-new-a-sewn-sleeve-or-pouch-measured-for-something-they-carry",
        "text": "A sewn sleeve or pouch measured for something they carry",
        "alt": "",
        "parent": "d3-new-make-something-useful"
      },
      {
        "id": "d3-new-a-tray-or-organiser-made-to-fit-their-space",
        "text": "A tray or organiser made to fit their space",
        "alt": "",
        "parent": "d3-new-make-something-useful"
      },
      {
        "id": "d3-new-an-illustrated-guide-to-a-routine-they-asked-for-help-with",
        "text": "An illustrated guide to a routine they asked for help with",
        "alt": "",
        "parent": "d3-new-make-something-useful"
      },
      {
        "id": "d3-new-a-personalised-set-of-labels-or-tabs-for-an-existing-collection",
        "text": "A personalised set of labels or tabs for an existing collection",
        "alt": "",
        "parent": "d3-new-make-something-useful"
      },
      {
        "id": "d3-new-plan-time-together",
        "text": "Plan time together",
        "alt": ""
      },
      {
        "id": "d3-new-a-picnic-route-with-a-weather-proof-alternative",
        "text": "A picnic route with a weather-proof alternative",
        "alt": "",
        "parent": "d3-new-plan-time-together"
      },
      {
        "id": "d3-new-a-film-night-with-a-handwritten-programme",
        "text": "A film night with a handwritten programme",
        "alt": "",
        "parent": "d3-new-plan-time-together"
      },
      {
        "id": "d3-new-a-walking-tour-of-places-from-your-shared-history",
        "text": "A walking tour of places from your shared history",
        "alt": "",
        "parent": "d3-new-plan-time-together"
      },
      {
        "id": "d3-new-a-short-series-of-recipes-or-projects-to-try-together",
        "text": "A short series of recipes or projects to try together",
        "alt": "",
        "parent": "d3-new-plan-time-together"
      },
      {
        "id": "d3-new-a-choose-your-own-afternoon-with-two-realistic-options",
        "text": "A choose-your-own afternoon with two realistic options",
        "alt": "",
        "parent": "d3-new-plan-time-together"
      },
      {
        "id": "d3-new-share-a-skill-or-help-with-a-task",
        "text": "Share a skill or help with a task",
        "alt": ""
      },
      {
        "id": "d3-new-a-session-teaching-them-something-they-have-asked-to-learn",
        "text": "A session teaching them something they have asked to learn",
        "alt": "",
        "parent": "d3-new-share-a-skill-or-help-with-a-task"
      },
      {
        "id": "d3-new-a-voucher-for-a-specific-chore-on-an-agreed-date",
        "text": "A voucher for a specific chore on an agreed date",
        "alt": "",
        "parent": "d3-new-share-a-skill-or-help-with-a-task"
      },
      {
        "id": "d3-new-a-playlist-with-notes-explaining-the-choices",
        "text": "A playlist with notes explaining the choices",
        "alt": "",
        "parent": "d3-new-share-a-skill-or-help-with-a-task"
      },
      {
        "id": "d3-new-a-prepared-file-of-family-recipes-photos-or-documents",
        "text": "A prepared file of family recipes, photos or documents",
        "alt": "",
        "parent": "d3-new-share-a-skill-or-help-with-a-task"
      },
      {
        "id": "d3-new-a-seedling-or-plant-division-with-care-notes",
        "text": "A seedling or plant division with care notes",
        "alt": "",
        "parent": "d3-new-share-a-skill-or-help-with-a-task"
      },
      {
        "id": "d3-new-make-something-playful",
        "text": "Make something playful",
        "alt": ""
      },
      {
        "id": "d3-new-a-quiz-about-a-shared-fandom-or-memory",
        "text": "A quiz about a shared fandom or memory",
        "alt": "",
        "parent": "d3-new-make-something-playful"
      },
      {
        "id": "d3-new-a-puzzle-trail-that-ends-with-a-small-treat",
        "text": "A puzzle trail that ends with a small treat",
        "alt": "",
        "parent": "d3-new-make-something-playful"
      },
      {
        "id": "d3-new-a-set-of-prompts-for-their-next-creative-project",
        "text": "A set of prompts for their next creative project",
        "alt": "",
        "parent": "d3-new-make-something-playful"
      },
      {
        "id": "d3-new-a-personalised-scorecard-or-rules-for-a-shared-game",
        "text": "A personalised scorecard or rules for a shared game",
        "alt": "",
        "parent": "d3-new-make-something-playful"
      },
      {
        "id": "d3-new-a-small-illustrated-collection-of-your-running-jokes",
        "text": "A small illustrated collection of your running jokes",
        "alt": "",
        "parent": "d3-new-make-something-playful"
      },
      {
        "id": "d3-new-make-something-comforting",
        "text": "Make something comforting",
        "alt": ""
      },
      {
        "id": "d3-new-a-soft-item-in-a-fabric-and-colour-they-like",
        "text": "A soft item in a fabric and colour they like",
        "alt": "",
        "parent": "d3-new-make-something-comforting"
      },
      {
        "id": "d3-new-a-quiet-evening-bundle-with-their-preferred-drink-and-a-note",
        "text": "A quiet-evening bundle with their preferred drink and a note",
        "alt": "",
        "parent": "d3-new-make-something-comforting"
      },
      {
        "id": "d3-new-a-small-notebook-of-reassuring-messages-from-people-they-trust",
        "text": "A small notebook of reassuring messages from people they trust",
        "alt": "",
        "parent": "d3-new-make-something-comforting"
      },
      {
        "id": "d3-new-a-favourite-meal-they-can-heat-when-they-want",
        "text": "A favourite meal they can heat when they want",
        "alt": "",
        "parent": "d3-new-make-something-comforting"
      },
      {
        "id": "d3-new-a-low-effort-activity-kit-for-a-day-indoors",
        "text": "A low-effort activity kit for a day indoors",
        "alt": "",
        "parent": "d3-new-make-something-comforting"
      }
    ]
  },
  {
    "id": "d4",
    "name": "Feelings to inspire",
    "color": "#eecbd8",
    "kind": "single",
    "cards": [
      {
        "id": "d4-new-seen-and-understood",
        "text": "Seen and understood",
        "alt": ""
      },
      {
        "id": "d4-new-remembered-in-a-small-detail",
        "text": "Remembered in a small detail",
        "alt": "",
        "parent": "d4-new-seen-and-understood"
      },
      {
        "id": "d4-new-known-for-what-matters-to-them",
        "text": "Known for what matters to them",
        "alt": "",
        "parent": "d4-new-seen-and-understood"
      },
      {
        "id": "d4-new-recognised-for-an-interest-they-rarely-talk-about",
        "text": "Recognised for an interest they rarely talk about",
        "alt": "",
        "parent": "d4-new-seen-and-understood"
      },
      {
        "id": "d4-new-free-to-enjoy-something-entirely-their-own",
        "text": "Free to enjoy something entirely their own",
        "alt": "",
        "parent": "d4-new-seen-and-understood"
      },
      {
        "id": "d4-new-appreciated",
        "text": "Appreciated",
        "alt": ""
      },
      {
        "id": "d4-new-thanked-for-a-specific-act-of-care",
        "text": "Thanked for a specific act of care",
        "alt": "",
        "parent": "d4-new-appreciated"
      },
      {
        "id": "d4-new-proud-of-something-they-have-achieved",
        "text": "Proud of something they have achieved",
        "alt": "",
        "parent": "d4-new-appreciated"
      },
      {
        "id": "d4-new-celebrated-for-the-effort-they-put-in",
        "text": "Celebrated for the effort they put in",
        "alt": "",
        "parent": "d4-new-appreciated"
      },
      {
        "id": "d4-new-valued-for-who-they-are",
        "text": "Valued for who they are",
        "alt": "",
        "parent": "d4-new-appreciated"
      },
      {
        "id": "d4-new-closer-to-someone",
        "text": "Closer to someone",
        "alt": ""
      },
      {
        "id": "d4-new-reminded-of-a-shared-story",
        "text": "Reminded of a shared story",
        "alt": "",
        "parent": "d4-new-closer-to-someone"
      },
      {
        "id": "d4-new-included-in-a-group-or-family-tradition",
        "text": "Included in a group or family tradition",
        "alt": "",
        "parent": "d4-new-closer-to-someone"
      },
      {
        "id": "d4-new-looking-forward-to-time-together",
        "text": "Looking forward to time together",
        "alt": "",
        "parent": "d4-new-closer-to-someone"
      },
      {
        "id": "d4-new-connected-across-distance",
        "text": "Connected across distance",
        "alt": "",
        "parent": "d4-new-closer-to-someone"
      },
      {
        "id": "d4-new-cared-for",
        "text": "Cared for",
        "alt": ""
      },
      {
        "id": "d4-new-comforted-during-a-difficult-time",
        "text": "Comforted during a difficult time",
        "alt": "",
        "parent": "d4-new-cared-for"
      },
      {
        "id": "d4-new-relieved-of-a-small-burden",
        "text": "Relieved of a small burden",
        "alt": "",
        "parent": "d4-new-cared-for"
      },
      {
        "id": "d4-new-given-permission-to-rest",
        "text": "Given permission to rest",
        "alt": "",
        "parent": "d4-new-cared-for"
      },
      {
        "id": "d4-new-safe-to-ask-for-help",
        "text": "Safe to ask for help",
        "alt": "",
        "parent": "d4-new-cared-for"
      },
      {
        "id": "d4-new-delighted",
        "text": "Delighted",
        "alt": ""
      },
      {
        "id": "d4-new-amused-by-a-joke-only-you-share",
        "text": "Amused by a joke only you share",
        "alt": "",
        "parent": "d4-new-delighted"
      },
      {
        "id": "d4-new-surprised-in-a-good-way",
        "text": "Surprised in a good way",
        "alt": "",
        "parent": "d4-new-delighted"
      },
      {
        "id": "d4-new-treated-to-a-little-everyday-luxury",
        "text": "Treated to a little everyday luxury",
        "alt": "",
        "parent": "d4-new-delighted"
      },
      {
        "id": "d4-new-excited-to-try-the-gift-straight-away",
        "text": "Excited to try the gift straight away",
        "alt": "",
        "parent": "d4-new-delighted"
      },
      {
        "id": "d4-new-encouraged",
        "text": "Encouraged",
        "alt": ""
      },
      {
        "id": "d4-new-confident-enough-to-try-something-new",
        "text": "Confident enough to try something new",
        "alt": "",
        "parent": "d4-new-encouraged"
      },
      {
        "id": "d4-new-supported-in-a-goal-they-chose",
        "text": "Supported in a goal they chose",
        "alt": "",
        "parent": "d4-new-encouraged"
      },
      {
        "id": "d4-new-inspired-to-get-back-to-a-hobby",
        "text": "Inspired to get back to a hobby",
        "alt": "",
        "parent": "d4-new-encouraged"
      },
      {
        "id": "d4-new-curious-about-what-comes-next",
        "text": "Curious about what comes next",
        "alt": "",
        "parent": "d4-new-encouraged"
      },
      {
        "id": "d4-new-nostalgic",
        "text": "Nostalgic",
        "alt": ""
      },
      {
        "id": "d4-new-transported-back-to-a-happy-place",
        "text": "Transported back to a happy place",
        "alt": "",
        "parent": "d4-new-nostalgic"
      },
      {
        "id": "d4-new-reminded-of-a-tradition-they-miss",
        "text": "Reminded of a tradition they miss",
        "alt": "",
        "parent": "d4-new-nostalgic"
      },
      {
        "id": "d4-new-reconnected-with-a-favourite-era-or-interest",
        "text": "Reconnected with a favourite era or interest",
        "alt": "",
        "parent": "d4-new-nostalgic"
      }
    ]
  }
];
