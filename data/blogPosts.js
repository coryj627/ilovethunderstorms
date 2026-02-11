export const BLOG_POSTS = [
  {
    slug: "porch-lights-flickered-three-states",
    date: "January 4, 2026",
    readTime: "5 min read",
    title: "The Night the Porch Lights Flickered in Three States",
    summary: "A playful recap of a multi-state thunder line that turned dinner plans into weather-watching parties.",
    body: "It started with one low roll over Tulsa, then a jagged blue seam opened over the sky and stitched itself eastward until porches from Oklahoma to Arkansas to Missouri were suddenly full of neighbors holding mugs, counting flash-to-boom, and cheering every crack like a stadium crowd; by midnight the power blinked, the cicadas went quiet, and the whole storm felt less like bad weather and more like a traveling orchestra playing one loud, ridiculous encore across three states."
  },
  {
    slug: "storm-chase-without-being-chaos-goblin",
    date: "December 19, 2025",
    readTime: "7 min read",
    title: "How to Safely Storm-Chase Without Being a Chaos Goblin",
    summary: "A practical checklist for enjoying storms responsibly while keeping people, pets, and property safe.",
    body: "The secret to a good chase is boring preparation: full tank, offline maps, weather radio, one retreat route, and the discipline to stay far enough away that you can admire the structure without becoming part of the incident report; if roads flood, turn around, if lightning gets too close, get inside, and if your plan depends on luck or heroics, it is not a plan, it is a chaos goblin cosplay, and storms are already dramatic enough without volunteers for the stunt cast."
  },
  {
    slug: "lightning-myths-that-need-to-retire",
    date: "November 22, 2025",
    readTime: "6 min read",
    title: "Lightning Myths That Need to Retire",
    summary: "Busting common misconceptions with data, references, and a little respectful storm humor.",
    body: "No, rubber tires do not create a magical anti-lightning bubble, no, your phone is not summoning bolts like a wizard staff, and yes, lightning absolutely can strike the same place repeatedly because tall conductive structures are basically saying pick me again; the safest move is still simple and unglamorous, get indoors fast, avoid wiring and plumbing, and save the myth-busting debate for after the thunder has moved on to bother someone else's barbecue."
  }
];

export const BLOG_POSTS_BY_SLUG = Object.fromEntries(BLOG_POSTS.map((post) => [post.slug, post]));
