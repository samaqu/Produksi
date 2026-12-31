CREATE TABLE "fabric_specs" (
	"code" text PRIMARY KEY NOT NULL,
	"status" text,
	"gsm" text,
	"composition" text,
	"starting_price" integer
);
--> statement-breakpoint
CREATE TABLE "fabric_rolls" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"color_id" uuid NOT NULL,
	"roll_no" integer NOT NULL,
	"amount" numeric(10, 2) NOT NULL,
	"unit" text NOT NULL,
	"received_at" date NOT NULL,
	"source" text,
	CONSTRAINT "fabric_rolls_color_roll_unique" UNIQUE("color_id","roll_no"),
	CONSTRAINT "fabric_rolls_unit_check" CHECK ("fabric_rolls"."unit" in ('yard','meter','pcs'))
);
--> statement-breakpoint
ALTER TABLE "fabric_rolls" ADD CONSTRAINT "fabric_rolls_color_id_colors_id_fk" FOREIGN KEY ("color_id") REFERENCES "public"."colors"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fabric_specs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "fabric_rolls" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
REVOKE ALL ON "fabric_specs", "fabric_rolls" FROM anon, authenticated;
