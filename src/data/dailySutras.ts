export interface DailySutra {
  day: number;
  title: string;
  principle: string;
  morningClue: string;
  hiddenConcept: string;
  technologies: string[];
  eveningUnraveling: string;
  guessPlaceholder: string;
}

export const DAILY_SUTRAS: DailySutra[] = [
  {
    day: 1,
    title: 'The Fort Granary Dilemma',
    principle: 'Resource Allocation & Temporal Advantage (Five Steps of Right-Thinking)',
    morningClue:
      'A wise King keeps grain stored close to the inner fort wall for instant access during battle, but space inside the fort is tiny. Out in the distant royal granaries, grain is unlimited, but transport takes days. If 10,000 troops attack suddenly, how do you decide which grain stays inside the fort and which stays far away?',
    hiddenConcept: 'Caching & LRU (Least Recently Used) Invalidation Strategy (Redis / Memcached)',
    technologies: ['Redis', 'Memcached', 'LRU Eviction', 'In-Memory Caching'],
    eveningUnraveling:
      'Just as the fort keeps high-demand grain in fast local memory and leaves bulk storage in distant granaries, modern systems store frequent data in RAM (Cache) and cold data in distant databases. If the cache fills up, the least recently requested data is evicted to make room.',
    guessPlaceholder: 'e.g., Store hot data in fast local memory and evict least recently used entries...',
  },
  {
    day: 2,
    title: 'The Untrusted Royal Messenger',
    principle: 'Information Integrity & Spy Network Verification (Arthashastra Statecraft)',
    morningClue:
      'You send a secret military scroll through an unknown messenger across enemy territory. You fear a spy might alter a single letter in your orders. Without meeting your general in person, how can he verify with 100% certainty that not a single ink stroke was tampered with on the road?',
    hiddenConcept: 'Cryptographic Hashing (SHA-256) & Digital Signatures',
    technologies: ['SHA-256', 'HMAC', 'Digital Signatures', 'Public-Key Verification'],
    eveningUnraveling:
      'Before sending the message, you generate a unique mathematical fingerprint (Hash Value) using a secret seal. Even if one bit of data changes during transmission, the hash breaks completely, alerting the receiver that the message is compromised.',
    guessPlaceholder: 'e.g., Attach a cryptographic hash or digital signature to detect any single-bit tampering...',
  },
  {
    day: 3,
    title: 'The Multi-Front Siege',
    principle: 'Saptanga Defense & Load Management (Durg and Janapada)',
    morningClue:
      '100,000 citizens rush through the main city gate at sunset to seek refuge from a storm. If all 100,000 try to enter through a single gateway, the gate will collapse and citizens will crush each other. How do you safely absorb this sudden surge using the city’s four regional gates?',
    hiddenConcept: 'Load Balancing & Horizontal Scaling (NGINX / AWS ALB / Round-Robin Routing)',
    technologies: ['NGINX', 'AWS ALB', 'Round-Robin Routing', 'Horizontal Scaling'],
    eveningUnraveling:
      'A single server collapses under sudden traffic spikes. A Load Balancer acts as the city gate master, distributing incoming web requests evenly across multiple parallel servers (Horizontal Scaling) to maintain system availability.',
    guessPlaceholder: 'e.g., Distribute incoming traffic across parallel nodes using a load balancer...',
  },
  {
    day: 4,
    title: 'The Royal Poison Taster',
    principle: 'Risk Mitigation & Contingency Planning (Plan A to Plan Z)',
    morningClue:
      'An unknown shipment of wine arrives at the royal feast. If the wine is poisoned and served directly to the entire royal court, the kingdom falls instantly. How do you test the shipment safely so that even if it is poisoned, the court suffers zero harm?',
    hiddenConcept: 'Circuit Breaker Pattern & Fault Isolation (Hystrix / Resilience4j)',
    technologies: ['Circuit Breaker', 'Resilience4j', 'Hystrix', 'Fallback Isolation'],
    eveningUnraveling:
      'When a downstream third-party service fails or becomes slow, the Circuit Breaker trips immediately—failing fast and serving fallback responses rather than letting the entire system lock up and crash.',
    guessPlaceholder: 'e.g., Isolate failures early using a circuit breaker and serve safe fallbacks...',
  },
  {
    day: 5,
    title: 'The Silent Whisper Network',
    principle: 'Decoupled Intelligence (Gūḍhapuruṣa / Secret Informers)',
    morningClue:
      'A spy in a distant province discovers an enemy invasion. He does not know who the general, treasurer, or king is, nor where they are stationed. How does he broadcast his discovery so that every relevant minister receives the update instantly without the spy needing to know their identities?',
    hiddenConcept: 'Publish-Subscribe (Pub/Sub) & Event-Driven Architecture (Apache Kafka / RabbitMQ)',
    technologies: ['Apache Kafka', 'RabbitMQ', 'Pub/Sub Topics', 'Event-Driven Architecture'],
    eveningUnraveling:
      'In an event-driven system, producers (Publishers) emit events to a central event bus without needing to know who consumes them. Interested microservices (Subscribers) listen to relevant topics and react independently.',
    guessPlaceholder: 'e.g., Publish events to a decoupled topic broker so subscribers react independently...',
  },
  {
    day: 6,
    title: 'The Grand Tax Records Index',
    principle: 'Ānvīkṣikī Root Cause Analysis & Micro-Thinking',
    morningClue:
      'The King’s treasurer has 1,000,000 paper tax scrolls stacked randomly in a giant vault. A merchant arrives demanding proof of tax payment from 5 years ago. Unrolling scroll by scroll takes 3 months. How do you structure the vault so any merchant’s record can be found in under 3 seconds?',
    hiddenConcept: 'Database Indexing & B-Trees / Hash Indexes (PostgreSQL / MySQL Indexing)',
    technologies: ['B-Tree Index', 'Hash Index', 'PostgreSQL', 'O(log N) Lookup'],
    eveningUnraveling:
      'Without an index, a database must perform a Full Table Scan (O(N) time). Creating a B-Tree Index organizes keys in a balanced search tree, allowing lookups in logarithmic time (O(log N)).',
    guessPlaceholder: 'e.g., Build a B-Tree or Hash index to turn O(N) scans into O(log N) lookups...',
  },
  {
    day: 7,
    title: 'The Self-Correcting Battle Formation',
    principle: 'Continuous Adaptation (Yogakshema & Feedback Loops)',
    morningClue:
      'An army enters battle with a fixed plan. Mid-battle, the enemy changes weapons and terrain tactics. A rigid general sticks to his original written plan and loses. A Chanakya-trained general measures battlefield outcomes every 10 minutes and automatically shifts formations. What is this process called?',
    hiddenConcept: 'Machine Learning Model Training, Reinforcement Learning & Feedback Loops',
    technologies: ['Loss Function', 'Reinforcement Learning', 'Data Drift', 'Feedback Loops'],
    eveningUnraveling:
      'Static algorithms fail when real-world distributions drift (Data Drift). Machine learning models continuously ingest new prediction error metrics (Loss Function) and adjust their weights to adapt to changing environments.',
    guessPlaceholder: 'e.g., Continuous model adaptation via feedback loops, loss functions, or RL...',
  },
];
