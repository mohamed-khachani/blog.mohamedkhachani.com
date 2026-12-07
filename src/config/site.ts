export const site = {
  name: 'Fieldnotes',
  author: 'Mohamed Khachani',
  description:
    'Notes on intelligent systems, software, and the ideas underneath.',
  introduction:
    'Notes on software, intelligent systems, and the mathematics underneath. Written to understand things a little better.',
  biography:
    'I’m Mohamed, a developer and technology enthusiast exploring how things work—from learning algorithms to the systems that run them. This is my notebook for ideas, experiments, and carefully explained engineering.',
  url: import.meta.env?.SITE || 'https://blog.mohamedkhachani.com',
  email: '',
  github: '',
  linkedin: '',
  background: [] as string[],
  researchInterests: [
    'Learning algorithms and intelligent systems',
    'Reliable software and distributed systems',
    'Signals, mathematics, and reproducible experiments',
  ],
  profiles: [] as { label: string; href: string }[],
  navigation: [
    { label: 'Articles', href: '/blog/' },
    { label: 'Topics', href: '/topics/' },
    { label: 'Archive', href: '/archive/' },
    { label: 'About', href: '/about/' },
  ],
  seo: { title: 'Fieldnotes — Mohamed Khachani', image: '/social.png' },
  footer: 'An independent notebook. Always a work in progress.',
  features: { search: true },
};
