import type { CareerCatalogItem } from '../types';

export const BRAND_ASSETS = {
  logo: '/assets/aistudio/image_f50ee453.png',
  heroStrategy: '/src/assets/images/kautilya_hero_strategy_1795933167364.jpg',
  philosophyCompass: '/src/assets/images/kautilya_philosophy_compass_1795933167287.jpg',
  mentorCrest: '/src/assets/images/kautilya_mentor_crest_1795933168654.jpg',
};

export interface PhilosophyPrinciple {
  sanskrit: string;
  english: string;
  headline: string;
  description: string;
  platformMapping: string;
}

export const CHANAKYA_PRINCIPLES: PhilosophyPrinciple[] = [
  {
    sanskrit: 'DHYEYA',
    english: 'Purpose & Destination',
    headline: 'Define your destination.',
    description:
      'Before writing a line of code or starting a course, establish an unambiguous career target grounded in market demand and personal aptitude.',
    platformMapping: 'Career Exploration & Aspiration Mapping',
  },
  {
    sanskrit: 'ANVIKSHIKI',
    english: 'Analytical Inquiry',
    headline: 'Analyse your current position.',
    description:
      'Replace guesswork with measured diagnostic evidence. Test real problem-solving ability across core role competencies.',
    platformMapping: 'Adaptive Skill Assessment',
  },
  {
    sanskrit: 'ATMABALA',
    english: 'Self-Knowledge',
    headline: 'Understand your strengths.',
    description:
      'Contrast verified strengths against industry benchmarks so blind spots become visible, ranked priorities.',
    platformMapping: 'AI Skill Gap Intelligence',
  },
  {
    sanskrit: 'NITI',
    english: 'Strategic Architecture',
    headline: 'Develop your strategy.',
    description:
      'Sequence what to learn, in what order, and at what cadence—calibrated strictly to your weekly hours and timeline.',
    platformMapping: '5-Phase Adaptive Learning Roadmap',
  },
  {
    sanskrit: 'KRIYA',
    english: 'Disciplined Execution',
    headline: 'Execute your plan.',
    description:
      'Convert passive knowledge into proof of capability through practical engineering projects and structured mock interviews.',
    platformMapping: 'Portfolio Projects & Mock Interviews',
  },
  {
    sanskrit: 'SIDDHI',
    english: 'Measurable Mastery',
    headline: 'Measure your progress.',
    description:
      'Track readiness scores, closed gaps, shipped milestones, and real study hours until industry readiness is undeniable.',
    platformMapping: 'Progress Intelligence Dashboard',
  },
];

export const CAREER_ROLE_OPTIONS = [
  'AI/ML Engineer',
  'Data Scientist',
  'Full Stack Developer',
  'Backend Developer',
  'Frontend Developer',
  'Software Engineer',
  'Cloud Engineer',
  'Cybersecurity Engineer',
  'DevOps Engineer',
  'Other',
];

