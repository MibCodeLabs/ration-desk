CREATE TABLE "areas" (
	"id" serial PRIMARY KEY NOT NULL,
	"desk_id" text NOT NULL,
	"name" text NOT NULL,
	"position" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "desks" (
	"id" text PRIMARY KEY NOT NULL,
	"next_slip" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "distributions" (
	"id" serial PRIMARY KEY NOT NULL,
	"desk_id" text NOT NULL,
	"slip" text NOT NULL,
	"cnic" text NOT NULL,
	"name" text NOT NULL,
	"area" text NOT NULL,
	"members" integer NOT NULL,
	"date" date NOT NULL,
	"package" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "families" (
	"id" serial PRIMARY KEY NOT NULL,
	"desk_id" text NOT NULL,
	"name" text NOT NULL,
	"cnic" text NOT NULL,
	"phone" text NOT NULL,
	"area" text NOT NULL,
	"members" integer NOT NULL,
	"income" integer NOT NULL,
	"status" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"desk_id" text NOT NULL,
	"user_id" integer NOT NULL,
	"expires_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stock" (
	"desk_id" text NOT NULL,
	"item" text NOT NULL,
	"quantity" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "stock_desk_id_item_pk" PRIMARY KEY("desk_id","item")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"desk_id" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" text NOT NULL,
	"status" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "areas" ADD CONSTRAINT "areas_desk_id_desks_id_fk" FOREIGN KEY ("desk_id") REFERENCES "public"."desks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "distributions" ADD CONSTRAINT "distributions_desk_id_desks_id_fk" FOREIGN KEY ("desk_id") REFERENCES "public"."desks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "families" ADD CONSTRAINT "families_desk_id_desks_id_fk" FOREIGN KEY ("desk_id") REFERENCES "public"."desks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_desk_id_desks_id_fk" FOREIGN KEY ("desk_id") REFERENCES "public"."desks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock" ADD CONSTRAINT "stock_desk_id_desks_id_fk" FOREIGN KEY ("desk_id") REFERENCES "public"."desks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_desk_id_desks_id_fk" FOREIGN KEY ("desk_id") REFERENCES "public"."desks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "areas_desk_name_uq" ON "areas" USING btree ("desk_id","name");--> statement-breakpoint
CREATE UNIQUE INDEX "distributions_desk_slip_uq" ON "distributions" USING btree ("desk_id","slip");--> statement-breakpoint
CREATE UNIQUE INDEX "families_desk_cnic_uq" ON "families" USING btree ("desk_id","cnic");--> statement-breakpoint
CREATE UNIQUE INDEX "families_desk_phone_uq" ON "families" USING btree ("desk_id","phone");--> statement-breakpoint
CREATE UNIQUE INDEX "users_desk_email_uq" ON "users" USING btree ("desk_id","email");