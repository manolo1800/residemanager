ALTER TABLE "condo_structures" ADD COLUMN IF NOT EXISTS "housing_count" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "condo_structures" ADD COLUMN IF NOT EXISTS "numbering_type" varchar(50);--> statement-breakpoint
ALTER TABLE "condo_structures" ADD COLUMN IF NOT EXISTS "has_private_parking" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "condo_structures" ADD COLUMN IF NOT EXISTS "parking_spots_per_owner" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "units" ALTER COLUMN "code" DROP NOT NULL;