export const CAREER_CATALOG: CareerCatalogItem[] = [
  {
    id: 'ai-ml-engineer',
    title: 'AI/ML Engineer',
    category: 'Artificial Intelligence',
    description:
      'Design, train, evaluate, and deploy production machine learning and generative AI systems that solve complex prediction, perception, and reasoning problems at scale.',
    requiredSkills: [
      'Python',
      'Linear Algebra & Calculus',
      'Probability & Statistics',
      'Data Engineering & Pandas',
      'Classical Machine Learning',
      'Deep Learning (PyTorch)',
      'Model Evaluation & MLOps',
      'LLM Systems & Retrieval',
    ],
    recommendedTools: ['Python', 'PyTorch', 'Scikit-Learn', 'FastAPI', 'Docker', 'MLflow', 'Hugging Face', 'SQL'],
    responsibilities: [
      'Build reproducible data preprocessing and feature pipelines for large datasets.',
      'Train, fine-tune, and benchmark ML/DL models against rigorous offline and online metrics.',
      'Serve low-latency inference APIs with monitoring for drift and regression.',
      'Collaborate with product and backend teams to ship reliable AI workflows.',
    ],
    opportunities: [
      'Applied ML Engineer at product and enterprise AI companies',
      'LLM Systems & Retrieval Engineer',
      'Computer Vision / NLP Specialist',
      'Research Engineer in applied AI labs',
    ],
    learningDirection:
      'Master Python & mathematical statistics first, solidify scikit-learn foundations, progress into PyTorch deep learning, and finish with production model deployment.',
    assessmentSkills: [
      'Python',
      'Mathematics',
      'Statistics',
      'Data Analysis',
      'Machine Learning',
      'Deep Learning',
      'Model Evaluation',
      'Deployment',
    ],
  },
  {
    id: 'data-scientist',
    title: 'Data Scientist',
    category: 'Data & Analytics',
    description:
      'Extract actionable causal and predictive intelligence from messy organisational data using statistical modelling, experimentation, and clear executive storytelling.',
    requiredSkills: [
      'Python / R',
      'Advanced SQL',
      'Statistical Inference & Hypothesis Testing',
      'Exploratory Data Analysis',
      'A/B Testing & Causal Inference',
      'Predictive Modelling',
      'Data Visualisation',
      'Business Problem Framing',
    ],
    recommendedTools: ['Python', 'SQL', 'Pandas', 'SciPy', 'Scikit-Learn', 'Tableau / Power BI', 'dbt', 'Jupyter'],
    responsibilities: [
      'Formulate measurable hypotheses and design statistically valid A/B experiments.',
      'Query multi-million-row warehouses to identify retention, conversion, or operational drivers.',
      'Build forecasting, propensity, and segmentation models with transparent error bounds.',
      'Translate technical findings into concrete decisions for engineering and product leadership.',
    ],
    opportunities: [
      'Product Data Scientist',
      'Decision Scientist & Experimentation Analyst',
      'Quantitative Risk / Marketing Modeller',
      'Senior Analytics Engineer',
    ],
    learningDirection:
      'Pair SQL fluency and rigorous probability with real-world messy dataset projects, experimentation design, and predictive modelling.',
    assessmentSkills: [
      'Python',
      'SQL',
      'Statistics',
      'Data Analysis',
      'Experimentation',
      'Machine Learning',
      'Visualisation',
      'Business Framing',
    ],
  },
  {
    id: 'full-stack-developer',
    title: 'Full Stack Developer',
    category: 'Product Engineering',
    description:
      'Own end-to-end web software architecture from responsive client interfaces and state management to resilient REST/GraphQL APIs, databases, and cloud deployment.',
    requiredSkills: [
      'HTML & Semantic Accessibility',
      'Modern CSS & Tailwind',
      'TypeScript & JavaScript',
      'React & State Architecture',
      'Node.js / Backend Services',
      'REST API & Auth Design',
      'Relational & NoSQL Databases',
      'Git, Testing & CI/CD',
    ],
    recommendedTools: ['TypeScript', 'React', 'Next.js / Vite', 'Node.js', 'PostgreSQL', 'Prisma / Drizzle', 'Docker', 'Git'],
    responsibilities: [
      'Architect clean, responsive frontends with predictable state and accessible UX.',
      'Design normalized database schemas and secure, validated API endpoints.',
      'Implement authentication, role-based access control, and automated integration tests.',
      'Monitor latency, bundle size, and reliability across production releases.',
    ],
    opportunities: [
      'Product Engineer at high-growth startups',
      'Full Stack Software Engineer (SaaS & FinTech)',
      'Founding Engineer / Technical Generalist',
      'Web Platform Engineer',
    ],
    learningDirection:
      'Cement JavaScript/TypeScript fundamentals and React architecture, master backend API design and SQL databases, then ship full-stack deployed products.',
    assessmentSkills: [
      'HTML',
      'CSS',
      'JavaScript',
      'React',
      'Backend Development',
      'APIs',
      'Databases',
      'Git',
    ],
  },
  {
    id: 'backend-developer',
    title: 'Backend Developer',
    category: 'Systems & Infrastructure',
    description:
      'Architect high-throughput services, resilient data pipelines, authentication systems, and distributed architectures that power modern applications reliably under load.',
    requiredSkills: [
      'Data Structures & Algorithms',
      'Backend Language (Node / Go / Java / Python)',
      'Relational Databases & Indexing',
      'API Design & Security',
      'Caching & Message Queues',
      'Concurrency & Async Systems',
      'System Design & Scalability',
      'Observability & Testing',
    ],
    recommendedTools: ['Node.js / Go / Java', 'PostgreSQL', 'Redis', 'Kafka / RabbitMQ', 'Docker', 'Nginx', 'Postman', 'Linux'],
    responsibilities: [
      'Build low-latency, fault-tolerant APIs with strict schema validation and rate limiting.',
      'Optimize database queries, indexing strategies, and transactional integrity.',
      'Design asynchronous job processing, caching layers, and service-to-service communication.',
      'Instrument structured logging, metrics, and automated test suites.',
    ],
    opportunities: [
      'Backend Software Engineer',
      'Distributed Systems Engineer',
      'API Platform & Payments Engineer',
      'Core Infrastructure Developer',
    ],
    learningDirection:
      'Deepen language mastery, relational database internals, and API security, then progress to caching, queues, and distributed system design.',
    assessmentSkills: [
      'Algorithms',
      'Backend Architecture',
      'APIs',
      'Databases',
      'Caching & Queues',
      'Security',
      'System Design',
      'Testing',
    ],
  },
  {
    id: 'frontend-developer',
    title: 'Frontend Developer',
    category: 'Interface Engineering',
    description:
      'Craft fast, accessible, resilient web interfaces combining strong JavaScript engineering, design system architecture, browser rendering internals, and user-centered interaction.',
    requiredSkills: [
      'Semantic HTML & Accessibility (WCAG)',
      'Modern CSS Layout & Architecture',
      'JavaScript & TypeScript Deep Dive',
      'React / Component Architecture',
      'State & Server Cache Management',
      'Web Performance & Core Web Vitals',
      'Frontend Testing',
      'Design Systems & Tooling',
    ],
    recommendedTools: ['TypeScript', 'React', 'Tailwind CSS', 'Vite', 'TanStack Query', 'Playwright', 'Vitest', 'Figma'],
    responsibilities: [
      'Build reusable, accessible component libraries with crisp visual precision.',
      'Optimize rendering performance, network waterfalls, and client bundle sizes.',
      'Manage complex client workflows, optimistic updates, and error recovery.',
      'Partner closely with designers and backend engineers to ship cohesive products.',
    ],
    opportunities: [
      'Frontend Engineer',
      'Design Systems Engineer',
      'UI Platform & Performance Engineer',
      'Interactive Web Application Developer',
    ],
    learningDirection:
      'Master DOM/JS internals, TypeScript, and CSS layout systems first; build complex state-heavy React applications with accessibility and automated tests.',
    assessmentSkills: [
      'HTML & Accessibility',
      'CSS Layout',
      'JavaScript',
      'TypeScript',
      'React',
      'State Management',
      'Performance',
      'Testing',
    ],
  },
  {
    id: 'software-engineer',
    title: 'Software Engineer',
    category: 'Core Engineering',
    description:
      'Solve foundational computer science and product engineering challenges across languages, systems, algorithms, clean architecture, and collaborative production delivery.',
    requiredSkills: [
      'Data Structures & Algorithms',
      'Object-Oriented & Functional Design',
      'Operating Systems & Networking',
      'Databases & SQL',
      'Clean Code & Modular Architecture',
      'System Design Fundamentals',
      'Version Control & Code Review',
      'Automated Testing & Debugging',
    ],
    recommendedTools: ['C++ / Java / Python / TypeScript', 'Git', 'PostgreSQL', 'Linux', 'Docker', 'VS Code', 'CI/CD'],
    responsibilities: [
      'Write maintainable, well-tested production code across core product services.',
      'Diagnose subtle concurrency, memory, and performance bottlenecks systematically.',
      'Participate in architecture reviews, RFCs, and peer code reviews.',
      'Deliver reliable features iteratively with strong engineering fundamentals.',
    ],
    opportunities: [
      'Software Development Engineer (SDE-1 / SDE-2)',
      'Core Product Engineer at global tech firms',
      'Platform & Tooling Engineer',
      'Systems Application Developer',
    ],
    learningDirection:
      'Build rock-solid DSA and CS core fundamentals alongside two non-trivial deployed software systems that prove clean architecture and testing discipline.',
    assessmentSkills: [
      'Data Structures',
      'Algorithms',
      'OOP & Design',
      'Databases',
      'OS & Networking',
      'System Design',
      'Testing',
      'Git & Workflow',
    ],
  },
  {
    id: 'cloud-engineer',
    title: 'Cloud Engineer',
    category: 'Cloud & Infrastructure',
    description:
      'Design, automate, secure, and govern scalable cloud architectures across compute, networking, storage, IAM, and cost-efficient multi-region infrastructure.',
    requiredSkills: [
      'Linux & Shell Scripting',
      'Networking (VPC, DNS, Load Balancing)',
      'Cloud Core Services (GCP / AWS / Azure)',
      'Infrastructure as Code (Terraform)',
      'Containers & Kubernetes',
      'IAM & Cloud Security',
      'Monitoring & FinOps',
      'High Availability & Disaster Recovery',
    ],
    recommendedTools: ['Terraform', 'Docker', 'Kubernetes', 'GCP / AWS', 'Linux', 'Prometheus', 'GitHub Actions', 'Python'],
    responsibilities: [
      'Provision reproducible cloud environments using declarative Infrastructure as Code.',
      'Configure private VPC networking, least-privilege IAM, and encrypted data flows.',
      'Architect auto-scaling, fault-tolerant workloads with clear SLOs and alerting.',
      'Audit cloud spend and right-size compute/storage resources continuously.',
    ],
    opportunities: [
      'Cloud Infrastructure Engineer',
      'Cloud Solutions Architect (Associate)',
      'Platform & Kubernetes Engineer',
      'Cloud Security Infrastructure Specialist',
    ],
    learningDirection:
      'Start with Linux and TCP/IP networking, earn hands-on mastery in one major cloud provider, codify everything in Terraform, and master container orchestration.',
    assessmentSkills: [
      'Linux',
      'Networking',
      'Cloud Architecture',
      'Terraform & IaC',
      'Docker',
      'Kubernetes',
      'Cloud Security',
      'Monitoring',
    ],
  },
  {
    id: 'cybersecurity-engineer',
    title: 'Cybersecurity Engineer',
    category: 'Security & Defense',
    description:
      'Protect applications, networks, and cloud infrastructure by identifying vulnerabilities, hardening architecture, detecting intrusions, and enforcing defense-in-depth.',
    requiredSkills: [
      'Networking & Protocol Analysis',
      'Linux & OS Internals',
      'Web Application Security (OWASP)',
      'Cryptography & PKI Fundamentals',
      'Threat Modelling & Vulnerability Assessment',
      'Python / Bash Security Scripting',
      'Cloud & IAM Hardening',
      'SIEM & Incident Response',
    ],
    recommendedTools: ['Wireshark', 'Burp Suite', 'Nmap', 'Linux', 'Python', 'OWASP ZAP', 'OpenSSL', 'Splunk / Wazuh'],
    responsibilities: [
      'Conduct structured security reviews and penetration testing on web APIs and services.',
      'Eliminate injection, authentication, and privilege escalation flaws in CI pipelines.',
      'Monitor security telemetry, triage anomalies, and execute incident response playbooks.',
      'Partner with developers to embed secure-by-default engineering patterns.',
    ],
    opportunities: [
      'Application Security (AppSec) Engineer',
      'Security Operations (SOC) Analyst & Responder',
      'Cloud Security Engineer',
      'Penetration Tester / Red Team Associate',
    ],
    learningDirection:
      'Build deep Linux and networking knowledge first, master OWASP Top 10 web exploitation/defense, then specialize in AppSec or Cloud Security automation.',
    assessmentSkills: [
      'Networking',
      'Linux Internals',
      'Web Security',
      'Cryptography',
      'Threat Modelling',
      'Scripting',
      'Cloud Security',
      'Incident Response',
    ],
  },
  {
    id: 'devops-engineer',
    title: 'DevOps Engineer',
    category: 'Reliability & Delivery',
    description:
      'Bridge software development and production operations by building automated CI/CD pipelines, container platforms, observability stacks, and zero-downtime deployment systems.',
    requiredSkills: [
      'Linux Administration & Scripting',
      'Git & CI/CD Pipeline Design',
      'Docker & Container Hardening',
      'Kubernetes & Orchestration',
      'Infrastructure as Code',
      'Observability (Logs, Metrics, Traces)',
      'Networking & Reverse Proxies',
      'Reliability & Incident Management',
    ],
    recommendedTools: ['GitHub Actions', 'Docker', 'Kubernetes', 'Terraform', 'Prometheus', 'Grafana', 'Nginx', 'Bash / Python'],
    responsibilities: [
      'Automate build, test, security scanning, and progressive rollout pipelines.',
      'Maintain reproducible staging and production Kubernetes clusters.',
      'Implement actionable dashboards, SLO burn alerts, and blameless post-mortems.',
      'Reduce deployment lead time while raising system availability.',
    ],
    opportunities: [
      'DevOps Engineer',
      'Site Reliability Engineer (SRE)',
      'Release & Build Automation Engineer',
      'Internal Developer Platform Engineer',
    ],
    learningDirection:
      'Combine Linux, scripting, and Git workflows with Docker containerization, automated CI/CD, Terraform provisioning, and Prometheus/Grafana observability.',
    assessmentSkills: [
      'Linux & Scripting',
      'CI/CD Pipelines',
      'Docker',
      'Kubernetes',
      'Infrastructure as Code',
      'Observability',
      'Networking',
      'Reliability',
    ],
  },
];

export function getAssessmentSkillsForCareer(careerTitle: string): string[] {
  const match = CAREER_CATALOG.find(
    (c) => c.title.toLowerCase() === careerTitle.toLowerCase()
  );
  if (match) return match.assessmentSkills;
  return [
    'Programming Fundamentals',
    'Data Structures & Problem Solving',
    'System Architecture',
    'Databases & Data Modelling',
    'APIs & Tooling',
    'Testing & Debugging',
    'Deployment & Operations',
    'Domain Core Concepts',
  ];
}
