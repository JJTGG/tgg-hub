import { parsePortfolioSnapshot, type PortfolioSnapshot } from "../domain/portfolio-snapshot";

/** Reviewed, public-source-only content candidates. Import creates drafts, never publication. */
const seedCandidates: readonly {seedKey:string;snapshot:unknown}[] = [
  {
    "seedKey": "initial-catalogue:agore",
    "snapshot": {
      "name": "Agoré",
      "slug": "agore",
      "type": "product",
      "lifecycle": "early_access",
      "summary": "A social platform centred on people, public conversations and private communication.",
      "description": "The public pre-release brings social profiles, posts, discovery, connections and messaging together. Features are evolving; it is not presented as a fully mature service.",
      "attribution": "developed_by_tgg_hub",
      "attributionStatement": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
      "featured": true,
      "categories": [
        "Social",
        "Communication"
      ],
      "technologies": [],
      "industries": [
        "Social networking"
      ],
      "tags": [
        "Product",
        "Early version"
      ],
      "destinations": [
        {
          "label": "Project website",
          "href": "https://agore.vercel.app"
        },
        {
          "label": "Public repository",
          "href": "https://github.com/JJTGG/Agore"
        }
      ],
      "details": {
        "problemAddressed": "A social platform centred on people, public conversations and private communication.",
        "capabilities": [
          "Profiles and social connections",
          "Public posts and conversations",
          "Private messaging and discovery"
        ],
        "availability": "Public pre-release; features are under active development.",
        "accessLinks": [
          "https://agore.vercel.app"
        ],
        "documentation": [
          "https://github.com/JJTGG/Agore"
        ],
        "support": [],
        "releaseInformation": "Public pre-release; features are under active development."
      }
    }
  },
  {
    "seedKey": "initial-catalogue:trading-tools",
    "snapshot": {
      "name": "Trading Tools",
      "slug": "trading-tools",
      "type": "product",
      "lifecycle": "early_access",
      "summary": "Trading decision support for analysis, calculation, planning and risk management.",
      "description": "A standalone workspace for research, calculations, position planning and review. It is not a broker, exchange, signal-selling service or trade execution platform.",
      "attribution": "developed_by_tgg_hub",
      "attributionStatement": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
      "featured": true,
      "categories": [
        "Finance",
        "Productivity"
      ],
      "technologies": [],
      "industries": [
        "Financial technology"
      ],
      "tags": [
        "Product",
        "Early version"
      ],
      "destinations": [
        {
          "label": "Project website",
          "href": "https://trading-tools-xi.vercel.app"
        },
        {
          "label": "Public repository",
          "href": "https://github.com/JJTGG/trading-tools"
        }
      ],
      "details": {
        "problemAddressed": "Trading decision support for analysis, calculation, planning and risk management.",
        "capabilities": [
          "Risk and position-size calculators",
          "Market context and research",
          "Trading planning and review"
        ],
        "availability": "Public development version; not a trading execution service.",
        "accessLinks": [
          "https://trading-tools-xi.vercel.app"
        ],
        "documentation": [
          "https://github.com/JJTGG/trading-tools"
        ],
        "support": [],
        "releaseInformation": "Public development version; not a trading execution service."
      }
    }
  },
  {
    "seedKey": "initial-catalogue:ai-arena",
    "snapshot": {
      "name": "AI Arena",
      "slug": "ai-arena",
      "type": "product",
      "lifecycle": "early_access",
      "summary": "A workspace for comparing responses from multiple AI models.",
      "description": "A bring-your-own-key comparison workspace that lets users compare supported model responses side by side. The repository documents its early OpenAI and Gemini support.",
      "attribution": "developed_by_tgg_hub",
      "attributionStatement": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
      "featured": true,
      "categories": [
        "AI",
        "Developer tools"
      ],
      "technologies": [],
      "industries": [
        "Artificial intelligence"
      ],
      "tags": [
        "Product",
        "Early version"
      ],
      "destinations": [
        {
          "label": "Project website",
          "href": "https://ai-arena-red.vercel.app"
        },
        {
          "label": "Public repository",
          "href": "https://github.com/JJTGG/ai-arena"
        }
      ],
      "details": {
        "problemAddressed": "A workspace for comparing responses from multiple AI models.",
        "capabilities": [
          "Side-by-side model comparison",
          "Bring your own provider keys"
        ],
        "availability": "Public early version; supported providers and features may change.",
        "accessLinks": [
          "https://ai-arena-red.vercel.app"
        ],
        "documentation": [
          "https://github.com/JJTGG/ai-arena"
        ],
        "support": [],
        "releaseInformation": "Public early version; supported providers and features may change."
      }
    }
  },
  {
    "seedKey": "initial-catalogue:clutchtopup",
    "snapshot": {
      "name": "ClutchTopUp",
      "slug": "clutchtopup",
      "type": "product",
      "lifecycle": "in_development",
      "summary": "An independent digital top-up platform under development.",
      "description": "The product is moving beyond game top-ups towards a broader catalogue of digital top-ups and utility services. Availability, payments and fulfilment remain subject to release verification.",
      "attribution": "developed_by_tgg_hub",
      "attributionStatement": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
      "featured": false,
      "categories": [
        "Commerce",
        "Digital top-ups"
      ],
      "technologies": [],
      "industries": [
        "Digital commerce"
      ],
      "tags": [
        "Product",
        "Development"
      ],
      "destinations": [
        {
          "label": "Public repository",
          "href": "https://github.com/JJTGG/clutchtopup"
        }
      ],
      "details": {
        "problemAddressed": "An independent digital top-up platform under development.",
        "capabilities": [
          "Digital top-up catalogue (planned)",
          "Order and payment workflow (development)"
        ],
        "availability": "Development preview only; not a verified public purchase service.",
        "accessLinks": [],
        "documentation": [
          "https://github.com/JJTGG/clutchtopup"
        ],
        "support": [],
        "releaseInformation": "Development preview only; not a verified public purchase service."
      }
    }
  },
  {
    "seedKey": "initial-catalogue:meayu",
    "snapshot": {
      "name": "Meayu",
      "slug": "meayu",
      "type": "product",
      "lifecycle": "in_development",
      "summary": "A platform for creating and sharing personalised digital experiences.",
      "description": "Meayu is designed around gathering meaningful context, preparing a personal experience, reviewing it and approving what is shared. The product remains independent of TGG HUB's organisational platform.",
      "attribution": "developed_by_tgg_hub",
      "attributionStatement": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
      "featured": false,
      "categories": [
        "Personalisation",
        "Productivity"
      ],
      "technologies": [
        "Next.js",
        "React",
        "TypeScript",
        "PostgreSQL"
      ],
      "industries": [
        "Digital experiences"
      ],
      "tags": [
        "Product",
        "Development"
      ],
      "destinations": [
        {
          "label": "Project website",
          "href": "https://meayu.vercel.app"
        },
        {
          "label": "Public repository",
          "href": "https://github.com/JJTGG/meayu"
        }
      ],
      "details": {
        "problemAddressed": "A platform for creating and sharing personalised digital experiences.",
        "capabilities": [
          "Context and experience composition",
          "Review and approval",
          "Sharing approved experiences"
        ],
        "availability": "Under development; the repository describes the intended workflow.",
        "accessLinks": [
          "https://meayu.vercel.app"
        ],
        "documentation": [
          "https://github.com/JJTGG/meayu"
        ],
        "support": [],
        "releaseInformation": "Under development; the repository describes the intended workflow."
      }
    }
  },
  {
    "seedKey": "initial-catalogue:cv-studio",
    "snapshot": {
      "name": "CV Studio",
      "slug": "cv-studio",
      "type": "product",
      "lifecycle": "early_access",
      "summary": "An account-free browser workspace for composing and exporting CVs.",
      "description": "Organise CVs, choose a design, tailor sections and preview changes before printing or exporting a PDF. The repository documents local browser storage and JSON backup support.",
      "attribution": "developed_by_tgg_hub",
      "attributionStatement": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
      "featured": false,
      "categories": [
        "Productivity",
        "Career tools"
      ],
      "technologies": [],
      "industries": [
        "Career development"
      ],
      "tags": [
        "Product",
        "Early version"
      ],
      "destinations": [
        {
          "label": "Project website",
          "href": "https://cv-generator-dusky-ten.vercel.app"
        },
        {
          "label": "Public repository",
          "href": "https://github.com/JJTGG/cv-generator"
        }
      ],
      "details": {
        "problemAddressed": "An account-free browser workspace for composing and exporting CVs.",
        "capabilities": [
          "Multiple local CVs",
          "Template-based editing and preview",
          "JSON backup and print/PDF export"
        ],
        "availability": "Browser workspace available as a public build; no account required.",
        "accessLinks": [
          "https://cv-generator-dusky-ten.vercel.app"
        ],
        "documentation": [
          "https://github.com/JJTGG/cv-generator"
        ],
        "support": [],
        "releaseInformation": "Browser workspace available as a public build; no account required."
      }
    }
  },
  {
    "seedKey": "initial-catalogue:buildtrace",
    "snapshot": {
      "name": "BuildTrace",
      "slug": "buildtrace",
      "type": "product",
      "lifecycle": "in_development",
      "summary": "An open-source project memory and continuity platform for developers.",
      "description": "BuildTrace is intended to preserve project history, decisions, experiments, blockers and resume context in a portable workspace. Its public README identifies the project as pre-implementation.",
      "attribution": "developed_by_tgg_hub",
      "attributionStatement": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
      "featured": false,
      "categories": [
        "Developer tools",
        "Productivity"
      ],
      "technologies": [],
      "industries": [
        "Software engineering"
      ],
      "tags": [
        "Product",
        "Development"
      ],
      "destinations": [
        {
          "label": "Public repository",
          "href": "https://github.com/JJTGG/BuildTrace"
        }
      ],
      "details": {
        "problemAddressed": "An open-source project memory and continuity platform for developers.",
        "capabilities": [
          "Project vault (planned)",
          "Development timeline (planned)",
          "Continuity and offline-first storage (planned)"
        ],
        "availability": "Pre-implementation; not yet a usable application.",
        "accessLinks": [],
        "documentation": [
          "https://github.com/JJTGG/BuildTrace"
        ],
        "support": [],
        "releaseInformation": "Pre-implementation; not yet a usable application."
      }
    }
  },
  {
    "seedKey": "initial-catalogue:ludivon",
    "snapshot": {
      "name": "LUDIVON",
      "slug": "ludivon",
      "type": "product",
      "lifecycle": "in_development",
      "summary": "Mobile gaming support and evidence-backed troubleshooting research.",
      "description": "A mobile game diagnostic and compatibility experience in development. Its initial research-preview flows cover mobile games with explicit evidence provenance and draft diagnostic material.",
      "attribution": "developed_by_tgg_hub",
      "attributionStatement": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
      "featured": false,
      "categories": [
        "Gaming",
        "Support"
      ],
      "technologies": [],
      "industries": [
        "Gaming"
      ],
      "tags": [
        "Product",
        "Development"
      ],
      "destinations": [
        {
          "label": "Project website",
          "href": "https://ludivon.vercel.app"
        },
        {
          "label": "Public repository",
          "href": "https://github.com/JJTGG/LUDIVON"
        }
      ],
      "details": {
        "problemAddressed": "Mobile gaming support and evidence-backed troubleshooting research.",
        "capabilities": [
          "Research-preview game troubleshooting",
          "Evidence provenance and compatibility guidance"
        ],
        "availability": "Research preview; diagnostic claims are drafts, not guaranteed diagnoses.",
        "accessLinks": [
          "https://ludivon.vercel.app"
        ],
        "documentation": [
          "https://github.com/JJTGG/LUDIVON"
        ],
        "support": [],
        "releaseInformation": "Research preview; diagnostic claims are drafts, not guaranteed diagnoses."
      }
    }
  },
  {
    "seedKey": "initial-catalogue:nexvarin",
    "snapshot": {
      "name": "NEXVARIN",
      "slug": "nexvarin",
      "type": "project",
      "lifecycle": "active",
      "summary": "An independent infrastructure engineering initiative.",
      "description": "NEXVARIN explores self-managed infrastructure, build and deployment foundations, operational reliability and greater infrastructure control.",
      "attribution": "developed_by_tgg_hub",
      "attributionStatement": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
      "featured": true,
      "categories": [
        "Infrastructure",
        "Developer tools"
      ],
      "technologies": [
        "PostgreSQL",
        "BuildKit",
        "Podman"
      ],
      "industries": [
        "Infrastructure"
      ],
      "tags": [
        "Project",
        "Development"
      ],
      "destinations": [
        {
          "label": "Public repository",
          "href": "https://github.com/JJTGG/NEXVARIN"
        }
      ],
      "details": {
        "background": "NEXVARIN explores self-managed infrastructure, build and deployment foundations, operational reliability and greater infrastructure control.",
        "objectives": [
          "Build and deployment infrastructure",
          "Self-managed control-plane engineering"
        ],
        "scope": "An independent infrastructure engineering initiative.",
        "tggHubRole": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
        "technologies": [
          "PostgreSQL",
          "BuildKit",
          "Podman"
        ],
        "implementation": "",
        "demonstratedFunctionality": "",
        "outcomes": "Initial engine implementation and integration; not production-ready.",
        "evidence": [
          "https://github.com/JJTGG/NEXVARIN"
        ]
      }
    }
  },
  {
    "seedKey": "initial-catalogue:vortyx",
    "snapshot": {
      "name": "Vortyx",
      "slug": "vortyx",
      "type": "project",
      "lifecycle": "active",
      "summary": "An initiative exploring deterministic proactivity and system behaviour.",
      "description": "Vortyx explores rules, constraints and replaceable model suggestions in autonomous proactivity. The Vortyx-T-0 repository is associated with the initiative.",
      "attribution": "developed_by_tgg_hub",
      "attributionStatement": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
      "featured": false,
      "categories": [
        "AI",
        "Research",
        "Developer tools"
      ],
      "technologies": [],
      "industries": [
        "Artificial intelligence"
      ],
      "tags": [
        "Project",
        "Development"
      ],
      "destinations": [
        {
          "label": "Public repository",
          "href": "https://github.com/JJTGG/Vortyx-T-0"
        }
      ],
      "details": {
        "background": "Vortyx explores rules, constraints and replaceable model suggestions in autonomous proactivity. The Vortyx-T-0 repository is associated with the initiative.",
        "objectives": [
          "Explore deterministic proactivity",
          "Separate rules from model suggestions"
        ],
        "scope": "An initiative exploring deterministic proactivity and system behaviour.",
        "tggHubRole": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
        "technologies": [],
        "implementation": "",
        "demonstratedFunctionality": "",
        "outcomes": "Development initiative; the repository is not proof of a finished product.",
        "evidence": [
          "https://github.com/JJTGG/Vortyx-T-0"
        ]
      }
    }
  },
  {
    "seedKey": "initial-catalogue:testing-ground",
    "snapshot": {
      "name": "Testing Ground",
      "slug": "testing-ground",
      "type": "project",
      "lifecycle": "active",
      "summary": "A reusable environment for controlled technology investigations.",
      "description": "Testing Ground is intended to test external technologies in isolation and preserve observations. Its README identifies the environment as being in early development.",
      "attribution": "developed_by_tgg_hub",
      "attributionStatement": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
      "featured": false,
      "categories": [
        "Research",
        "Developer tools"
      ],
      "technologies": [],
      "industries": [
        "Software engineering"
      ],
      "tags": [
        "Project",
        "Development"
      ],
      "destinations": [
        {
          "label": "Project website",
          "href": "https://testing-ground-gilt.vercel.app"
        },
        {
          "label": "Public repository",
          "href": "https://github.com/JJTGG/testing-ground"
        }
      ],
      "details": {
        "background": "Testing Ground is intended to test external technologies in isolation and preserve observations. Its README identifies the environment as being in early development.",
        "objectives": [
          "Controlled experiments",
          "Evidence and documented observations"
        ],
        "scope": "A reusable environment for controlled technology investigations.",
        "tggHubRole": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
        "technologies": [],
        "implementation": "",
        "demonstratedFunctionality": "",
        "outcomes": "Early development; individual experiments are not implied to be complete.",
        "evidence": [
          "https://github.com/JJTGG/testing-ground"
        ]
      }
    }
  },
  {
    "seedKey": "initial-catalogue:fake-os",
    "snapshot": {
      "name": "Fake OS",
      "slug": "fake-os",
      "type": "project",
      "lifecycle": "active",
      "summary": "A browser-based desktop environment with an installable app shell.",
      "description": "The public repository describes a vanilla web desktop, offline shell, draggable windows and local Notes, Calculator, Files and Settings applications. This description concerns the demonstrated browser project, not a kernel-level operating system.",
      "attribution": "developed_by_tgg_hub",
      "attributionStatement": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
      "featured": false,
      "categories": [
        "Developer tools",
        "Systems"
      ],
      "technologies": [
        "HTML",
        "CSS",
        "JavaScript",
        "IndexedDB",
        "Service Worker"
      ],
      "industries": [
        "Web technology"
      ],
      "tags": [
        "Project",
        "Development"
      ],
      "destinations": [
        {
          "label": "Browser demo",
          "href": "https://jjtgg.github.io/fake-os/"
        },
        {
          "label": "Public repository",
          "href": "https://github.com/JJTGG/fake-os"
        }
      ],
      "details": {
        "background": "The public repository describes a vanilla web desktop, offline shell, draggable windows and local Notes, Calculator, Files and Settings applications. This description concerns the demonstrated browser project, not a kernel-level operating system.",
        "objectives": [
          "Browser desktop demo",
          "Offline app shell",
          "Local desktop-style utilities"
        ],
        "scope": "A browser-based desktop environment with an installable app shell.",
        "tggHubRole": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
        "technologies": [
          "HTML",
          "CSS",
          "JavaScript",
          "IndexedDB",
          "Service Worker"
        ],
        "implementation": "",
        "demonstratedFunctionality": "The public repository describes a vanilla web desktop, offline shell, draggable windows and local Notes, Calculator, Files and Settings applications. This description concerns the demonstrated browser project, not a kernel-level operating system.",
        "outcomes": "Public browser demo; not a kernel-level OS release.",
        "evidence": [
          "https://github.com/JJTGG/fake-os"
        ]
      }
    }
  },
  {
    "seedKey": "initial-catalogue:auren-store",
    "snapshot": {
      "name": "AUREN Store",
      "slug": "auren-store",
      "type": "project",
      "lifecycle": "completed",
      "summary": "An ecommerce storefront demonstration for fashion and lifestyle.",
      "description": "The public demonstration includes a product catalogue, search, category filtering, product detail pages and direct WhatsApp ordering presentation. Listing it does not imply that TGG HUB operates a retailer.",
      "attribution": "developed_by_tgg_hub",
      "attributionStatement": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
      "featured": false,
      "categories": [
        "Commerce",
        "Web development"
      ],
      "technologies": [
        "Next.js",
        "React",
        "TypeScript",
        "Tailwind CSS",
        "Cloudinary"
      ],
      "industries": [
        "Retail"
      ],
      "tags": [
        "Project",
        "Demonstration"
      ],
      "destinations": [
        {
          "label": "Project website",
          "href": "https://auren-store-delta.vercel.app"
        },
        {
          "label": "Public repository",
          "href": "https://github.com/JJTGG/auren-store"
        }
      ],
      "details": {
        "background": "The public demonstration includes a product catalogue, search, category filtering, product detail pages and direct WhatsApp ordering presentation. Listing it does not imply that TGG HUB operates a retailer.",
        "objectives": [
          "Responsive storefront",
          "Catalogue and category filtering",
          "Product detail presentation"
        ],
        "scope": "An ecommerce storefront demonstration for fashion and lifestyle.",
        "tggHubRole": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
        "technologies": [
          "Next.js",
          "React",
          "TypeScript",
          "Tailwind CSS",
          "Cloudinary"
        ],
        "implementation": "",
        "demonstratedFunctionality": "The public demonstration includes a product catalogue, search, category filtering, product detail pages and direct WhatsApp ordering presentation. Listing it does not imply that TGG HUB operates a retailer.",
        "outcomes": "Completed demonstration, not a claim of a live commercial store.",
        "evidence": [
          "https://github.com/JJTGG/auren-store"
        ]
      }
    }
  },
  {
    "seedKey": "initial-catalogue:trading-signal-dropper",
    "snapshot": {
      "name": "Trading Signal Dropper",
      "slug": "trading-signal-dropper",
      "type": "project",
      "lifecycle": "active",
      "summary": "A bot project for publishing trading signals through intended channels.",
      "description": "The existing public TGG HUB catalogue identifies the project as a trading-signal publishing bot in development. No claim of signal quality, accuracy, subscription service or live availability is made.",
      "attribution": "developed_by_tgg_hub",
      "attributionStatement": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
      "featured": false,
      "categories": [
        "Automation",
        "Trading"
      ],
      "technologies": [],
      "industries": [
        "Trading"
      ],
      "tags": [
        "Project",
        "Development"
      ],
      "destinations": [
        {
          "label": "Public repository",
          "href": "https://github.com/JJTGG/trading-signal-dropper"
        }
      ],
      "details": {
        "background": "The existing public TGG HUB catalogue identifies the project as a trading-signal publishing bot in development. No claim of signal quality, accuracy, subscription service or live availability is made.",
        "objectives": [
          "Explore signal publication automation"
        ],
        "scope": "A bot project for publishing trading signals through intended channels.",
        "tggHubRole": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
        "technologies": [],
        "implementation": "",
        "demonstratedFunctionality": "",
        "outcomes": "Under development; no verified service availability.",
        "evidence": [
          "https://github.com/JJTGG/trading-signal-dropper"
        ]
      }
    }
  },
  {
    "seedKey": "initial-catalogue:craftmish",
    "snapshot": {
      "name": "Craftmish",
      "slug": "craftmish",
      "type": "project",
      "lifecycle": "active",
      "summary": "A standalone initiative under development.",
      "description": "The existing TGG HUB catalogue identifies Craftmish as an independent project with its own product direction and technical choices. A fuller public description requires further review.",
      "attribution": "developed_by_tgg_hub",
      "attributionStatement": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
      "featured": false,
      "categories": [
        "Product development"
      ],
      "technologies": [],
      "industries": [
        "Product development"
      ],
      "tags": [
        "Project",
        "Development"
      ],
      "destinations": [
        {
          "label": "Project website",
          "href": "https://craftmish.vercel.app"
        },
        {
          "label": "Public repository",
          "href": "https://github.com/JJTGG/craftmish"
        }
      ],
      "details": {
        "background": "The existing TGG HUB catalogue identifies Craftmish as an independent project with its own product direction and technical choices. A fuller public description requires further review.",
        "objectives": [
          "Develop an independent project direction"
        ],
        "scope": "A standalone initiative under development.",
        "tggHubRole": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
        "technologies": [],
        "implementation": "",
        "demonstratedFunctionality": "",
        "outcomes": "Under development; detailed capabilities remain unverified.",
        "evidence": [
          "https://github.com/JJTGG/craftmish"
        ]
      }
    }
  },
  {
    "seedKey": "initial-catalogue:beyond-the-page",
    "snapshot": {
      "name": "Beyond the Page",
      "slug": "beyond-the-page",
      "type": "project",
      "lifecycle": "completed",
      "summary": "A digital scrapbook documenting a literacy advocacy journey.",
      "description": "A personal digital scrapbook presenting chapters, reflections, stories and gallery material from a six-week literacy advocacy programme. This is a development affiliation, not an ownership claim over the story or its subjects.",
      "attribution": "developed_by_tgg_hub",
      "attributionStatement": "Developed by TGG HUB; the scrapbook and personal story are not represented as TGG HUB's property.",
      "featured": false,
      "categories": [
        "Web development",
        "Education"
      ],
      "technologies": [
        "Next.js",
        "React",
        "TypeScript",
        "Redis"
      ],
      "industries": [
        "Literacy and education"
      ],
      "tags": [
        "Project",
        "Demonstration"
      ],
      "destinations": [
        {
          "label": "Project website",
          "href": "https://beyond-the-page-two.vercel.app"
        },
        {
          "label": "Public repository",
          "href": "https://github.com/JJTGG/beyond-the-page"
        }
      ],
      "details": {
        "background": "A personal digital scrapbook presenting chapters, reflections, stories and gallery material from a six-week literacy advocacy programme. This is a development affiliation, not an ownership claim over the story or its subjects.",
        "objectives": [
          "Present a personal journey",
          "Provide chapter and gallery experiences"
        ],
        "scope": "A digital scrapbook documenting a literacy advocacy journey.",
        "tggHubRole": "Developed by TGG HUB; the scrapbook and personal story are not represented as TGG HUB's property.",
        "technologies": [
          "Next.js",
          "React",
          "TypeScript",
          "Redis"
        ],
        "implementation": "",
        "demonstratedFunctionality": "A personal digital scrapbook presenting chapters, reflections, stories and gallery material from a six-week literacy advocacy programme. This is a development affiliation, not an ownership claim over the story or its subjects.",
        "outcomes": "Public project presentation; content ownership remains with its author.",
        "evidence": [
          "https://github.com/JJTGG/beyond-the-page"
        ]
      }
    }
  },
  {
    "seedKey": "initial-catalogue:linkspan",
    "snapshot": {
      "name": "LINKSPAN",
      "slug": "linkspan",
      "type": "project",
      "lifecycle": "active",
      "summary": "Integration and orchestration infrastructure for external platforms.",
      "description": "LINKSPAN is an initial implementation initiative exploring provider-aware connectors, consistent capability contracts and durable cross-platform workflows.",
      "attribution": "developed_by_tgg_hub",
      "attributionStatement": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
      "featured": false,
      "categories": [
        "Infrastructure",
        "Automation",
        "Developer tools"
      ],
      "technologies": [
        "Go",
        "PostgreSQL",
        "Temporal"
      ],
      "industries": [
        "Infrastructure"
      ],
      "tags": [
        "Project",
        "Development"
      ],
      "destinations": [
        {
          "label": "Public repository",
          "href": "https://github.com/JJTGG/LINKSPAN"
        }
      ],
      "details": {
        "background": "LINKSPAN is an initial implementation initiative exploring provider-aware connectors, consistent capability contracts and durable cross-platform workflows.",
        "objectives": [
          "Provider integration contracts",
          "Durable workflows",
          "Self-hostable architecture"
        ],
        "scope": "Integration and orchestration infrastructure for external platforms.",
        "tggHubRole": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
        "technologies": [
          "Go",
          "PostgreSQL",
          "Temporal"
        ],
        "implementation": "",
        "demonstratedFunctionality": "",
        "outcomes": "Initial implementation-bootstrap phase; architecture remains provisional.",
        "evidence": [
          "https://github.com/JJTGG/LINKSPAN"
        ]
      }
    }
  },
  {
    "seedKey": "initial-catalogue:self-updating-system",
    "snapshot": {
      "name": "Self-Updating System",
      "slug": "self-updating-system",
      "type": "project",
      "lifecycle": "active",
      "summary": "A deterministic JSON update and recovery engine.",
      "description": "A reusable local or automation engine for validating JSON updates, detecting unchanged data and recovering state, without requiring an AI provider or paid runtime API.",
      "attribution": "developed_by_tgg_hub",
      "attributionStatement": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
      "featured": false,
      "categories": [
        "Automation",
        "Developer tools"
      ],
      "technologies": [
        "Python"
      ],
      "industries": [
        "Automation"
      ],
      "tags": [
        "Project",
        "Development"
      ],
      "destinations": [
        {
          "label": "Public repository",
          "href": "https://github.com/JJTGG/self-updating-system"
        }
      ],
      "details": {
        "background": "A reusable local or automation engine for validating JSON updates, detecting unchanged data and recovering state, without requiring an AI provider or paid runtime API.",
        "objectives": [
          "Deterministic update and recovery",
          "Local execution",
          "Development SDK"
        ],
        "scope": "A deterministic JSON update and recovery engine.",
        "tggHubRole": "Developed as an independent initiative associated with TGG HUB; repository affiliation does not establish legal ownership.",
        "technologies": [
          "Python"
        ],
        "implementation": "",
        "demonstratedFunctionality": "",
        "outcomes": "Development release 0.2.0; no production SLA.",
        "evidence": [
          "https://github.com/JJTGG/self-updating-system"
        ]
      }
    }
  }
];
export function getPortfolioSeed(): readonly {seedKey:string;snapshot:PortfolioSnapshot}[] {
  return seedCandidates.map(candidate=>{
    const snapshot=parsePortfolioSnapshot(candidate.snapshot);
    if(!snapshot) throw new Error("Invalid catalogue seed: "+candidate.seedKey);
    return {seedKey:candidate.seedKey,snapshot};
  });
}
