This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Traveler accounts and website travel desk

The public site uses Clerk accounts. Signed-in travelers can find their bookings and custom trip requests at `/my-trip`. Guest submissions can be found by entering the reference and original contact details. Chat requires an account and saves replies in the website conversation.

At `/admin/website`, the team can publish departures, review requests and reply to chats. A booking starts as a request. Confirming it allocates seats, and cancelling releases them. Arrange prices and payments directly with the traveler. Existing demo records are still available in the original desk and browser.

### Run locally

1. Set the Clerk development publishable and secret keys in `.env.local`, with Clerk sign-in and sign-up paths set to `/sign-in` and `/sign-up`.
2. Add approved Clerk user IDs to `TRAVEL_TEAM_USER_IDS` in `.env.local` as a comma-separated list.
3. Run `npx wrangler d1 migrations apply TRAVEL_DB --local`, then `npm run dev`.
4. Sign in at `/admin/website` and publish a real departure to make it appear on `/upcoming`.

### Deploy to Cloudflare

Create a D1 database in the same Cloudflare account as the Worker. In `wrangler.jsonc`, set a `TRAVEL_DB` D1 binding with the real database name, database ID and `"migrations_dir": "migrations"` in each deployed environment. The top-level database ID is for local development. Use separate databases for preview and production.

Apply the migrations to the intended remote environment (for production, `npx wrangler d1 migrations apply TRAVEL_DB --env production --remote`). Set the approved production Clerk user IDs in the Worker secret `TRAVEL_TEAM_USER_IDS`, and configure the matching production Clerk keys before deploying. Use the production publishable key at build time and the secret key in Worker configuration.
