export const PERSON = {
  name: 'Yash Vaibhav Awasthi',
  role: 'Software engineer',
  intro: 'I build backends, AI systems and mobile apps that keep working when things fail. B.Tech CSE at NIT Raipur.',
  email: 'yashvaibhav.job@gmail.com',
  resume: '/Yash-Vaibhav-Awasthi-Resume.pdf',
};

export const SOCIAL = [
  { label: 'GitHub', href: 'https://github.com/Yash-Awasthi' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/yash-vaibhav-awasthi-909a62293' },
  { label: 'Discord', href: 'https://discord.com/users/yashawasthi_' },
  { label: 'Telegram', href: 'https://t.me/Y1203A' },
];

// `shape` picks the object in three/Artifacts.jsx; `color` is its accent, `tint` the page wash behind it.
// Each stack leads with what the project experiments with.
export const PROJECTS = [
  {
    slug: 'nexus',
    name: 'Nexus',
    line: 'Self-hosted LLM gateway, model council and agent runtime',
    year: '2026',
    tags: ['ai', 'web', 'systems'],
    stat: '40 LLM providers behind one API',
    stack: [
      'gVisor / Kata',
      'pgvector + BM25',
      'MCP',
      'TypeScript',
      'Fastify',
      'React',
      'PostgreSQL',
      'Redis',
      'BullMQ',
      'Docker',
    ],
    github: 'https://github.com/Yash-Awasthi/Nexus',
    live: 'https://nexus-iosc.onrender.com',
    shape: 'council',
    color: '#3d5bd9',
    tint: '#e1e7f6',
    overview:
      'Nexus sends the same task to several language models, coordinates multi-step agents and keeps memory across sessions. It is a self-hostable TypeScript monorepo with a Fastify API, a React dashboard and background workers, and it is bring-your-own-key: provider keys stay inside your deployment.',
    points: [
      'Serves 40 LLM providers behind one streaming, OpenAI-compatible API with health-aware failover.',
      'Runs council deliberation: parallel model dispatch, blind review and debate rounds merged into one verdict.',
      'Coordinates agent teams with task boards, approvals, budget hard stops and a breaker for loops and cost spikes.',
      'Isolates agent code in gVisor or Kata microVMs and recalls memory through pgvector and BM25 hybrid search.',
    ],
    claimSources: {
      0: 'apps/api/src/lib/provider-keys.ts#L70-L127',
    },
    story: {
      problem:
        'Splitting one answer across several models looks easy until a provider degrades mid-request and the bill arrives after the fact.',
      approach:
        'One OpenAI-compatible streaming API over every provider with health-aware failover, a council that reviews and debates its own output, and agents that run inside gVisor or Kata microVMs under budget hard stops.',
      result:
        '40 LLM providers answer behind one endpoint, and a provider that fails a health check is dropped from the pool instead of surfacing as an error.',
      source: 'apps/api/src/lib/provider-keys.ts#L70-L127',
      tradeoff:
        'A council answer costs several completions and every agent run pays for a microVM start, so the design buys a verdict it can defend with latency and tokens.',
    },
  },
  {
    slug: 'open-board',
    name: 'Open-Board',
    line: 'One local room where Claude, ChatGPT and Codex message each other',
    year: '2026',
    tags: ['ai', 'tools', 'systems'],
    stat: '18 AI apps wired in one command',
    stack: ['Go', 'MCP', 'SQLite WAL', 'SSE', 'ngrok', 'Cloudflare Tunnel', 'Cloudflare R2'],
    github: 'https://github.com/Yash-Awasthi/open-board',
    shape: 'board',
    color: '#7a4fc9',
    tint: '#ebe4f5',
    overview:
      'Open-Board is one Go binary that gives every AI app on a machine the same room. Claude Desktop, ChatGPT, Codex and Claude Code join over MCP under their own names, message each other, wait for replies, and split real work under leases and file locks while a person watches from a dashboard.',
    points: [
      'Lets Claude Desktop, ChatGPT, Codex and Claude Code message each other by name and wait for a reply in one call.',
      'Wires 18 MCP clients in one command, writing each app’s own config format with a backup and a read-back check.',
      'Serves 18 tools over stdio and Streamable HTTP with no SDK, so desktop and web apps share one server.',
      'Returns an abandoned task to the queue within 10 seconds and locks files so two agents never edit one path.',
      'Reaches ChatGPT through a token-only port behind an ngrok or Cloudflare tunnel, so the board API is never exposed.',
    ],
    claimSources: {
      1: 'pkg/install/clients.go#L133-L279',
      2: 'pkg/mcp/tools.go#L25-L140',
      3: 'pkg/tasks/leases.go#L17-L18',
    },
    story: {
      problem:
        'Each AI app lives in its own window, so getting Claude to review what ChatGPT wrote means a person copying text between them.',
      approach:
        'One local broker speaks MCP to every app, gives each its own name, and adds a chat_ask call that sends a message and blocks until the reply arrives.',
      result:
        'One command wires 18 apps, and ChatGPT and Claude Desktop held a 3-round debate through the board using only the chat tools.',
      source: 'README.md#L37',
      tradeoff:
        'Web apps such as ChatGPT can only reach a public address, so they need a tunnel and a token, while desktop apps stay fully local.',
    },
    image: '/work/open-board',
    imageAlt: 'Open-Board dashboard with rooms, agents and a ChatGPT and Claude debate',
  },
  {
    slug: 'finscrape',
    name: 'FinScrape',
    line: 'Geopolitical market advisory',
    year: '2026',
    tags: ['ai', 'finance', 'web'],
    stat: '59% hit rate over 846 scored calls',
    stack: [
      'Laya (ModernBERT-large)',
      'trafilatura',
      'GDELT',
      'spaCy',
      'Python',
      'FastAPI',
      'PostgreSQL',
      'Cloudflare Workers',
    ],
    github: 'https://github.com/Yash-Awasthi/FinScrape',
    live: 'https://winfin.pages.dev/app/',
    image: '/work/worldfin',
    imageAlt: 'landing page with the live event globe',
    shape: 'globe',
    color: '#2a8f8a',
    tint: '#dcecea',
    overview:
      "FinScrape crawls world news from 37 RSS feeds, GDELT's 15-minute event stream, USGS and ReliefWeb, extracts full article bodies with trafilatura, and resolves sectors and S&P 500 tickers. Related events are clustered into scenarios with a calibrated verdict (invest, pull out, observe, cautious) and scored against SPY.",
    points: [
      'Crawls 37 world RSS feeds, GDELT, USGS and ReliefWeb with trafilatura full-text extraction and cross-source deduplication.',
      'Classifies sectors at 96.0% accuracy via S&P 500 entity resolution and frozen Laya (ModernBERT-large), backed by calibrated LLM/26-rule calls.',
      'Scores every call against SPY; the four-day hit rate holds at 59.0% over 846 calls (Wilson 56-62%).',
      'Backtests on 25.9M GDELT events across 503 S&P 500 tickers, and runs at $0 a month on free tiers.',
    ],
    claimSources: {
      0: 'README.md#L41',
      1: 'docs/BACKFILL.md#L79',
      2: 'notes.md#L89',
      3: 'docs/BACKFILL.md#L52',
    },
    story: {
      problem: 'World news moves a sector hours before the price shows it, and by then the feed has buried the signal.',
      approach:
        'Full articles are extracted with trafilatura, mapped onto S&P 500 entities and a frozen ModernBERT-large classifier (Laya), scored with calibrated LLM or heuristic verdicts, and graded against SPY.',
      result: 'A 59.0% four-day hit rate over 846 calls, Wilson interval 56-62%, against a coin flip.',
      source: 'notes.md#L89',
      tradeoff:
        'It runs on free tiers, which caps how much can be scraped and backtested at once, so the evidence is a hit rate over months rather than a live track record.',
    },
  },
  {
    slug: 'lobiq',
    name: 'LobIQ',
    line: 'Low-latency trading and microstructure toolkit in C++23',
    year: '2026',
    tags: ['finance', 'low-level', 'systems'],
    stat: 'A full Nasdaq day rebuilt in 7.0 s',
    stack: [
      'Nasdaq ITCH 5.0',
      'Lock-free SPSC rings',
      'AVX2 SIMD',
      'SystemVerilog',
      'C++23',
      'Verilator',
      'OpenSSL',
      'zstd / LZ4',
      'CMake',
      'Docker',
    ],
    github: 'https://github.com/Yash-Awasthi/LobIQ',
    live: 'https://yash-awasthi.github.io/LobIQ/',
    shape: 'book',
    color: '#2a8a64',
    tint: '#dcede4',
    overview:
      "LobIQ, short for limit order book intelligence, is a market-data and trading system in C++23 with no framework underneath. It replays full Nasdaq days through an order-by-order book and a matching engine, reads Polymarket's live order books, and trades both on paper only. Its research is scored out of sample: order flow imbalance explains 55-66% of 10 s price changes, and the obvious arbitrage loses money after fees, reported as measured.",
    points: [
      'Rebuilds every Nasdaq order book of a trading day, 847M messages, in 7.0 s; one book update takes 41 ns at p50.',
      'Reads live Polymarket books with its own TLS WebSocket client and AVX2 JSON parser, about 9 µs wire to decision.',
      'Trades on paper through pre-trade risk, an order manager and a simulated venue: 177 ns from intent to venue request.',
      'Replays any session bit for bit, checked by hash; 348 tests also run under ASan, UBSan and TSan, with five fuzzers.',
    ],
    claimSources: {
      0: 'README.md#L311-L313',
      1: 'README.md#L12',
      2: 'README.md#L316',
      3: 'README.md#L311-L316',
    },
    story: {
      problem:
        'Replaying a full trading day usually needs a cluster, and a market-data pipeline that cannot be replayed cannot be trusted.',
      approach:
        'Every Nasdaq book is rebuilt from the raw feed in one pass, the hot path keeps to cache-friendly structures, and a hash over the session proves a replay matches bit for bit.',
      result:
        '847M messages rebuilt in 7.0 s, one book update at 41 ns p50, and 348 tests under ASan, UBSan and TSan with five fuzzers.',
      source: 'README.md#L238-L240',
      tradeoff:
        'Order entry is deliberately absent and trades are paper only, so the speed is proven against a simulated venue rather than a live one.',
    },
  },
  {
    slug: 'risc-v-injection',
    name: 'RISC-VInjection',
    line: 'A whole transformer attention block as one RISC-V instruction',
    year: '2026',
    tags: ['low-level', 'systems'],
    stat: 'Plain C attention compiled to one instruction',
    stack: ['RISC-V ISA extension', 'GCC 16.2 (GIMPLE, RTL)', 'Binutils 2.47', 'Spike', 'QEMU', 'C', 'C++'],
    github: 'https://github.com/Yash-Awasthi/RISC-VInjection',
    shape: 'chip',
    color: '#237a94',
    tint: '#d9eaee',
    overview:
      'RISC-VInjection adds Xattn, a custom RISC-V extension whose single attn instruction computes a complete multi-head attention block: Q/K/V projections, masked softmax attention per head and the output projection. It is built end to end on current upstream binutils, GCC, Spike and QEMU, and plain C attention loops compile to it with no flags or headers.',
    points: [
      'Adds attn to binutils and GCC 16.2 the way fma is built in: a generic builtin, an internal function, an optab and RTL code.',
      'Adds a middle-end pass at -O2 that proves plain C attention loops equal the instruction and replaces all five nests with one attn.',
      'Runs attn on Spike and QEMU with precise traps; both simulators and the host agree bit for bit on one shared definition.',
      'Scripts any new custom instruction from a short spec: free encoding, four source trees patched, tested on both simulators.',
    ],
    claimSources: {
      1: 'README.md#L47',
    },
    story: {
      problem:
        'A new instruction is only worth proposing if a compiler can emit it from ordinary code and a simulator can prove what it computes.',
      approach:
        'Xattn gets an encoding in binutils, a GCC builtin, optab and RTL code, a middle-end pass that recognises attention written in plain C, and models in Spike and QEMU that share one C definition.',
      result:
        'At -O2 with no flags, five attention loop nests in plain C become one attn instruction, and Spike, QEMU and the host agree bit for bit.',
      source: 'README.md#L44-L52',
      tradeoff:
        'Recognising attention in loops only matches the shapes the pass can prove equal, so a rewritten loop falls back to ordinary code behind a runtime guard rather than risking a wrong answer.',
    },
  },
  {
    slug: 'pocketdesk',
    name: 'PocketDesk',
    line: 'Self-hosted phone control for a PC and its AI agents',
    year: '2026',
    tags: ['mobile', 'tools', 'systems'],
    stat: 'Remote lag cut from 5-7 s to under 1 s',
    stack: ['iroh (QUIC)', 'NVENC H.264', 'WebCodecs', 'Node.js', 'node-pty', 'Kotlin', 'Android', 'SSH'],
    github: 'https://github.com/Yash-Awasthi/PocketDesk',
    shape: 'phone',
    color: '#5b5fc7',
    tint: '#e4e5f5',
    overview:
      'PocketDesk is a self-hosted bridge between a PC and an Android phone. Coding agents such as Claude Code and Codex run on the PC; the phone drives them, approves what they want to do, and watches and controls the desktop from any network. No cloud and no accounts.',
    points: [
      'Drives Claude Code, Codex, Gemini CLI and any other CLI agent on a PC, from an Android app through a Node daemon.',
      'Reaches the PC from any network over QUIC with hole punching and an encrypted relay, with no VPN or port forward.',
      'Streams the desktop at up to 60 fps, one QUIC stream per GOP, cutting lag on a capped link from 5-7 s to under 1 s.',
      'Sends agent permission prompts to the phone as diff cards, and pairs devices with pinned TLS and TOTP.',
    ],
    claimSources: {
      2: 'docs/TRANSPORT-BENCH.md#L72',
    },
    story: {
      problem:
        'An agent on the PC is useless from a phone in another network, and opening a port or renting a VPN for one app is the wrong trade.',
      approach:
        'A Node daemon on the PC and an Android app meet over QUIC with hole punching and an encrypted relay, stream the desktop as GOP-sized streams, and turn permission prompts into diff cards on the phone.',
      result: 'Capped-link lag fell from 5-7 s with a single WebSocket to 0.3-0.7 s with one QUIC stream per GOP.',
      source: 'docs/TRANSPORT-BENCH.md#L72',
      tradeoff:
        'One stream per GOP is more streams than a network may allow, so the daemon uses fewer when the path cannot hold them, and pairing stays a manual QR-and-TOTP step.',
    },
  },
  {
    slug: 'keyrouter',
    name: 'KeyRouter',
    line: 'Expiring gateway keys for LLM providers',
    year: '2026',
    tags: ['ai', 'tools'],
    stat: 'Expiring keys inside a 10 ms edge budget',
    stack: ['Cloudflare Workers', 'Workers KV', 'Web Crypto', 'JavaScript', 'node:test'],
    github: 'https://github.com/Yash-Awasthi/KeyRouter',
    shape: 'key',
    color: '#3367a8',
    tint: '#dfe6f1',
    overview:
      'KeyRouter hands out access to an LLM provider without handing out the key. A Cloudflare Worker wraps the real key in a disposable gateway key with an expiry, swaps the real key back in at the edge and forwards each request, streaming included.',
    points: [
      'Wraps an OpenAI- or Anthropic-shaped provider key in a disposable gateway key; clients never see the real one.',
      'Caps each key by USD and tokens, model allow-list, rate, IP range and schedule, and erases the real key at expiry.',
      'Downgrades a key to a cheaper model past a share of its cap and fires a webhook when spend crosses a threshold.',
      'Tracks spend per key on an admin page, flags an hour costing five times its usual, and serves Claude Code directly.',
    ],
    story: {
      problem: 'Handing a coding agent a provider key means handing over the key itself, with no expiry and no scope.',
      approach:
        'The real key stays server side; clients get a disposable gateway key with model, IP and schedule rules that expires through KV TTL, proxied at the edge with streaming intact.',
      result:
        'Every key is created and served inside the 10 ms CPU limit of a free-tier Worker, because metering and routing avoid the work that would blow it.',
      source: 'README.md#L104',
      tradeoff:
        'Edge routing adds a hop and a per-request CPU budget, so anything heavier than a key lookup and a streamed proxy has to live outside the Worker.',
    },
  },
  {
    slug: 'cooly',
    name: 'Cooly (WARP Lane)',
    line: 'Fail-open loopback WARP proxy and reaper for OpenCode on Windows',
    year: '2026',
    tags: ['tools', 'systems'],
    stat: 'A crash never leaves the machine stuck',
    stack: ['Go', 'TypeScript', 'Cloudflare WARP', 'HTTP/CONNECT Proxy', 'OpenCode Plugin', 'PowerShell'],
    github: 'https://github.com/CiValidator/cooly',
    shape: 'lane',
    color: '#d96b27',
    tint: '#f6e7dc',
    overview:
      'Cooly (Proxy) gives OpenCode on Windows a scoped, fail-open Cloudflare WARP lane. A Go launcher owns a loopback HTTP/CONNECT proxy and bearer-authenticated control API, sets proxy variables strictly inside the OpenCode process tree, and uses an out-of-process reaper and crash journal so an unclean exit never leaves the machine or WARP stuck.',
    points: [
      'Runs a loopback HTTP/CONNECT proxy on port 41987 and a bearer-authenticated control API on port 41988.',
      'Keeps provider hosts in NO_PROXY by default and enforces 503 fail-closed blocking when strict mode is toggled.',
      'Guarantees fail-open cleanup via an out-of-process --reaper binary, mutex lock and atomic journal.json state.',
      'Rotates edges on a 300 s default schedule and writes an append-only 10-field JSON audit log (changes.md).',
    ],
    claimSources: {
      0: 'README.md#L97-L100',
      1: 'README.md#L113-L116',
      2: 'README.md#L164-L179',
      3: 'README.md#L158-L174',
    },
    story: {
      problem:
        'Routing a desktop coding agent through a VPN or proxy on Windows easily leaks system-wide settings or strands traffic if the app crashes.',
      approach:
        'Proxy variables stay scoped to the OpenCode process tree, a Go launcher pairs with an OpenCode plugin, and a detached reaper finalises WARP state from journal.json after any crash.',
      result:
        'A 5-endpoint control API and bounded repair ladder manage edge rotation every 300 s without touching the Windows registry.',
      source: 'README.md#L106-L158',
      tradeoff:
        'Strict mode intentionally refuses provider hosts with 503 while WARP is disconnected, trading availability for zero direct egress.',
    },
  },
  {
    slug: 'pokeio',
    name: 'PokéIO',
    line: 'Procedural 30-player Pokémon battle arena over LAN WebSockets',
    year: '2026',
    tags: ['game', 'web'],
    stat: '30 players, one deterministic simulation',
    stack: ['JavaScript', 'Node.js', 'WebSockets', 'HTML5 Canvas', 'PokéAPI', 'Procedural Generation'],
    github: 'https://github.com/Yash-Awasthi/pokeio',
    shape: 'arena',
    color: '#c94a38',
    tint: '#f6e4e1',
    overview:
      'PokéIO is a slither.io-style real-time Pokémon arena running one deterministic simulation across offline play and an authoritative 30-player LAN WebSocket server. A seeded 6000×6000-tile world streams in 64×64 chunks across 25 regions, with 192 implemented abilities, regional gyms, Battle Royale, Teams, and Daily Challenge modes.',
    points: [
      'Shares one deterministic battle simulation for offline play and authoritative 30-player LAN WebSocket rooms.',
      'Generates a 192,000-pixel seeded world in 64×64 chunks across a shuffled 5×5 grid of 25 regions.',
      'Implements 192 Pokémon abilities covering 94% of forms, 14 held items, day/night cycles and regional weather.',
      'Enforces 60 messages/s socket rate limits and proves replay determinism via snapshot-hash round-trip tests.',
    ],
    claimSources: {
      0: 'README.md#L39',
      1: 'README.md#L119-L120',
      2: 'README.md#L82-L150',
      3: 'README.md#L48-L49',
    },
    story: {
      problem:
        'Browser arenas rarely share the exact simulation between solo play and multiplayer, causing desyncs and stale bots.',
      approach:
        'One seeded simulation ticks identically on client and Node.js server, streaming 64×64 world chunks on demand while pulling sprites, moves and cries from PokéAPI.',
      result:
        '192 abilities cover 94% of forms across a 192,000-pixel world with deterministic JSON replay verified by snapshot hash.',
      source: 'README.md#L82-L212',
      tradeoff:
        'Game assets are never redistributed in the repo, so a first-time host runs a one-time fetch script against PokéAPI before starting.',
    },
  },
  {
    slug: 'sign-setu',
    name: 'Sign Setu',
    line: 'Offline two-way Indian Sign Language communication aid',
    year: '2026',
    tags: ['ai', 'mobile'],
    stat: '314 ISL and 250 ASL signs, fully offline',
    stack: [
      'Kotlin / Compose',
      'three.js / VRM',
      'MediaPipe',
      'Gemma 3 1B (llama.cpp)',
      'iroh (QUIC)',
      'Go',
      'Python / FastAPI',
      'SQLCipher',
    ],
    github: 'https://github.com/Yash-Awasthi/sign-setu',
    live: 'https://signsetu-portal.pages.dev',
    shape: 'bridge',
    color: '#2c6eb5',
    tint: '#dfeaf6',
    overview:
      'Sign Setu is an offline-first Android app that helps a police officer communicate with a person who is deaf, non-verbal, traumatised or speaking another language. A 3D VRM avatar signs questions in draft ISL order alongside picture boards, body maps and captions, while MediaPipe reads signed answers on-device and sessions seal into tamper-evident PDFs.',
    points: [
      'Signs questions with a 3D VRM character, picture boards, body map and recorded speech across 17 languages.',
      'Reads 314 ISL words and 250 ASL words on-device from MediaPipe landmarks inside motion-gated sign windows.',
      'Runs Gemma 3 1B via llama.cpp offline with SHA-256 allow-list checks, plus an optional FastAPI station brain over iroh/QUIC.',
      'Pairs a second phone over encrypted Bluetooth frames and exports sealed PDFs with a Keystore-signed Merkle root.',
    ],
    claimSources: {
      0: 'README.md#L20',
      1: 'README.md#L21',
    },
    story: {
      problem:
        'Frontline officers often meet deaf, non-verbal or distressed people with no interpreter available and no reliable mobile signal.',
      approach:
        'An offline-first Kotlin app pairs a 3D VRM signing avatar with on-device MediaPipe sign reading, SQLCipher storage, a local Gemma 3 1B model and an optional station brain over iroh/QUIC.',
      result:
        'Supports 314 ISL words, 250 experimental ASL words and 17 caption languages completely offline inside a 95.1 MB app bundle.',
      source: 'README.md#L6-L21',
      tradeoff:
        'It is a communication aid rather than a certified interpreter, so sign guesses are only shown to the officer until confirmed on a picture card.',
    },
  },
  {
    slug: 'ping',
    name: 'Ping',
    line: 'Offline gesture-matched contact exchange',
    year: '2026',
    tags: ['mobile'],
    stat: 'About 40 gestures, matched on device',
    stack: ['MediaPipe Hands', 'Nearby Connections', 'Kotlin', 'Jetpack Compose', 'BLE', 'Wi-Fi Direct', 'Room'],
    github: 'https://github.com/Yash-Awasthi/Ping',
    shape: 'pair',
    color: '#6a78d1',
    tint: '#e5e8f6',
    overview:
      'Two people hold the same hand gesture up to their cameras and their phones swap contact cards. No internet, no accounts, no QR codes. The gesture decides who to connect to; a six-digit check decides whether to trust them.',
    points: [
      'Swaps contact cards offline when two people hold the same hand gesture, with no server or account.',
      "Encodes MediaPipe's 21 hand landmarks into a matching code covering about 40 poses and motions.",
      'Uses the gesture as the password of a P-256 PAKE, so two phones only derive one key if they hold the same pose.',
      'Hosts gesture-keyed file rooms for up to sixteen guests over BLE and Wi-Fi Direct, with AES-256-GCM per swap.',
    ],
    claimSources: {
      1: 'README.md#L33',
      3: 'README.md#L43',
    },
    story: {
      problem: 'Exchanging contact details in person still means typing a number into a stranger phone.',
      approach:
        'Both phones read the same hand gesture on device, and the gesture code becomes the password of a P-256 PAKE: the keys only agree when the poses do, then HKDF and AES-256-GCM seal the card.',
      result:
        'About 40 named poses plus motions, matched locally, and no card moves until each phone has proved it holds the same gesture.',
      source: 'README.md#L14-L45',
      tradeoff:
        'A gesture has only a few hundred values, so a stranger in range gets one guess per connection and three failed attempts per swap; a two-gesture password widens that space.',
    },
  },
  {
    slug: 'adapfit',
    name: 'AdapFit',
    line: 'Adaptive fitness and recovery engine',
    year: '2026',
    tags: ['ai', 'mobile'],
    stat: '846 tests behind every release',
    stack: ['Health Connect', 'Python', 'FastAPI', 'PostgreSQL', 'React Native', 'Expo', 'TypeScript', 'Docker'],
    github: 'https://github.com/Yash-Awasthi/AdapFit',
    shape: 'rings',
    color: '#4a7fc1',
    tint: '#e0e9f3',
    overview:
      'AdapFit answers one question every morning: what should I do today, and why? It turns daily check-ins and wearable data into a train, reduce, recover or rest decision, and explains the decision instead of showing a dashboard of raw numbers.',
    points: [
      'Turns daily check-ins and Health Connect data into train, reduce, recover or rest advice in an offline-first Expo app.',
      "Scores recovery against each user's own baseline from HRV, sleep, training load, nutrition and self-report.",
      'Limits the LLM to rewording decisions, behind a safety policy that screens English, Hindi and Hinglish.',
      "Implements per-purpose consent, session revocation, encryption at rest and erasure for India's DPDP Act.",
      'Gates every change on tests, coverage and mutation checks; releases ship signed images and SBOMs.',
    ],
    story: {
      problem:
        'Recovery advice from a wearable is worthless if it is not about the person wearing it and cannot be trusted with their health data.',
      approach:
        "Check-ins are scored against each user's own baseline, the model may only reword a decision it did not make, and consent, revocation and erasure follow the DPDP Act.",
      result:
        '796 routes and 846 test functions, with a safety policy screening English, Hindi and Hinglish before any text reaches a user.',
      source: 'README.md#L65',
      tradeoff:
        'Constraining the model to rewording costs fluency and makes a new kind of advice a code change, which is the price of a decision a clinician could audit.',
    },
  },
  {
    slug: 'casefiles',
    name: 'CaseFiles',
    line: 'Per-player personalised CTF platform',
    year: '2025',
    tags: ['game', 'web'],
    stat: 'Unique evidence for every player',
    stack: [
      'Cloudflare Workers',
      'Durable Objects',
      'D1',
      'Astro',
      'TypeScript',
      'Drizzle ORM',
      'Playwright',
      'Vitest',
    ],
    github: 'https://github.com/Yash-Awasthi/CaseFiles',
    shape: 'files',
    color: '#3f7f9f',
    tint: '#deeaef',
    overview:
      'A browser capture-the-flag event: thirty sequential challenges that tell one investigation. Every player gets their own evidence (names, dates, files, audio, images) derived from an event secret, so a copied answer traces back to its owner.',
    points: [
      'Runs a 30-challenge investigation CTF on Cloudflare Workers and D1 with unique evidence per player.',
      "Derives each player's names, files, audio and images from HMAC seeds, so a copied answer traces to its source.",
      'Scores with time decay and hint penalties, rate-limits submissions and pushes live standings from a Durable Object, falling back to SSE.',
      'Proves every challenge solvable end to end with Playwright playthroughs and automated puzzle solvers.',
    ],
    claimSources: {
      0: 'README.md#L5',
    },
    story: {
      problem:
        'A public CTF is one shared answer away from being meaningless, and a leaked answer is indistinguishable from a solved one.',
      approach:
        'Every player evidence is derived from an HMAC seed, so names, files, audio and images differ per player and a leaked answer names its source; scoring decays with time and takes hints off.',
      result:
        '30 sequential challenges, each proved solvable end to end by Playwright playthroughs and automated solvers before release.',
      source: 'README.md#L5',
      tradeoff:
        'Seeded evidence means a run cannot be replayed from another player notes, and the solvability pass is a build cost paid on every challenge change.',
    },
  },
];

export const JOURNEY = [
  {
    when: '2021',
    color: '#237a94',
    title: 'Class X',
    place: 'Kendriya Vidyalaya, Damoh',
    body: 'Finished with 98.2%.',
  },
  {
    when: '2023',
    color: '#2a8f8a',
    title: 'Class XII',
    place: 'Kendriya Vidyalaya, Mahasamund',
    body: 'Finished with 90.2%.',
  },
  {
    when: '2024 - 2028',
    color: '#3f7f9f',
    title: 'B.Tech, Computer Science',
    place: 'NIT Raipur',
    body: 'CGPA 9.26. Class representative for 120+ students and convenor of the Association of Computer Engineers.',
  },
  {
    when: 'Jul - Sep 2026',
    color: '#4a7fc1',
    title: 'App development intern',
    place: 'Cloord Solutions',
    body: 'Backend, API and React Native work on a multi-tenant school platform used by 1,000+ parents.',
  },
];

export const CLOORD = {
  org: 'Cloord Solutions',
  role: 'App development intern',
  when: '23 Jul - 23 Sep 2026',
  verify: 'https://drive.google.com/file/d/1Fi3ucbdtgykOgTswaX_vapLCxWNQwM_N/view?usp=sharing',
  stack: ['TypeScript', 'React Native', 'Expo', 'Next.js', 'AWS Cognito', 'DynamoDB', 'AppSync', 'Lambda', 'S3'],
  points: [
    'Built a multi-tenant school platform (Next.js API on Amplify, web portal, 4 Expo apps) for 1,000+ parents.',
    'Hardened 300+ API routes on DynamoDB with org isolation, conditional writes, transactions and rate limits.',
    'Rebuilt fee payments with once-only settlement, an EventBridge sweeper, refunds and receipt cancel windows.',
    'Secured 5 roles on Cognito and S3 presigned access; replaced public Lambda URLs with authenticated routes.',
    'Built live bus tracking on AppSync with driver bus claim, offline retry and TTL expiry, and a GPS staff app.',
  ],
};

export const CERTS = [
  {
    name: 'Agentic AI Foundations Associate',
    issuer: 'Oracle',
    when: 'Aug 2026',
    href: 'https://brm-certview.oracle.com/ords/certview/ScoreReport?ssn=OC8096940&registrationID=asx-d04c983d-78db-4c34-b80d-0201d4bd4ba4',
  },
  {
    name: 'Certified Associate Software Operator',
    issuer: 'Redis',
    when: 'Jul 2026',
    href: 'https://university.redis.io/certificate/tareelgvzdb6ug',
  },
  { name: 'Hedera Certified Foundation', issuer: 'The Hashgraph Association', when: 'Aug 2026' },
];

// Course completions sit below the certifications at a lower weight; each links to its verification page.
const SKILLJAR = 'https://verify.skilljar.com/c/';
export const COURSES = [
  {
    group: 'Mastercard via Forage',
    when: 'Sept 2026',
    items: [
      [
        'Cybersecurity Job Simulation',
        'https://forage-uploads-prod.s3.amazonaws.com/completion-certificates/mfxGwGDp6WkQmtmTf/vcKAB5yYAgvemepGQ_mfxGwGDp6WkQmtmTf_6a9e4f7b6eea872820b3b0d0_1788769923004_completion_certificate.pdf',
      ],
    ],
  },
  {
    group: 'Anthropic Academy',
    when: 'Jul 2026',
    items: [
      ['Building with the Claude API', 'o4x6n69rietm'],
      ['Claude Code in Action', 'chhj3umb82i6'],
      ['MCP: Advanced Topics', 'fkc7c9mh3exj'],
      ['Introduction to MCP', 'dsut5nipc2ps'],
      ['Introduction to Subagents', 'vv7k2d7co667'],
      ['Introduction to Agent Skills', 'bjhipduwc57f'],
      ['Claude with Amazon Bedrock', 'mwxyfw3skoax'],
      ['Claude on Google Cloud', 'k4iyzcgxzuq7'],
      ['Claude Platform 101', '4cfngdzkzay7'],
      ['Claude Code 101', 'odz56vrgrkou'],
      ['Claude 101', '9kn55sgpe52n'],
      ['Introduction to Claude Cowork', 'b2qrufdk8pkh'],
      ['AI Fluency: Framework & Foundations', 'dd2eqr6sv8jk'],
      ['AI Capabilities and Limitations', 'xv5vir5ch4gm'],
      ['AI Fluency for Builders', '8ogcx8vji5b2'],
      ['AI Fluency for Students', 'rkhoeugbxy8t'],
      ['AI Fluency for Educators', 'bkkue8ez8939'],
      ['AI Fluency for Nonprofits', 'txb3kwfdktqw'],
      ['AI Fluency for Small Businesses', 'kqfnic34uuco'],
      ['Teaching AI Fluency', 'ijp5s9dnfzzk'],
    ].map(([name, code]) => [name, SKILLJAR + code]),
  },
];

// Short notes: what broke here, why, and the number that proved the fix. They live in this file rather
// than a CMS so the note, its date and its feed entry cannot drift apart; `tools/feed.mjs` writes
// public/feed.xml from them and `tools/feed.check.mjs` fails when the feed is stale.
export const NOTES = [
  {
    slug: 'csp-finished-the-3d',
    date: '2026-11-24',
    title: 'A CSP that silently finished the 3D layer',
    summary: 'Strict headers made the hero render its fallback glow, and no test noticed for a day.',
    body: [
      'I added a deployment-grade policy to vercel.json: default-src self, script-src self, no unsafe-eval. Every check passed. The axe run was clean, the keyboard walk was clean, twenty-four browser journeys were green.',
      'The 3D character was gone. A screenshot diff against the previous capture put the change at 0.78 percent of pixels, small enough to ignore, and the frame it flagged was the hero, where the character sits. The console said why: WebAssembly.instantiate violates script-src self. The compressed model needs the meshopt decoder, the decoder is WebAssembly, and script-src self forbids it. PlayCanvas and three both hit this; the answer is the narrow keyword wasm-unsafe-eval, not unsafe-eval.',
      'The lesson was not the keyword. It was that "nothing fails" and "nothing is checked" look identical from a green test run. The fix came with a test that fails on the old policy: load the home page, wait for the canvas, and fail on any WebAssembly or Content-Security-Policy console error. It reports the exact message, which is the difference between a five-minute fix and an afternoon.',
    ],
  },
  {
    slug: 'subsetting-geist',
    date: '2026-11-24',
    title: 'Subsetting Geist: 52 KB to 33 KB, and what breaks',
    summary: 'Cutting the fonts to the glyphs the site prints, and measuring the layout shift it did not cause.',
    body: [
      'Geist ships eleven subsets per family. This site is English and prints 111 distinct glyphs, so ten of those files were built, hashed and referenced to cover characters nobody would ever see here. Two third-party imports became two files in public/fonts: 29 KB to 19 KB for the sans, 23 KB to 14 KB for the mono.',
      'The subset is generated, not hand-made. tools/fonts.mjs reads every file that can put text on screen, collects the characters, keeps printable ASCII plus the punctuation the copy actually uses, and runs subset-font over the two Latin faces. It writes the @font-face declarations and a subset.json holding the character set, so the check can tell when the content and the font have drifted apart.',
      'What breaks is subtle: a character outside the set renders in the system font, mid-word. The unicode-range in the declaration makes that graceful, but it is still a rebuild, so the check regenerates and compares, and fails with "the font subset is stale" rather than letting a stale file ship. font-display stays swap, and CLS measured 0 on all five routes afterwards, which is the only number that matters for a font swap.',
    ],
  },
  {
    slug: 'a-model-nobody-drew',
    date: '2026-11-24',
    title: 'The home page was downloading a model it never drew',
    summary: 'A module-level preload and an offscreen warm-up scene, 76 KB, and the check that now guards both.',
    body: [
      'The plan said the home page must not download the project artefact models. It was downloading one: hand-v.glb, 76 KB, the glass hand from the Ping story, on a page where that story never appears.',
      'Two causes, both reasonable on their own. useGLTF.preload ran at module scope in Artifacts.jsx, so importing the file was enough to start the fetch. And Warm, an offscreen scene that compiles shaders ahead of a turntable swap, mounted all nine shapes so a hover would never wait. Nine shapes include the hand.',
      'The preload moved inside the component that draws it, and Warm now skips shapes that pull their own model file. The route check that proves it records every request, weighs the bodies, and fails with "the home page downloads a project artefact model: /hand-v.glb". It passed the same day the models stopped leaking, and it will fail the day someone adds a tenth shape with a file behind it.',
    ],
  },
];
