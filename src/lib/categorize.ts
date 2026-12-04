export const CATEGORIES = [
  'Development',
  'Design',
  'AI & ML',
  'Learning',
  'Productivity',
  'Media',
  'Social',
  'Shopping',
  'Finance',
  'Travel',
  'Food',
  'Health',
  'Reading',
  'Reference',
  'Other',
] as const

export type Category = (typeof CATEGORIES)[number]

export interface Classification {
  category: Category
  tags: string[]
}

interface Rule {
  category: Category
  hosts: string[]
  keywords: string[]
  tags: string[]
}

const RULES: Rule[] = [
  {
    category: 'Development',
    hosts: [
      'github.com',
      'gist.github.com',
      'gitlab.com',
      'bitbucket.org',
      'stackoverflow.com',
      'stackexchange.com',
      'npmjs.com',
      'pypi.org',
      'developer.mozilla.org',
      'dev.to',
      'hashnode.dev',
      'vercel.com',
      'netlify.com',
      'railway.app',
      'render.com',
      'cloudflare.com',
      'digitalocean.com',
      'aws.amazon.com',
      'docs.github.com',
      'nodejs.org',
      'react.dev',
      'nextjs.org',
      'svelte.dev',
      'vuejs.org',
      'angular.io',
      'rust-lang.org',
      'go.dev',
      'python.org',
      'docker.com',
      'kubernetes.io',
      'web.dev',
      'caniuse.com',
      'css-tricks.com',
      'w3schools.com',
      'postgresql.org',
      'mongodb.com',
      'redis.io',
    ],
    keywords: [
      'code',
      'api',
      'sdk',
      'git',
      'react',
      'next.js',
      'vue',
      'angular',
      'svelte',
      'node',
      'npm',
      'python',
      'javascript',
      'typescript',
      'rust',
      'golang',
      'docker',
      'kubernetes',
      'sql',
      'database',
      'backend',
      'frontend',
      'full stack',
      'devops',
      'programming',
      'developer',
      'framework',
      'library',
      'deploy',
      'server',
      'linux',
      'command line',
      'webdev',
      'web development',
    ],
    tags: ['development'],
  },
  {
    category: 'Design',
    hosts: [
      'figma.com',
      'dribbble.com',
      'behance.net',
      'awwwards.com',
      'mobbin.com',
      'canva.com',
      'fonts.google.com',
      'coolors.co',
      'adobe.com',
      'sketch.com',
      'framer.com',
      'smashingmagazine.com',
    ],
    keywords: [
      'design',
      'ui',
      'ux',
      'figma',
      'typography',
      'font',
      'color palette',
      'icon',
      'logo',
      'wireframe',
      'prototype',
      'animation',
      'motion',
      'branding',
      'illustration',
      'design system',
    ],
    tags: ['design'],
  },
  {
    category: 'AI & ML',
    hosts: [
      'openai.com',
      'chatgpt.com',
      'anthropic.com',
      'claude.ai',
      'huggingface.co',
      'deepmind.google',
      'ai.google',
      'kaggle.com',
      'perplexity.ai',
      'midjourney.com',
      'stability.ai',
      'replicate.com',
      'groq.com',
      'mistral.ai',
      'cohere.com',
      'together.ai',
    ],
    keywords: [
      'artificial intelligence',
      'machine learning',
      'deep learning',
      'neural',
      'llm',
      'gpt',
      'prompt',
      'transformer',
      'agent',
      'embedding',
      'retrieval',
      'diffusion',
      'fine-tune',
    ],
    tags: ['ai'],
  },
  {
    category: 'Learning',
    hosts: [
      'coursera.org',
      'udemy.com',
      'edx.org',
      'khanacademy.org',
      'freecodecamp.org',
      'codecademy.com',
      'brilliant.org',
      'mit.edu',
      'ocw.mit.edu',
      'cs50.harvard.edu',
      'roadmap.sh',
      'exercism.org',
      'leetcode.com',
    ],
    keywords: [
      'tutorial',
      'course',
      'learn',
      'lesson',
      'guide',
      'bootcamp',
      'curriculum',
      'syllabus',
      'class',
      'training',
      'certification',
      'exercises',
    ],
    tags: ['learning'],
  },
  {
    category: 'Productivity',
    hosts: [
      'notion.so',
      'notion.site',
      'slack.com',
      'discord.com',
      'trello.com',
      'asana.com',
      'linear.app',
      'monday.com',
      'clickup.com',
      'airtable.com',
      'todoist.com',
      'drive.google.com',
      'docs.google.com',
      'sheets.google.com',
      'calendar.google.com',
      'mail.google.com',
      'evernote.com',
      'obsidian.md',
      'roamresearch.com',
    ],
    keywords: [
      'task',
      'project',
      'workflow',
      'calendar',
      'email',
      'note',
      'notes',
      'productivity',
      'planner',
      'kanban',
      'workspace',
      'dashboard',
    ],
    tags: ['productivity'],
  },
  {
    category: 'Media',
    hosts: [
      'youtube.com',
      'youtu.be',
      'vimeo.com',
      'spotify.com',
      'soundcloud.com',
      'netflix.com',
      'twitch.tv',
      'hulu.com',
      'primevideo.com',
      'disneyplus.com',
      'music.apple.com',
      'open.spotify.com',
    ],
    keywords: [
      'video',
      'music',
      'podcast',
      'movie',
      'film',
      'song',
      'album',
      'playlist',
      'trailer',
      'watch',
      'stream',
    ],
    tags: ['media'],
  },
  {
    category: 'Social',
    hosts: [
      'x.com',
      'twitter.com',
      'instagram.com',
      'linkedin.com',
      'facebook.com',
      'threads.net',
      'bsky.app',
      'mastodon.social',
      'reddit.com',
    ],
    keywords: ['social', 'community', 'forum', 'tweet', 'profile', 'followers'],
    tags: ['social'],
  },
  {
    category: 'Shopping',
    hosts: [
      'amazon.com',
      'amazon.in',
      'amazon.co.uk',
      'amazon.de',
      'amazon.ca',
      'ebay.com',
      'ebay.in',
      'etsy.com',
      'flipkart.com',
      'myntra.com',
      'walmart.com',
      'target.com',
      'bestbuy.com',
      'aliexpress.com',
      'shopify.com',
    ],
    keywords: ['buy', 'shop', 'cart', 'price', 'deal', 'store', 'product', 'discount', 'order'],
    tags: ['shopping'],
  },
  {
    category: 'Finance',
    hosts: [
      'stripe.com',
      'paypal.com',
      'wise.com',
      'coinbase.com',
      'binance.com',
      'robinhood.com',
      'chase.com',
      'hdfcbank.com',
      'icicibank.com',
      'sbi.co.in',
      'zerodha.com',
      'groww.in',
      'moneycontrol.com',
      'investopedia.com',
    ],
    keywords: [
      'finance',
      'invest',
      'bank',
      'crypto',
      'stock',
      'money',
      'tax',
      'budget',
      'payment',
      'portfolio',
      'trading',
      'loan',
      'insurance',
    ],
    tags: ['finance'],
  },
  {
    category: 'Travel',
    hosts: [
      'booking.com',
      'airbnb.com',
      'expedia.com',
      'makemytrip.com',
      'cleartrip.com',
      'tripadvisor.com',
      'maps.google.com',
      'maps.app.goo.gl',
      'uber.com',
      'lyft.com',
      'rome2rio.com',
      'skyscanner.net',
      'kayak.com',
    ],
    keywords: ['travel', 'flight', 'hotel', 'trip', 'tourism', 'booking', 'map', 'directions', 'itinerary', 'visa', 'train'],
    tags: ['travel'],
  },
  {
    category: 'Food',
    hosts: [
      'allrecipes.com',
      'seriouseats.com',
      'zomato.com',
      'swiggy.com',
      'yelp.com',
      'doordash.com',
      'ubereats.com',
      'foodnetwork.com',
      'bbcgoodfood.com',
    ],
    keywords: ['recipe', 'food', 'restaurant', 'cook', 'cuisine', 'menu', 'cafe', 'coffee', 'baking'],
    tags: ['food'],
  },
  {
    category: 'Health',
    hosts: [
      'webmd.com',
      'healthline.com',
      'mayoclinic.org',
      'who.int',
      'nih.gov',
      'strava.com',
      'myfitnesspal.com',
      'headspace.com',
      'calm.com',
      'fitbit.com',
    ],
    keywords: ['health', 'fitness', 'workout', 'doctor', 'medicine', 'nutrition', 'yoga', 'sleep', 'diet', 'exercise'],
    tags: ['health'],
  },
  {
    category: 'Reading',
    hosts: [
      'medium.com',
      'substack.com',
      'nytimes.com',
      'bbc.com',
      'theguardian.com',
      'theverge.com',
      'wired.com',
      'techcrunch.com',
      'arstechnica.com',
      'news.ycombinator.com',
      'longreads.com',
      'getpocket.com',
      'arxiv.org',
      'goodreads.com',
    ],
    keywords: ['blog', 'article', 'news', 'essay', 'magazine', 'story', 'newsletter', 'read', 'journal', 'paper'],
    tags: ['reading'],
  },
  {
    category: 'Reference',
    hosts: [
      'wikipedia.org',
      'britannica.com',
      'dictionary.com',
      'thesaurus.com',
      'archive.org',
      'google.com',
      'bing.com',
      'duckduckgo.com',
      'wolframalpha.com',
      'quora.com',
      'imdb.com',
    ],
    keywords: ['reference', 'definition', 'wiki', 'encyclopedia', 'dictionary', 'meaning', 'archive', 'search'],
    tags: ['reference'],
  },
]

