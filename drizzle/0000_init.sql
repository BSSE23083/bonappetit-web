CREATE TABLE "availability" (
	"date" text PRIMARY KEY NOT NULL,
	"closed" boolean DEFAULT false NOT NULL,
	"cake_limit" integer,
	"custom_allowed" boolean DEFAULT true NOT NULL,
	"note" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "custom_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"status" text DEFAULT 'Quote pending' NOT NULL,
	"name" text DEFAULT '' NOT NULL,
	"phone" text NOT NULL,
	"occasion" text NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"size" text NOT NULL,
	"tiers" text NOT NULL,
	"flavour" text NOT NULL,
	"eggless" boolean DEFAULT false NOT NULL,
	"date" text NOT NULL,
	"message" text DEFAULT '' NOT NULL,
	"budget" text,
	"photos" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"quote" jsonb,
	CONSTRAINT "custom_requests_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "flavours" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"surcharge" integer DEFAULT 0 NOT NULL,
	"swatch" text DEFAULT '#EADBBE' NOT NULL,
	"kind" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"customer_name" text NOT NULL,
	"phone" text NOT NULL,
	"method" text NOT NULL,
	"address" text,
	"date" text NOT NULL,
	"slot" text NOT NULL,
	"payment" text NOT NULL,
	"paid" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'Placed' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"lines" jsonb NOT NULL,
	"cake_count" integer DEFAULT 0 NOT NULL,
	"subtotal" integer NOT NULL,
	"delivery" integer NOT NULL,
	"total" integer NOT NULL,
	CONSTRAINT "orders_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"short" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"badge" text,
	"images" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"sizes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"flavour_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"eggless_price" integer,
	"message_on_cake" boolean DEFAULT false NOT NULL,
	"mix_up_to" integer,
	"active" boolean DEFAULT true NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "products_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
CREATE INDEX "requests_status_idx" ON "custom_requests" USING btree ("status");--> statement-breakpoint
CREATE INDEX "orders_date_idx" ON "orders" USING btree ("date");--> statement-breakpoint
CREATE INDEX "orders_status_idx" ON "orders" USING btree ("status");