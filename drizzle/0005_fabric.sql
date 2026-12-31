CREATE TABLE "fabric_movements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"color_id" uuid NOT NULL,
	"yards" numeric(10, 2) NOT NULL,
	"rolls" integer DEFAULT 0 NOT NULL,
	"kind" text NOT NULL,
	"note" text,
	"occurred_at" date NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "fabric_movements_kind_check" CHECK ("fabric_movements"."kind" in ('opening','in','out'))
);
--> statement-breakpoint
ALTER TABLE "fabric_movements" ADD CONSTRAINT "fabric_movements_color_id_colors_id_fk" FOREIGN KEY ("color_id") REFERENCES "public"."colors"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fabric_movements" ADD CONSTRAINT "fabric_movements_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fabric_movements" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
REVOKE ALL ON "fabric_movements" FROM anon, authenticated;
