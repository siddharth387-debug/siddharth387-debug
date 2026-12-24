// All the words on the profile live here. Edit this file and push — the
// GitHub Action re-renders every animated section from it.

export default {
  login: "siddharth387-debug",
  links: {
    portfolio: "https://siddharth387-debug.github.io/",
    linkedin: "https://www.linkedin.com/in/siddharth-k-b0a118340/",
    email: "mailto:personalsiddharth387@gmail.com",
  },

  terminal: [
    { cmd: "whoami", out: ["Siddharth K — Full-Stack Software Engineer · Chennai, IN"] },
    {
      cmd: "cat education.txt",
      out: ["MCA  @ Thiagarajar College of Engineering (2025–27) · CGPA 8.47", "B.Sc. Information Technology · CGPA 7.62"],
    },
    { cmd: "ls ./focus", out: ["full-stack/  security-rbac/  testing-devops/  applied-llm/"] },
    { cmd: "echo $STATUS", out: ["Open to Full-Stack · Backend · Applied-AI roles  ✓ remote ✓ relocate"] },
  ],

  board: [
    { value: "6", label: "SYSTEMS SHIPPED" },
    { value: "4", label: "LIVE DEPLOYMENTS" },
    { value: "350+", label: "FACULTY SERVED" },
    { value: "8.47", label: "MCA CGPA" },
  ],

  stack: [
    { title: "LANGUAGES", color: "#2de2e6", items: ["TypeScript", "JavaScript", "Python", "PHP", "SQL", "C / C++"] },
    { title: "FRONTEND", color: "#ff71ce", items: ["React 18/19", "Vite", "Tailwind CSS", "MapLibre GL", "Chrome MV3", "HTML5 / CSS3"] },
    { title: "BACKEND & SECURITY", color: "#b967ff", items: ["Node.js", "Express", "REST APIs", "OAuth 2.0", "JWT (HTTP-only)", "RBAC", "HMAC-SHA256"] },
    { title: "DATA & CACHING", color: "#05ffa1", items: ["MongoDB", "Mongoose", "MySQL (3NF)", "PDO", "Spatial TTL cache"] },
    { title: "TESTING & DEVOPS", color: "#ffb86c", items: ["Jest", "Supertest", "tsx --test", "Docker Compose", "GitHub Actions", "Vercel", "Render"] },
    { title: "APPLIED LLM", color: "#01cdfe", items: ["Gemini function calling", "Groq Cloud", "Fallback cascades", "Guardrails", "JSON contracts"] },
  ],

  projects: [
    {
      key: "appraisal",
      accent: "#2de2e6",
      title: "Faculty Appraisal System",
      tagline: "Institution-wide appraisal & governance portal for TCE",
      pinDesc: "5-role, 4-stage appraisal portal for 350+ faculty across 16 departments with OAuth, ERP sync & Gemini fallback.",
      live: "https://tfpep.tceapps.in/",
      repo: "https://github.com/siddharth387-debug/Tce-apprisal",
      highlights: [
        "Faculty → HoD → IQAC → Registrar → Principal approval chain",
        "@tce.edu OAuth, single-session lock, 15-min auto-save, ERP sync",
        "3-model Gemini fallback cascade rescued a production outage",
      ],
      metrics: [
        { value: "350+", label: "FACULTY" },
        { value: "16", label: "DEPARTMENTS" },
        { value: "61", label: "ONBOARDED LIVE" },
      ],
      chips: ["MERN", "OAuth 2.0", "5-role RBAC", "HMAC-SHA256", "Gemini"],
    },
    {
      key: "terragrid",
      accent: "#05ffa1",
      title: "TerraGrid AI",
      tagline: "Geospatial renewable-energy & grid-interconnection screening",
      pinDesc: "120 km solar, wind & grid-interconnection screening using NASA POWER, NREL, OSM & a 5-tool Gemini orchestrator.",
      live: "https://terragrid-ai.onrender.com/",
      repo: "https://github.com/siddharth387-debug/TerraGrid",
      highlights: [
        "Live NASA POWER · NREL · OpenStreetMap Overpass data",
        "Gemini 5-tool function-calling orchestrator with traces",
        "LIVE vs MODELED provenance, spatial cache, rate limits, tests",
      ],
      metrics: [
        { value: "120km", label: "SCAN RADIUS" },
        { value: "5", label: "GEMINI TOOLS" },
        { value: "250", label: "CACHED CELLS" },
      ],
      chips: ["TypeScript", "React 19", "MapLibre GL", "Express", "Gemini"],
    },
    {
      key: "sceneseed",
      accent: "#ff71ce",
      title: "SceneSeed",
      tagline: "Voice-first multilingual storyboard desk for Indian creators",
      pinDesc: "Multilingual voice-to-storyboard desk (EN, Tamil, Hindi, Tanglish & Hinglish) with SVG scenes & Docker Compose.",
      live: "https://sceneseed-ten.vercel.app/",
      repo: "https://github.com/siddharth387-debug/sceneseed",
      highlights: [
        "Speak in English, Tamil, Hindi, Tanglish or Hinglish",
        "Zero-key SVG storyboard renderer in 16:9 and 9:16",
        "Docker Compose stack with offline JSON persistence fallback",
      ],
      metrics: [
        { value: "3", label: "LANGUAGES" },
        { value: "2", label: "ASPECT RATIOS" },
        { value: "3", label: "CONTAINERS" },
      ],
      chips: ["React 18", "Node.js", "MongoDB 7", "Web Speech API", "Docker"],
    },
    {
      key: "rowl",
      accent: "#b967ff",
      title: "Rowl AI",
      tagline: "Mental wellness & reflection platform powered by Groq",
      pinDesc: "Mental wellness MERN app with ~280 ms Groq Llama inference, safety guardrails, Razorpay & 11 tests.",
      live: "https://rowl-ai-pink.vercel.app/",
      repo: "https://github.com/siddharth387-debug/rowl-ai",
      highlights: [
        "Groq Llama inference with non-clinical prompt guardrails",
        "HTTP-only JWT sessions and signed Razorpay webhooks",
        "9 backend + 2 frontend automated integration tests",
      ],
      metrics: [
        { value: "~280ms", label: "INFERENCE" },
        { value: "6", label: "MODULES" },
        { value: "11", label: "TESTS" },
      ],
      chips: ["MERN", "Groq Cloud", "Razorpay", "Jest", "Supertest"],
    },
    {
      key: "flowstate",
      accent: "#ffb86c",
      title: "FlowState Lo-Fi",
      tagline: "Hands-free beat-drop looping for YouTube lo-fi mixes",
      pinDesc: "Manifest V3 Chrome extension with 10 phonetic voice commands, A-B beat looping, auto-ducking & headset hooks.",
      live: null,
      repo: "https://github.com/siddharth387-debug/flowstate-lofi",
      highlights: [
        "Voice + hotkey control: loop, replay & bookmark drops",
        "Phonetic-skeleton + Levenshtein voice command classifier",
        "Auto-ducking, CSP-safe Trusted Types, headset MediaSession",
      ],
      metrics: [
        { value: "10", label: "VOICE COMMANDS" },
        { value: "20%", label: "AUTO-DUCK" },
        { value: "MV3", label: "MANIFEST" },
      ],
      chips: ["Chrome MV3", "JavaScript", "Web Speech", "MediaSession"],
    },
    {
      key: "servehub",
      accent: "#01cdfe",
      title: "ServeHub",
      tagline: "Community service marketplace for local skill sharing",
      pinDesc: "Multi-role community service marketplace on a 3NF MySQL schema with PDO prepared queries, CSRF & session RBAC.",
      live: null,
      repo: "https://github.com/siddharth387-debug/serviceMarketplace",
      highlights: [
        "Multi-role marketplace: listings, bookings, dashboards",
        "Bcrypt hashing, CSRF tokens, PDO prepared statements",
        "Transactional booking workflow on a 3NF MySQL schema",
      ],
      metrics: [
        { value: "3NF", label: "SCHEMA" },
        { value: "PDO", label: "QUERIES" },
        { value: "RBAC", label: "SESSIONS" },
      ],
      chips: ["PHP", "MySQL", "PDO", "Sessions", "CSRF"],
    },
  ],

  footer: {
    sign: "LET'S BUILD SOMETHING GREAT",
    sub: "Full-Stack · Backend · Applied-AI roles — Remote · Chennai · Open to relocate",
  },
};
