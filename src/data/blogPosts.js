export const blogPosts = [
  {
    slug: 'git-hygiene-github',
    title: 'Git hygiene: what slips through on GitHub',
    date: 'December 19, 2026',
    readTime: '2 min read',
    excerpt: 'Today I learned that clean-looking files are not enough. Attribution trailers, author metadata, hidden markers in PR descriptions, and leftover branches all need checking.',
    tags: ['Git', 'GitHub'],
    content: 'Over 18 and 19 December 2026 I went through my Git history closely. Today I learned how much can slip into public commits and pull requests without changing a single line of code. I now keep strict Git and publishing checks, based on the rules in developerinlondon/agentkit with a local check script that runs before anything goes out. The goal is simple: public commits, pull requests, issues, and written notes should stay clean, readable, and clearly authored by me. When you only skim a diff, a repository can look spotless. Checking the raw Git log and GitHub API metadata told a different story. Four things turned up again and again: Extra commit trailers on squash merges. Even when a branch commit looked clean, GitHub squash merges could pull unwanted attribution trailers from commit messages straight into the default branch. Unexpected author or committer fields on branches. A commit can carry the right changes while quietly recording a different author or committer name and email in its header. Hidden HTML comments and footers in pull request descriptions. In the rendered GitHub view these are easy to miss or tune out, yet they sit right inside the raw pull request body and API payload. Leftover merged branches. Once a pull request lands, old topic branches hang around and keep stale commit metadata visible if they are never removed. Once I saw the pattern, the cleanup followed the same four steps on every repository: Audit everything end to end. Check each repository\'s commit log, raw commit headers, pull request bodies, open branches, and changed files instead of trusting the summary view. Clean pull request metadata. Edit pull request descriptions to strip out hidden HTML comment markers and unwanted footers, leaving only the plain summary of the change. Rewrite a pushed tip commit cleanly. When an unwanted trailer had already reached the tip of the branch, rewrite that commit message while verifying that the Git tree SHA stayed identical. That way the repository files did not change by a single byte, and only the commit metadata was fixed. Delete merged branches. Remove every branch that had already been merged so old metadata and clutter do not linger. The main lesson from these two days is to treat Git metadata with the same care as the code itself. A change can look right in the diff and still publish details you never meant to leave in your history.',
  },
  {
    slug: 'git-crypt-decontamination-submodule-restructure',
    title: 'How I Decontaminated a Poisoned Git-Crypt Repo and Rebuilt My Entire Dotfiles Hierarchy',
    date: 'February 21, 2026',
    readTime: '12 min read',
    excerpt: 'A war story about git-crypt encrypting its own infrastructure files, a phantom self-referencing submodule, and three phases of surgical repair across five interconnected repositories.',
    tags: ['Git', 'DevOps', 'Systems'],
    content: 'git-crypt encrypting its own infrastructure files. phantom submodule pointing at itself. self-reinforcing poison loop. git attributes encrypting itself. circular dependency. dotfiles management. zsh utilities grepo gsub gsync. submodule restructure. branch remote cleanup. encryption decontamination. The fix was surgical. removed poisoned patterns from .gitcrypt. cleaned .gitattributes. gencrypt_setup function. _grepo_name generates repository names. parent-child format collision. config-zsh naming collision. _gisolate function. corrupted .gitignore. brew directory. detached HEAD states. git submodule update. main branch. push force. branch protection. GitHub. lessons learned.',
  },
  {
    slug: 'building-this-website',
    title: 'Building This Website with React & Vite',
    date: 'May 17, 2025',
    readTime: '4 min read',
    excerpt: 'A quick look into the tools and techniques used to create numansyed.com, including React for the UI, Vite for the build tool, and a custom theme system.',
    tags: ['React', 'Web Dev', 'Tutorial'],
    content: 'React Vite. React Router. CSS Modules. dark light theme. CSS custom properties. local storage. theme toggle. personal website. modern JavaScript stack. frontend tooling. component based architecture. reusable UI elements. responsive design.',
  },
  {
    slug: 'importance-of-dark-mode',
    title: 'The Importance of Dark Mode in Modern Web Design',
    date: 'May 16, 2025',
    readTime: '5 min read',
    excerpt: 'Why every modern website should consider a dark theme option for user comfort, accessibility, and aesthetic appeal.',
    tags: ['Design', 'UX', 'Accessibility'],
    content: 'dark mode. eye strain. low-light environments. readability. OLED AMOLED screens. battery savings. aesthetic appeal. modern web design. accessibility. visual impairments. photophobia. user experience. CSS custom properties.',
  },
  {
    slug: 'responsive-design-principles',
    title: 'Core Principles of Responsive Web Design',
    date: 'May 15, 2025',
    readTime: '6 min read',
    excerpt: 'Ensuring your website looks and functions great on all devices, from desktops to smartphones, is crucial. Here are some key principles.',
    tags: ['Design', 'CSS', 'Mobile'],
    content: 'responsive web design. RWD. fluid grids. flexible images. media queries. mobile-first approach. content prioritization. relative units. percentages. max-width. screen sizes. devices. tablets. phones. desktop. breakpoints.',
  },
];

export const popularPosts = [
  { slug: 'git-crypt-decontamination-submodule-restructure', title: 'Decontaminating a Poisoned Git-Crypt Repo', reads: '2.4k' },
  { slug: 'building-this-website', title: 'Building This Website', reads: '1.8k' },
  { slug: 'importance-of-dark-mode', title: 'Dark Mode in Modern Web Design', reads: '1.2k' },
];

export const allTopics = ['Programming', 'DevOps', 'Web Development', 'Design', 'Tutorial', 'Systems', 'Git', 'React', 'CSS', 'Mobile', 'UX', 'Accessibility'];
