import {
  BarChart3,
  Blocks,
  Code2,
  FileText,
  Image,
  LifeBuoy,
  Search,
  ShoppingBag,
  Sparkles,
  Workflow,
} from 'lucide-react'

export const services = [
  {
    id: 'website-development',
    title: 'Website Development',
    icon: Code2,
    category: 'Development',
    description:
      'Fast, accessible websites built around your goals, your audience, and the way your business works.',
    detail:
      'From a polished company site to a bespoke web application, we turn your requirements into a dependable, responsive product. Thoughtful structure, maintainable code, and performance are part of the build—not afterthoughts.',
    features: ['Responsive development', 'Accessible foundations', 'Performance-minded builds'],
  },
  {
    id: 'web-design-ui-ux',
    title: 'Web Design & UI/UX',
    icon: Blocks,
    category: 'Design',
    description:
      'Clear, considered digital experiences that make it easier for people to find their way.',
    detail:
      'We combine visual direction with practical user experience design to create interfaces that feel distinctive and work intuitively across devices.',
    features: ['User flows and wireframes', 'Visual design systems', 'Responsive interface design'],
  },
  {
    id: 'software-development',
    title: 'Software Development',
    icon: Workflow,
    category: 'Development',
    description:
      'Purpose-built software that simplifies operations and brings your ideas to life.',
    detail:
      'We help scope and build software around real workflows, with clear communication and a focus on solutions that can evolve as your needs change.',
    features: ['Product scoping', 'Custom application development', 'Integration planning'],
  },
  {
    id: 'digital-marketing',
    title: 'Digital Marketing',
    icon: BarChart3,
    category: 'Growth',
    description:
      'Practical digital campaigns designed to connect your brand with the right audience.',
    detail:
      'Build a more consistent digital presence with tailored campaign planning, channel strategy, and measurement that keeps the focus on meaningful outcomes.',
    features: ['Campaign planning', 'Audience and channel strategy', 'Performance reporting'],
  },
  {
    id: 'graphic-design',
    title: 'Graphic Design',
    icon: Image,
    category: 'Design',
    description:
      'Cohesive visual assets that help your brand show up with clarity and confidence.',
    detail:
      'From brand touchpoints to campaign graphics, we create considered visual assets that feel consistent and are ready for their intended channels.',
    features: ['Brand collateral', 'Digital campaign assets', 'Presentation design'],
  },
  {
    id: 'seo-optimization',
    title: 'SEO Optimization',
    icon: Search,
    category: 'Growth',
    description:
      'A stronger search foundation with useful content and practical technical improvements.',
    detail:
      'We identify opportunities to make your website easier to discover and understand, combining technical checks with thoughtful on-page recommendations.',
    features: ['Technical site review', 'On-page recommendations', 'Content structure guidance'],
  },
  {
    id: 'ecommerce-solutions',
    title: 'E-commerce Solutions',
    icon: ShoppingBag,
    category: 'Development',
    description:
      'A considered online shopping experience, from product discovery to checkout.',
    detail:
      'We help shape straightforward storefronts that make products easy to explore, support confident purchases, and give your team a manageable platform.',
    features: ['Storefront design', 'Product and checkout flows', 'Platform setup support'],
  },
  {
    id: 'technical-support',
    title: 'Technical Support',
    icon: LifeBuoy,
    category: 'Support',
    description:
      'Friendly, practical help to keep your digital tools and online presence moving.',
    detail:
      'Get help troubleshooting issues, maintaining your website, or understanding the next technical step—with clear explanations along the way.',
    features: ['Troubleshooting guidance', 'Website maintenance', 'Technical consultation'],
  },
  {
    id: 'data-entry-documentation',
    title: 'Data Entry & Documentation',
    icon: FileText,
    category: 'Operations',
    description:
      'Reliable support for organizing information and keeping essential documents in order.',
    detail:
      'We provide detail-oriented data and documentation assistance to help teams spend less time on repetitive administrative work.',
    features: ['Structured data entry', 'Document formatting', 'Information organization'],
  },
  {
    id: 'custom-digital-solutions',
    title: 'Custom Digital Solutions',
    icon: Sparkles,
    category: 'Strategy',
    description:
      'Flexible digital support shaped around a challenge that does not fit a template.',
    detail:
      'Tell us what you are trying to solve. We will work with you to understand the need, explore suitable options, and shape a practical next step.',
    features: ['Discovery and scoping', 'Solution recommendations', 'Tailored delivery plan'],
  },
]
