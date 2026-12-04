ALTER TABLE "orders" ALTER COLUMN "method" SET DEFAULT 'pickup';--> statement-breakpoint
ALTER TABLE "flavours" ADD COLUMN "tag" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "occasions" jsonb DEFAULT '[]'::jsonb NOT NULL;