const TAG_RULES: Array<{ tag: string; words: string[] }> = [
  { tag: 'react', words: ['react', 'reactjs'] },
  { tag: 'nextjs', words: ['next.js', 'nextjs'] },
  { tag: 'typescript', words: ['typescript'] },
  { tag: 'javascript', words: ['javascript'] },
  { tag: 'python', words: ['python'] },
  { tag: 'rust', words: ['rust-lang', 'rustlang'] },
  { tag: 'open-source', words: ['open source', 'opensource', 'open-source'] },
  { tag: 'api', words: ['api'] },
  { tag: 'docs', words: ['documentation', 'docs'] },
  { tag: 'tutorial', words: ['tutorial'] },
  { tag: 'research', words: ['research', 'arxiv'] },
  { tag: 'paper', words: ['paper', 'papers'] },
  { tag: 'video', words: ['youtube', 'video'] },
  { tag: 'podcast', words: ['podcast'] },
  { tag: 'design', words: ['design', 'figma'] },
  { tag: 'ui', words: ['ui', 'user interface'] },
  { tag: 'ai', words: ['artificial intelligence', 'llm', 'gpt', 'openai', 'anthropic', 'machine learning'] },
  { tag: 'startup', words: ['startup', 'founder'] },
  { tag: 'security', words: ['security', 'vulnerability'] },
  { tag: 'database', words: ['database', 'postgres', 'sql'] },
  { tag: 'cloud', words: ['cloud', 'aws', 'vercel'] },
  { tag: 'figma', words: ['figma'] },
  { tag: 'github', words: ['github'] },
  { tag: 'notion', words: ['notion'] },
  { tag: 'youtube', words: ['youtube', 'youtu.be'] },
  { tag: 'spotify', words: ['spotify'] },
]

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase()
  } catch {
    return ''
  }
}

