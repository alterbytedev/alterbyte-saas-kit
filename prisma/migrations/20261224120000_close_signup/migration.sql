-- People join by invitation, so public sign-up starts closed, also on sites that run already.
ALTER TABLE "SiteConfig" ALTER COLUMN "signup_enabled" SET DEFAULT false;
UPDATE "SiteConfig" SET "signup_enabled" = false;
