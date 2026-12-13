export interface SampleJobPreset {
  id: string;
  title: string;
  company: string;
  description: string;
}

export const SAMPLE_RESUME = `Riya Sharma — B.Tech CSE (Final Year)
Skills:
- HTML5 / CSS3 (Advanced): Built responsive landing pages and Flexbox/Grid layouts.
- JavaScript (Intermediate): Familiar with DOM manipulation, ES6 syntax, and basic promises.
- APIs (Intermediate): Built a small movie list page using fetch().
- React (Beginner): Built a basic to-do list using useState.
- Git & GitHub (Intermediate): Daily commits, branching, and pull requests.

Projects:
1. Portfolio Website — Responsive HTML/CSS personal portfolio deployed on GitHub Pages.
2. Movie Search Demo — Single-page JavaScript app fetching titles from a public endpoint.`;

export const SAMPLE_JOBS: SampleJobPreset[] = [
  {
    id: 'preset-frontend-react',
    title: 'Frontend Developer',
    company: 'PixelForge Labs',
    description: `Role: Frontend Developer (Entry / Junior)
Required Stack & Priorities:
- JavaScript (Must-Have, 70%+): Strong command of ES6+, async/await, closures, array methods, and predictable state updates.
- API Handling & Error Resilience (Must-Have, 60%+): Consume REST APIs safely with fetch, validate response.ok, handle HTTP 4xx/5xx/network failures gracefully, and manage loading/retry UI states.
- HTML5 & CSS3 (Basic Requirement, 70%): Semantic markup, responsive Flexbox/Grid, and accessible UI states.
- React & TypeScript (Core Requirement, 65%): Reusable components, hooks, and clean prop typing.
- Git & Debugging (Basic Requirement, 60%): Clean commits and browser DevTools debugging.`,
  },
  {
    id: 'preset-backend-py',
    title: 'Junior Backend Engineer',
    company: 'FinStack Systems',
    description: `Role: Junior Backend Engineer
Required Stack & Priorities:
- SQL & PostgreSQL (Must-Have, 75%): Complex joins, CTEs, aggregation, indexing, and query optimization.
- Python & FastAPI (Must-Have, 70%): Build modular REST APIs, request validation, and structured exception handling.
- REST API Design & Error Handling (Must-Have, 70%): Proper HTTP status codes, idempotency, rate-limit/timeout protection.
- Data Structures & Algorithms (Core Requirement, 65%): Hash maps, trees, time/space complexity.
- Git & Docker (Basic Requirement, 60%): Containerized local builds and version control.`,
  },
  {
    id: 'preset-data-analyst',
    title: 'Product Data Analyst',
    company: 'MetricPulse AI',
    description: `Role: Product Data Analyst
Required Stack & Priorities:
- SQL Analytics (Must-Have, 75%): Window functions, cohort retention queries, multi-table joins, and null-safe aggregations.
- Python & Pandas (Core Requirement, 65%): Data cleaning, anomaly detection, and automated KPI pipelines.
- A/B Testing & Statistics (Core Requirement, 65%): Hypothesis framing, p-values, confidence intervals, and sample sizing.
- Data Visualization & KPIs (Basic Requirement, 60%): Clear executive metrics and funnel charts.`,
  },
];
