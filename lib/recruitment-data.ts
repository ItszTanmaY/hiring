export const ACADEMIC_YEARS = ["FY", "SY", "TY", "Final"] as const;
export const ALL_ACCEPTED_YEARS = [
  "FY",
  "SY",
  "TY",
  "Final",
  "FE",
  "SE",
  "TE",
  "BE",
] as const;
export type AcademicYear = (typeof ACADEMIC_YEARS)[number];

export const ACADEMIC_BRANCHES = [
  "Computer Engineering",
  "Information Technology",
  "AI & Data Science",
  "Electronics & Telecom",
  "Computer Science & Design",
  "Mechanical / Mechatronics",
  "Other Engineering",
] as const;

export const RECRUITMENT_DOMAINS = [
  "Event & Operations Department",
  "Technical Development Department",
  "Marketing & Relations Department",
  "Creative Design Department",
  "Media & Communications Department",
  "Digital Outreach Department",
  "Finance & Administration Department",
  "Hospitality & Membership Department",
] as const;
export type RecruitmentDomain = (typeof RECRUITMENT_DOMAINS)[number];

export const DEPARTMENT_DETAILS: Record<
  RecruitmentDomain,
  { responsibilities: string; structure: string }
> = {
  "Event & Operations Department": {
    responsibilities:
      "Event planning, logistics, venue management, registration and discipline.",
    structure: "1 Head · 1 Co-Head · 3–5 Members",
  },
  "Technical Development Department": {
    responsibilities:
      "Coding, AI/ML, robotics, hackathons, workshops and project development.",
    structure: "1 Head · 1 Co-Head · 3–5 Members",
  },
  "Marketing & Relations Department": {
    responsibilities:
      "Event promotion, sponsorship, collaborations, networking and communication.",
    structure: "1 Head · 1 Co-Head · 3–5 Members",
  },
  "Creative Design Department": {
    responsibilities:
      "Poster design, banners, certificates, presentations and branding.",
    structure: "1 Head · 1 Co-Head · 3–5 Members",
  },
  "Media & Communications Department": {
    responsibilities:
      "Photography, videography, video editing, content writing and documentation.",
    structure: "1 Head · 1 Co-Head · 3–5 Members",
  },
  "Digital Outreach Department": {
    responsibilities:
      "Instagram, LinkedIn, WhatsApp, website and online promotions.",
    structure: "1 Head · 1 Co-Head · 3–5 Members",
  },
  "Finance & Administration Department": {
    responsibilities:
      "Budget planning, expense tracking, payments, records and reports.",
    structure: "1 Head · 1 Co-Head · 3–5 Members",
  },
  "Hospitality & Membership Department": {
    responsibilities:
      "Guest management, welcoming speakers, member recruitment and alumni relations.",
    structure: "1 Head · 1 Co-Head · 3–5 Members",
  },
};

export const DOMAIN_SKILLS: Record<RecruitmentDomain, string[]> = {
  "Event & Operations Department": [
    "Event Planning",
    "Venue Logistics",
    "Registration Desk",
    "Stage Ops",
    "Schedule Control",
  ],
  "Technical Development Department": [
    "TypeScript / Next.js",
    "Python / AI & ML",
    "Robotics / IoT",
    "Hackathons",
    "Workshops",
  ],
  "Marketing & Relations Department": [
    "Sponsorships",
    "Brand Partnerships",
    "Campus Outreach",
    "Speaker Outreach",
    "Pitching",
  ],
  "Creative Design Department": [
    "Figma",
    "Posters & Banners",
    "Brand Identity",
    "Decks & Slides",
    "Certificates",
  ],
  "Media & Communications Department": [
    "Photography",
    "Videography",
    "Video Editing",
    "Content Writing",
    "Documentation",
  ],
  "Digital Outreach Department": [
    "Instagram Growth",
    "LinkedIn",
    "WhatsApp Community",
    "Web Updates",
    "Online Campaigns",
  ],
  "Finance & Administration Department": [
    "Budget Planning",
    "Expense Tracking",
    "Payments & Billing",
    "Records & Audits",
    "Reports",
  ],
  "Hospitality & Membership Department": [
    "Guest Management",
    "Speaker Hosting",
    "Member Onboarding",
    "Alumni Relations",
    "Coordination",
  ],
};

export interface CorePillar {
  label: string;
  title: string;
  headline: string;
  description: string;
  highlights: string[];
  caption: string;
}

export interface SelectionStage {
  title: string;
  summary: string;
  expectation: string;
  image: string;
  imageAlt: string;
  caption: string;
}

export const CORE_PILLARS: CorePillar[] = [
  {
    label: "Build Together",
    title: "Ship real projects.",
    headline: "Less talk, more working software and hardware on campus.",
    description:
      "Every semester we pick real problems around campus and build production tools, hackathon platforms, and open-source projects from scratch.",
    highlights: [
      "Weekly build sprints & live demos",
      "Peer code, design & architecture reviews",
      "Open-source releases used across campus",
    ],
    caption: "Production web apps, APIs & campus platforms",
  },
  {
    label: "Stay Curious",
    title: "Break & learn fast.",
    headline: "Hands-on exploration beats memorizing theory.",
    description:
      "From debugging low-level systems and running CTF challenges to training models and routing PCBs, we learn by getting our hands dirty.",
    highlights: [
      "Internal CTF labs & security teardowns",
      "Applied AI benchmarks & model tooling",
      "Custom firmware & embedded prototypes",
    ],
    caption: "Security audits, ML experiments & hardware rigs",
  },
  {
    label: "Care About Craft",
    title: "Sweat the details.",
    headline: "Good engineering feels effortless to the person using it.",
    description:
      "Whether it is clean API design, smooth interface motion, or reliable event ops, we take pride in finishing what we start.",
    highlights: [
      "Tokenized design systems & smooth motion",
      "Thoughtful performance & edge-case polish",
      "End-to-end ownership from idea to launch",
    ],
    caption: "Polished interfaces, design systems & launch ops",
  },
];

export const SELECTION_STAGES: SelectionStage[] = [
  {
    title: "Application Review",
    summary:
      "We read every response ourselves. Tell us what you care about building and what you have worked on so far.",
    expectation: "Curiosity and honest intent matter more than buzzwords.",
    image: "/images/stage-review.jpg",
    imageAlt:
      "Minimalist laptop showing portfolio wireframes alongside an architectural sketchbook",
    caption: "We look for curiosity, clarity & real intent",
  },
  {
    title: "Short Task Round",
    summary:
      "Shortlisted applicants receive a practical prompt—a small build, debug challenge, design flow, or ops plan.",
    expectation: "No trick trivia—just a realistic hands-on mini problem.",
    image: "/images/stage-task.jpg",
    imageAlt:
      "Developer hands typing on a dark mechanical keyboard in front of code and node graphs",
    caption: "Hands-on problem solving over memorized theory",
  },
  {
    title: "Team Conversation",
    summary:
      "A relaxed 1-on-1 chat with current GenXCode members about how you approached the task and what you want to learn this year.",
    expectation:
      "Walk us through your thinking and meet the people you'll build with.",
    image: "/images/stage-chat.jpg",
    imageAlt:
      "Two college tech builders having an engaging whiteboard discussion in a dark studio",
    caption: "Meet the builders and talk through your craft",
  },
];
