import blogData from '../generated/blogPosts.json';

export const blogPosts = Array.isArray(blogData?.posts) ? blogData.posts : [];

export const popularPosts = [
  { slug: 'git-crypt-decontamination-submodule-restructure', title: 'Decontaminating a Poisoned Git-Crypt Repo', reads: '2.4k' },
  { slug: 'building-this-website', title: 'Building This Website', reads: '1.8k' },
  { slug: 'importance-of-dark-mode', title: 'Dark Mode in Modern Web Design', reads: '1.2k' },
];

export const allTopics = ['Programming', 'DevOps', 'Web Development', 'Design', 'Tutorial', 'Systems', 'Git', 'React', 'CSS', 'Mobile', 'UX', 'Accessibility'];
