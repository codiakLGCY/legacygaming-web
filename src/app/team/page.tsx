import { Users } from 'lucide-react';

export const metadata = {
  title: 'Team Legacy'
};

const TEAM_MEMBERS = [
  {
    name: 'Codiak',
    role: 'Co-Owner · Host & Editorial Lead',
    bio: 'Leads long-form reviews, Wish I Knew Sooner guides, and studio partnerships across RPGs, survival, and action titles.'
  },
  {
    name: 'Livid',
    role: 'Co-Owner · Host & Strategy Lead',
    bio: 'Covers deep-dive strategy, co-op survival, and competitive breakdowns across YouTube and TikTok.'
  },
  {
    name: 'Nos',
    role: 'Production & Video Team',
    bio: 'Placeholder bio — update anytime with real roles, favorite genres, and social links.'
  },
  {
    name: 'Apollo',
    role: 'Production & Video Team',
    bio: 'Placeholder bio — update anytime with real roles, favorite genres, and social links.'
  },
  {
    name: 'Clev',
    role: 'Production & Video Team',
    bio: 'Placeholder bio — update anytime with real roles, favorite genres, and social links.'
  },
  {
    name: 'Hman',
    role: 'Production & Video Team',
    bio: 'Placeholder bio — update anytime with real roles, favorite genres, and social links.'
  }
];

export default function TeamPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-10 border-b border-lg-border pb-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-lg-sky">
          <Users className="h-4 w-4" />
          The Crew
        </div>
        <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">Team Legacy</h1>
        <p className="mt-2 max-w-2xl text-sm text-lg-muted">
          The players, writers, and editors behind Legacy Gaming.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {TEAM_MEMBERS.map((member) => (
          <div
            key={member.name}
            className="rounded-2xl border border-lg-border bg-lg-surface p-6"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-lg-blue/20 text-lg font-extrabold text-lg-sky">
              {member.name.slice(0, 2).toUpperCase()}
            </div>
            <h2 className="mt-4 text-lg font-bold text-white">{member.name}</h2>
            <p className="text-xs font-semibold text-lg-sky">{member.role}</p>
            <p className="mt-3 text-sm leading-relaxed text-lg-muted">{member.bio}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