function hostMatches(host: string, candidate: string): boolean {
  return host === candidate || host.endsWith(`.${candidate}`)
}

export interface ClassifyInput {
  title: string
  url: string
  folderPath?: string
}

export function classifyBookmark(input: ClassifyInput): Classification {
  const host = hostOf(input.url)
  const haystack = `${input.title} ${input.url} ${input.folderPath ?? ''}`.toLowerCase()
  const tokens = new Set(haystack.split(/[^a-z0-9]+/).filter(Boolean))
  const matches = (word: string) =>
    word.includes(' ') || word.includes('-') || word.includes('.')
      ? haystack.includes(word)
      : tokens.has(word)

  let rule = RULES.find((candidate) =>
    candidate.hosts.some((candidateHost) => hostMatches(host, candidateHost)),
  )

  if (!rule) {
    let bestScore = 0
    for (const candidate of RULES) {
      let score = 0
      for (const keyword of candidate.keywords) {
        if (matches(keyword)) score += 1
      }
      if (score > bestScore) {
        bestScore = score
        rule = candidate
      }
    }
  }

  const category: Category = rule ? rule.category : 'Other'
  const tags: string[] = []
  if (rule) tags.push(...rule.tags)
  for (const tagRule of TAG_RULES) {
    if (tags.length >= 5) break
    if (tagRule.words.some((word) => matches(word))) tags.push(tagRule.tag)
  }
  if (tags.length === 0) {
    tags.push(category === 'Other' ? 'other' : category.toLowerCase().replace(/[^a-z0-9]+/g, '-'))
  }

  return { category, tags: [...new Set(tags)].slice(0, 5) }
}

export function mergeTags(existing: string[], generated: string[], limit = 10): string[] {
  const result = [...existing]
  const seen = new Set(existing.map((tag) => tag.toLowerCase()))
  for (const tag of generated) {
    if (result.length >= limit) break
    const key = tag.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    result.push(tag)
  }
  return result
}
