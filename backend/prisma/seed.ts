import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Seed Categories
  const categories = [
    { name: 'Portfolio', slug: 'portfolio', description: 'Developer portfolios and personal showcase websites', icon: 'UserCheck' },
    { name: 'E-Commerce', slug: 'e-commerce', description: 'Online storefronts, product catalogs, and payment flows', icon: 'ShoppingCart' },
    { name: 'Dashboard', slug: 'dashboard', description: 'Analytics dashboards, admin panels, and data visualizations', icon: 'LayoutDashboard' },
    { name: 'Landing Page', slug: 'landing-page', description: 'Product marketing pages and conversion-focused designs', icon: 'Globe' },
    { name: 'SaaS', slug: 'saas', description: 'Software as a Service applications and web tools', icon: 'Cloud' },
    { name: 'Games', slug: 'games', description: 'Interactive browser games, canvas animations, and web graphics', icon: 'Gamepad2' },
    { name: 'Productivity', slug: 'productivity', description: 'Task managers, notebooks, and workflow tools', icon: 'CheckSquare' },
    { name: 'Entertainment', slug: 'entertainment', description: 'Music players, video streaming, and media apps', icon: 'Film' }
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: cat,
      create: cat,
    });
  }
  console.log('✅ Categories seeded');

  // Seed Admin User
  const adminPasswordHash = await bcrypt.hash('admin123456', 10);
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@webhub.dev' },
    update: {},
    create: {
      username: 'webhub_admin',
      email: 'admin@webhub.dev',
      passwordHash: adminPasswordHash,
      displayName: 'WebHub Admin',
      bio: 'Platform maintainer and community curator.',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
      role: 'ADMIN',
      websiteUrl: 'https://webhub.dev'
    }
  });

  // Seed Demo User
  const demoPasswordHash = await bcrypt.hash('developer123', 10);
  const demoUser = await prisma.user.upsert({
    where: { email: 'alex@dev.io' },
    update: {},
    create: {
      username: 'alex_creator',
      email: 'alex@dev.io',
      passwordHash: demoPasswordHash,
      displayName: 'Alex Morgan',
      bio: 'Full Stack Engineer & Open Source Enthusiast. Crafting responsive web apps.',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
      websiteUrl: 'https://alexmorgan.dev',
      githubAccount: {
        create: {
          githubUserId: '9948123',
          githubUsername: 'alexmorgan-dev',
          accessToken: 'mock_demo_github_access_token_123'
        }
      }
    }
  });

  const sarahUser = await prisma.user.upsert({
    where: { email: 'sarah@ui.design' },
    update: {},
    create: {
      username: 'sarah_ui',
      email: 'sarah@ui.design',
      passwordHash: demoPasswordHash,
      displayName: 'Sarah Chen',
      bio: 'Frontend Architect passionate about Design Systems & React.',
      avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80',
      websiteUrl: 'https://sarahchen.design'
    }
  });

  console.log('✅ Users seeded');

  // Categories map
  const portfolioCat = await prisma.category.findUnique({ where: { slug: 'portfolio' } });
  const dashboardCat = await prisma.category.findUnique({ where: { slug: 'dashboard' } });
  const saasCat = await prisma.category.findUnique({ where: { slug: 'saas' } });

  // Seed Demo Projects
  const project1 = await prisma.project.create({
    data: {
      ownerId: demoUser.id,
      githubRepoId: '74125896',
      githubOwner: 'octocat',
      githubRepoName: 'Spoon-Knife',
      githubUrl: 'https://github.com/octocat/Spoon-Knife',
      defaultBranch: 'main',
      title: 'DevSpace — Developer Portfolio Template',
      description: 'Ultra-fast minimalist developer portfolio template with dark mode, MDX blog integration, and dynamic GitHub project sync.',
      thumbnailUrl: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80',
      liveUrl: 'https://react.dev',
      categoryId: portfolioCat?.id,
      visibility: 'PUBLIC',
      featured: true,
      viewCount: 1420,
      technologies: {
        create: [
          { name: 'React', category: 'Frontend' },
          { name: 'TypeScript', category: 'Language' },
          { name: 'Tailwind CSS', category: 'Styling' },
          { name: 'Vite', category: 'Tooling' }
        ]
      }
    }
  });

  const project2 = await prisma.project.create({
    data: {
      ownerId: sarahUser.id,
      githubRepoId: '85296314',
      githubOwner: 'facebook',
      githubRepoName: 'react',
      githubUrl: 'https://github.com/facebook/react',
      defaultBranch: 'main',
      title: 'Nexus Analytics Dashboard',
      description: 'Real-time interactive analytics dashboard for SaaS metrics, revenue telemetry, user retention charts, and active session monitors.',
      thumbnailUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80',
      liveUrl: 'https://vitejs.dev',
      categoryId: dashboardCat?.id,
      visibility: 'PUBLIC',
      featured: true,
      viewCount: 2890,
      technologies: {
        create: [
          { name: 'React', category: 'Frontend' },
          { name: 'Chart.js', category: 'Visualization' },
          { name: 'Tailwind CSS', category: 'Styling' },
          { name: 'Node.js', category: 'Backend' }
        ]
      }
    }
  });

  const project3 = await prisma.project.create({
    data: {
      ownerId: demoUser.id,
      githubRepoId: '12398745',
      githubOwner: 'twbs',
      githubRepoName: 'bootstrap',
      githubUrl: 'https://github.com/twbs/bootstrap',
      defaultBranch: 'main',
      title: 'TaskPulse SaaS Workspace',
      description: 'AI-assisted Kanban workspace for agile developer teams with real-time collaboration and automated status updates.',
      thumbnailUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80',
      liveUrl: 'https://tailwindcss.com',
      categoryId: saasCat?.id,
      visibility: 'PUBLIC',
      featured: false,
      viewCount: 640,
      technologies: {
        create: [
          { name: 'TypeScript', category: 'Language' },
          { name: 'Express', category: 'Backend' },
          { name: 'Prisma', category: 'Database' }
        ]
      }
    }
  });

  // Seed Likes & Bookmarks & Comments
  await prisma.like.create({ data: { userId: sarahUser.id, projectId: project1.id } });
  await prisma.like.create({ data: { userId: adminUser.id, projectId: project1.id } });
  await prisma.like.create({ data: { userId: demoUser.id, projectId: project2.id } });

  await prisma.bookmark.create({ data: { userId: sarahUser.id, projectId: project1.id } });
  await prisma.bookmark.create({ data: { userId: adminUser.id, projectId: project2.id } });

  await prisma.comment.create({
    data: {
      userId: sarahUser.id,
      projectId: project1.id,
      content: 'This portfolio layout is incredibly clean! Loved the dark mode palette and smooth transitions.'
    }
  });

  await prisma.comment.create({
    data: {
      userId: demoUser.id,
      projectId: project2.id,
      content: 'The retention charts rendering performance is super crisp. Great work!'
    }
  });

  console.log('✅ Demo Projects, Likes, Bookmarks, and Comments seeded');
  console.log('🎉 Database seeding complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
