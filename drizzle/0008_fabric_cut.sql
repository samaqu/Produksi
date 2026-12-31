ALTER TABLE "production_plans" ADD COLUMN "cuts_fabric" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "fabric_movements" ADD COLUMN "plan_id" uuid;--> statement-breakpoint
ALTER TABLE "fabric_movements" ADD CONSTRAINT "fabric_movements_plan_id_production_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."production_plans"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fabric_movements" ADD CONSTRAINT "fabric_movements_plan_color_unique" UNIQUE("plan_id","color_id");