import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  // Two serverless instances can start on the same empty database. The second waits here for the
  // first to finish and then finds the tables, instead of failing on them and stopping the server.
  await db.execute(sql`SELECT pg_advisory_xact_lock(20261224)`)
  const existing = await db.execute(sql`SELECT to_regclass('public.users') AS users_table`)
  if (existing.rows[0]?.users_table) return

  await db.execute(sql`
   CREATE TYPE "public"."enum_users_role" AS ENUM('admin', 'data_entry', 'checker', 'orders', 'customer', 'wholesale');
  CREATE TYPE "public"."enum_vehicles_fuel" AS ENUM('petrol', 'diesel', 'hybrid', 'electric');
  CREATE TYPE "public"."enum_parts_condition" AS ENUM('new', 'refurbished', 'used');
  CREATE TYPE "public"."enum_parts_status" AS ENUM('draft', 'published', 'archived');
  CREATE TYPE "public"."enum_part_number_aliases_type" AS ENUM('OEM', 'aftermarket', 'supplier');
  CREATE TYPE "public"."enum_customers_type" AS ENUM('retail', 'wholesale');
  CREATE TYPE "public"."enum_orders_items_fit_status_at_order" AS ENUM('select_car', 'fits', 'nofit', 'confirm_whatsapp');
  CREATE TYPE "public"."enum_orders_status" AS ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled');
  CREATE TYPE "public"."enum_orders_payment_method" AS ENUM('cod', 'bank_transfer');
  CREATE TYPE "public"."enum_orders_payment_status" AS ENUM('pending', 'advance_paid', 'paid', 'failed');
  CREATE TYPE "public"."enum_payments_method" AS ENUM('cod', 'bank_transfer', 'jazzcash', 'easypaisa');
  CREATE TYPE "public"."enum_payments_status" AS ENUM('pending', 'verified', 'failed', 'refunded');
  CREATE TYPE "public"."enum_shipments_status" AS ENUM('dispatched', 'in_transit', 'delivered', 'returned');
  CREATE TYPE "public"."enum_return_requests_status" AS ENUM('requested', 'approved', 'rejected', 'completed');
  CREATE TYPE "public"."enum_wholesale_accounts_status" AS ENUM('pending', 'active', 'suspended');
  CREATE TYPE "public"."enum_part_requests_status" AS ENUM('pending', 'sourced', 'unavailable');
  CREATE TYPE "public"."enum_import_jobs_file_type" AS ENUM('parts', 'fitment', 'vehicles', 'categories', 'brands');
  CREATE TYPE "public"."enum_import_jobs_status" AS ENUM('dry_run', 'completed', 'failed');
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"role" "enum_users_role" DEFAULT 'customer' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "vehicle_makes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "vehicle_models" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"make_id" integer NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "vehicles" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"model_id" integer NOT NULL,
  	"year_from" numeric NOT NULL,
  	"year_to" numeric NOT NULL,
  	"engine" varchar NOT NULL,
  	"fuel" "enum_vehicles_fuel" DEFAULT 'petrol' NOT NULL,
  	"display_name" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "categories" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"icon" varchar,
  	"sort_order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "brands" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar,
  	"origin_country" varchar,
  	"is_genuine" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "parts_photos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"url" varchar NOT NULL
  );
  
  CREATE TABLE "parts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"sku" varchar NOT NULL,
  	"part_number" varchar NOT NULL,
  	"part_number_normalised" varchar,
  	"title" varchar NOT NULL,
  	"keywords_en" varchar,
  	"keywords_ur" varchar,
  	"category_id" integer NOT NULL,
  	"brand_id" integer NOT NULL,
  	"origin" varchar,
  	"condition" "enum_parts_condition" DEFAULT 'new' NOT NULL,
  	"position" varchar,
  	"pieces_per_set" numeric DEFAULT 1,
  	"specs" varchar,
  	"warranty_months" numeric DEFAULT 0,
  	"price_pkr" numeric NOT NULL,
  	"cost" numeric,
  	"stock" numeric DEFAULT 0 NOT NULL,
  	"reorder_level" numeric DEFAULT 5,
  	"weight_kg" numeric DEFAULT 0.5,
  	"is_heavy" boolean DEFAULT false,
  	"fitment_complete" boolean DEFAULT false,
  	"status" "enum_parts_status" DEFAULT 'draft' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "part_number_aliases" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"part_id" integer NOT NULL,
  	"number" varchar NOT NULL,
  	"normalised_number" varchar,
  	"type" "enum_part_number_aliases_type" DEFAULT 'aftermarket' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "fitment" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"part_id" integer NOT NULL,
  	"vehicle_id" integer NOT NULL,
  	"position_note" varchar,
  	"verified" boolean DEFAULT false,
  	"verified_by_id" integer,
  	"verified_at" timestamp(3) with time zone,
  	"source" varchar,
  	"created_by_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "customers" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"phone" varchar NOT NULL,
  	"whatsapp_opt_in" boolean DEFAULT true,
  	"type" "enum_customers_type" DEFAULT 'retail' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "garage_vehicles" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"customer_id" integer,
  	"session_id" varchar,
  	"vehicle_id" integer NOT NULL,
  	"nickname" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "addresses" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"customer_id" integer NOT NULL,
  	"city" varchar NOT NULL,
  	"address" varchar NOT NULL,
  	"landmark" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "orders_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"part_id" integer NOT NULL,
  	"quantity" numeric DEFAULT 1 NOT NULL,
  	"price" numeric NOT NULL,
  	"fit_status_at_order" "enum_orders_items_fit_status_at_order"
  );
  
  CREATE TABLE "orders" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"number" varchar NOT NULL,
  	"customer_id" integer NOT NULL,
  	"vehicle_id" integer,
  	"status" "enum_orders_status" DEFAULT 'pending' NOT NULL,
  	"payment_method" "enum_orders_payment_method" DEFAULT 'cod' NOT NULL,
  	"payment_status" "enum_orders_payment_status" DEFAULT 'pending' NOT NULL,
  	"totals" numeric NOT NULL,
  	"advance_required" numeric DEFAULT 0,
  	"advance_paid" numeric DEFAULT 0,
  	"courier" varchar,
  	"tracking" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payments" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order_id" integer NOT NULL,
  	"method" "enum_payments_method" NOT NULL,
  	"amount" numeric NOT NULL,
  	"status" "enum_payments_status" DEFAULT 'pending' NOT NULL,
  	"reference" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "shipments" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order_id" integer NOT NULL,
  	"courier" varchar NOT NULL,
  	"tracking_number" varchar NOT NULL,
  	"status" "enum_shipments_status" DEFAULT 'dispatched' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "return_requests" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order_id" integer NOT NULL,
  	"reason" varchar NOT NULL,
  	"status" "enum_return_requests_status" DEFAULT 'requested' NOT NULL,
  	"notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "wholesale_accounts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"customer_id" integer NOT NULL,
  	"status" "enum_wholesale_accounts_status" DEFAULT 'pending' NOT NULL,
  	"credit_limit" numeric DEFAULT 0,
  	"price_tier_id" integer,
  	"notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "price_tiers" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"discount_percent" numeric DEFAULT 0 NOT NULL,
  	"description" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "search_logs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"query" varchar NOT NULL,
  	"result_count" numeric DEFAULT 0,
  	"vehicle_id" integer,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "part_requests" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"phone" varchar NOT NULL,
  	"car" varchar NOT NULL,
  	"photo" varchar,
  	"status" "enum_part_requests_status" DEFAULT 'pending' NOT NULL,
  	"notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "import_jobs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"file" varchar NOT NULL,
  	"file_type" "enum_import_jobs_file_type" NOT NULL,
  	"status" "enum_import_jobs_status" DEFAULT 'dry_run' NOT NULL,
  	"dry_run" boolean DEFAULT true,
  	"rows_imported" numeric DEFAULT 0,
  	"rows_failed" numeric DEFAULT 0,
  	"total_rows" numeric DEFAULT 0,
  	"error_report" varchar,
  	"error_report_csv_id" integer,
  	"created_by_id" integer NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer,
  	"media_id" integer,
  	"vehicle_makes_id" integer,
  	"vehicle_models_id" integer,
  	"vehicles_id" integer,
  	"categories_id" integer,
  	"brands_id" integer,
  	"parts_id" integer,
  	"part_number_aliases_id" integer,
  	"fitment_id" integer,
  	"customers_id" integer,
  	"garage_vehicles_id" integer,
  	"addresses_id" integer,
  	"orders_id" integer,
  	"payments_id" integer,
  	"shipments_id" integer,
  	"return_requests_id" integer,
  	"wholesale_accounts_id" integer,
  	"price_tiers_id" integer,
  	"search_logs_id" integer,
  	"part_requests_id" integer,
  	"import_jobs_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"store_name" varchar DEFAULT 'H.M TRADERS' NOT NULL,
  	"tagline" varchar DEFAULT 'Genuine Auto Parts Pakistan',
  	"whatsapp_number" varchar DEFAULT '+923001234567' NOT NULL,
  	"default_advance_percentage" numeric DEFAULT 15 NOT NULL,
  	"announcement_banner" varchar DEFAULT '📦 Genuine & OEM Auto Parts Across Pakistan | Cash on Delivery & Bank Transfer',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "vehicle_models" ADD CONSTRAINT "vehicle_models_make_id_vehicle_makes_id_fk" FOREIGN KEY ("make_id") REFERENCES "public"."vehicle_makes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_model_id_vehicle_models_id_fk" FOREIGN KEY ("model_id") REFERENCES "public"."vehicle_models"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "categories" ADD CONSTRAINT "categories_parent_id_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "parts_photos" ADD CONSTRAINT "parts_photos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."parts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "parts" ADD CONSTRAINT "parts_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "parts" ADD CONSTRAINT "parts_brand_id_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "part_number_aliases" ADD CONSTRAINT "part_number_aliases_part_id_parts_id_fk" FOREIGN KEY ("part_id") REFERENCES "public"."parts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "fitment" ADD CONSTRAINT "fitment_part_id_parts_id_fk" FOREIGN KEY ("part_id") REFERENCES "public"."parts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "fitment" ADD CONSTRAINT "fitment_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "fitment" ADD CONSTRAINT "fitment_verified_by_id_users_id_fk" FOREIGN KEY ("verified_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "fitment" ADD CONSTRAINT "fitment_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "garage_vehicles" ADD CONSTRAINT "garage_vehicles_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "garage_vehicles" ADD CONSTRAINT "garage_vehicles_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "addresses" ADD CONSTRAINT "addresses_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "orders_items" ADD CONSTRAINT "orders_items_part_id_parts_id_fk" FOREIGN KEY ("part_id") REFERENCES "public"."parts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "orders_items" ADD CONSTRAINT "orders_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "orders" ADD CONSTRAINT "orders_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "orders" ADD CONSTRAINT "orders_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payments" ADD CONSTRAINT "payments_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "shipments" ADD CONSTRAINT "shipments_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "return_requests" ADD CONSTRAINT "return_requests_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "wholesale_accounts" ADD CONSTRAINT "wholesale_accounts_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "wholesale_accounts" ADD CONSTRAINT "wholesale_accounts_price_tier_id_price_tiers_id_fk" FOREIGN KEY ("price_tier_id") REFERENCES "public"."price_tiers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "search_logs" ADD CONSTRAINT "search_logs_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "import_jobs" ADD CONSTRAINT "import_jobs_error_report_csv_id_media_id_fk" FOREIGN KEY ("error_report_csv_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "import_jobs" ADD CONSTRAINT "import_jobs_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_vehicle_makes_fk" FOREIGN KEY ("vehicle_makes_id") REFERENCES "public"."vehicle_makes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_vehicle_models_fk" FOREIGN KEY ("vehicle_models_id") REFERENCES "public"."vehicle_models"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_vehicles_fk" FOREIGN KEY ("vehicles_id") REFERENCES "public"."vehicles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_brands_fk" FOREIGN KEY ("brands_id") REFERENCES "public"."brands"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parts_fk" FOREIGN KEY ("parts_id") REFERENCES "public"."parts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_part_number_aliases_fk" FOREIGN KEY ("part_number_aliases_id") REFERENCES "public"."part_number_aliases"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_fitment_fk" FOREIGN KEY ("fitment_id") REFERENCES "public"."fitment"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_customers_fk" FOREIGN KEY ("customers_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_garage_vehicles_fk" FOREIGN KEY ("garage_vehicles_id") REFERENCES "public"."garage_vehicles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_addresses_fk" FOREIGN KEY ("addresses_id") REFERENCES "public"."addresses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_orders_fk" FOREIGN KEY ("orders_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payments_fk" FOREIGN KEY ("payments_id") REFERENCES "public"."payments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_shipments_fk" FOREIGN KEY ("shipments_id") REFERENCES "public"."shipments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_return_requests_fk" FOREIGN KEY ("return_requests_id") REFERENCES "public"."return_requests"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_wholesale_accounts_fk" FOREIGN KEY ("wholesale_accounts_id") REFERENCES "public"."wholesale_accounts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_price_tiers_fk" FOREIGN KEY ("price_tiers_id") REFERENCES "public"."price_tiers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_search_logs_fk" FOREIGN KEY ("search_logs_id") REFERENCES "public"."search_logs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_part_requests_fk" FOREIGN KEY ("part_requests_id") REFERENCES "public"."part_requests"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_import_jobs_fk" FOREIGN KEY ("import_jobs_id") REFERENCES "public"."import_jobs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE UNIQUE INDEX "vehicle_makes_name_idx" ON "vehicle_makes" USING btree ("name");
  CREATE UNIQUE INDEX "vehicle_makes_slug_idx" ON "vehicle_makes" USING btree ("slug");
  CREATE INDEX "vehicle_makes_updated_at_idx" ON "vehicle_makes" USING btree ("updated_at");
  CREATE INDEX "vehicle_makes_created_at_idx" ON "vehicle_makes" USING btree ("created_at");
  CREATE UNIQUE INDEX "vehicle_models_slug_idx" ON "vehicle_models" USING btree ("slug");
  CREATE INDEX "vehicle_models_make_idx" ON "vehicle_models" USING btree ("make_id");
  CREATE INDEX "vehicle_models_updated_at_idx" ON "vehicle_models" USING btree ("updated_at");
  CREATE INDEX "vehicle_models_created_at_idx" ON "vehicle_models" USING btree ("created_at");
  CREATE INDEX "vehicles_model_idx" ON "vehicles" USING btree ("model_id");
  CREATE INDEX "vehicles_display_name_idx" ON "vehicles" USING btree ("display_name");
  CREATE INDEX "vehicles_updated_at_idx" ON "vehicles" USING btree ("updated_at");
  CREATE INDEX "vehicles_created_at_idx" ON "vehicles" USING btree ("created_at");
  CREATE INDEX "categories_parent_idx" ON "categories" USING btree ("parent_id");
  CREATE UNIQUE INDEX "categories_slug_idx" ON "categories" USING btree ("slug");
  CREATE INDEX "categories_updated_at_idx" ON "categories" USING btree ("updated_at");
  CREATE INDEX "categories_created_at_idx" ON "categories" USING btree ("created_at");
  CREATE UNIQUE INDEX "brands_name_idx" ON "brands" USING btree ("name");
  CREATE UNIQUE INDEX "brands_slug_idx" ON "brands" USING btree ("slug");
  CREATE INDEX "brands_updated_at_idx" ON "brands" USING btree ("updated_at");
  CREATE INDEX "brands_created_at_idx" ON "brands" USING btree ("created_at");
  CREATE INDEX "parts_photos_order_idx" ON "parts_photos" USING btree ("_order");
  CREATE INDEX "parts_photos_parent_id_idx" ON "parts_photos" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "parts_sku_idx" ON "parts" USING btree ("sku");
  CREATE INDEX "parts_part_number_idx" ON "parts" USING btree ("part_number");
  CREATE INDEX "parts_part_number_normalised_idx" ON "parts" USING btree ("part_number_normalised");
  CREATE INDEX "parts_title_idx" ON "parts" USING btree ("title");
  CREATE INDEX "parts_category_idx" ON "parts" USING btree ("category_id");
  CREATE INDEX "parts_brand_idx" ON "parts" USING btree ("brand_id");
  CREATE INDEX "parts_updated_at_idx" ON "parts" USING btree ("updated_at");
  CREATE INDEX "parts_created_at_idx" ON "parts" USING btree ("created_at");
  CREATE INDEX "part_number_aliases_part_idx" ON "part_number_aliases" USING btree ("part_id");
  CREATE INDEX "part_number_aliases_number_idx" ON "part_number_aliases" USING btree ("number");
  CREATE INDEX "part_number_aliases_normalised_number_idx" ON "part_number_aliases" USING btree ("normalised_number");
  CREATE INDEX "part_number_aliases_updated_at_idx" ON "part_number_aliases" USING btree ("updated_at");
  CREATE INDEX "part_number_aliases_created_at_idx" ON "part_number_aliases" USING btree ("created_at");
  CREATE INDEX "fitment_part_idx" ON "fitment" USING btree ("part_id");
  CREATE INDEX "fitment_vehicle_idx" ON "fitment" USING btree ("vehicle_id");
  CREATE INDEX "fitment_verified_by_idx" ON "fitment" USING btree ("verified_by_id");
  CREATE INDEX "fitment_created_by_idx" ON "fitment" USING btree ("created_by_id");
  CREATE INDEX "fitment_updated_at_idx" ON "fitment" USING btree ("updated_at");
  CREATE INDEX "fitment_created_at_idx" ON "fitment" USING btree ("created_at");
  CREATE INDEX "customers_phone_idx" ON "customers" USING btree ("phone");
  CREATE INDEX "customers_updated_at_idx" ON "customers" USING btree ("updated_at");
  CREATE INDEX "customers_created_at_idx" ON "customers" USING btree ("created_at");
  CREATE INDEX "garage_vehicles_customer_idx" ON "garage_vehicles" USING btree ("customer_id");
  CREATE INDEX "garage_vehicles_session_id_idx" ON "garage_vehicles" USING btree ("session_id");
  CREATE INDEX "garage_vehicles_vehicle_idx" ON "garage_vehicles" USING btree ("vehicle_id");
  CREATE INDEX "garage_vehicles_updated_at_idx" ON "garage_vehicles" USING btree ("updated_at");
  CREATE INDEX "garage_vehicles_created_at_idx" ON "garage_vehicles" USING btree ("created_at");
  CREATE INDEX "addresses_customer_idx" ON "addresses" USING btree ("customer_id");
  CREATE INDEX "addresses_city_idx" ON "addresses" USING btree ("city");
  CREATE INDEX "addresses_updated_at_idx" ON "addresses" USING btree ("updated_at");
  CREATE INDEX "addresses_created_at_idx" ON "addresses" USING btree ("created_at");
  CREATE INDEX "orders_items_order_idx" ON "orders_items" USING btree ("_order");
  CREATE INDEX "orders_items_parent_id_idx" ON "orders_items" USING btree ("_parent_id");
  CREATE INDEX "orders_items_part_idx" ON "orders_items" USING btree ("part_id");
  CREATE UNIQUE INDEX "orders_number_idx" ON "orders" USING btree ("number");
  CREATE INDEX "orders_customer_idx" ON "orders" USING btree ("customer_id");
  CREATE INDEX "orders_vehicle_idx" ON "orders" USING btree ("vehicle_id");
  CREATE INDEX "orders_updated_at_idx" ON "orders" USING btree ("updated_at");
  CREATE INDEX "orders_created_at_idx" ON "orders" USING btree ("created_at");
  CREATE INDEX "payments_order_idx" ON "payments" USING btree ("order_id");
  CREATE INDEX "payments_updated_at_idx" ON "payments" USING btree ("updated_at");
  CREATE INDEX "payments_created_at_idx" ON "payments" USING btree ("created_at");
  CREATE INDEX "shipments_order_idx" ON "shipments" USING btree ("order_id");
  CREATE UNIQUE INDEX "shipments_tracking_number_idx" ON "shipments" USING btree ("tracking_number");
  CREATE INDEX "shipments_updated_at_idx" ON "shipments" USING btree ("updated_at");
  CREATE INDEX "shipments_created_at_idx" ON "shipments" USING btree ("created_at");
  CREATE INDEX "return_requests_order_idx" ON "return_requests" USING btree ("order_id");
  CREATE INDEX "return_requests_updated_at_idx" ON "return_requests" USING btree ("updated_at");
  CREATE INDEX "return_requests_created_at_idx" ON "return_requests" USING btree ("created_at");
  CREATE UNIQUE INDEX "wholesale_accounts_customer_idx" ON "wholesale_accounts" USING btree ("customer_id");
  CREATE INDEX "wholesale_accounts_price_tier_idx" ON "wholesale_accounts" USING btree ("price_tier_id");
  CREATE INDEX "wholesale_accounts_updated_at_idx" ON "wholesale_accounts" USING btree ("updated_at");
  CREATE INDEX "wholesale_accounts_created_at_idx" ON "wholesale_accounts" USING btree ("created_at");
  CREATE UNIQUE INDEX "price_tiers_name_idx" ON "price_tiers" USING btree ("name");
  CREATE INDEX "price_tiers_updated_at_idx" ON "price_tiers" USING btree ("updated_at");
  CREATE INDEX "price_tiers_created_at_idx" ON "price_tiers" USING btree ("created_at");
  CREATE INDEX "search_logs_query_idx" ON "search_logs" USING btree ("query");
  CREATE INDEX "search_logs_vehicle_idx" ON "search_logs" USING btree ("vehicle_id");
  CREATE INDEX "search_logs_updated_at_idx" ON "search_logs" USING btree ("updated_at");
  CREATE INDEX "search_logs_created_at_idx" ON "search_logs" USING btree ("created_at");
  CREATE INDEX "part_requests_phone_idx" ON "part_requests" USING btree ("phone");
  CREATE INDEX "part_requests_updated_at_idx" ON "part_requests" USING btree ("updated_at");
  CREATE INDEX "part_requests_created_at_idx" ON "part_requests" USING btree ("created_at");
  CREATE INDEX "import_jobs_file_type_idx" ON "import_jobs" USING btree ("file_type");
  CREATE INDEX "import_jobs_status_idx" ON "import_jobs" USING btree ("status");
  CREATE INDEX "import_jobs_error_report_csv_idx" ON "import_jobs" USING btree ("error_report_csv_id");
  CREATE INDEX "import_jobs_created_by_idx" ON "import_jobs" USING btree ("created_by_id");
  CREATE INDEX "import_jobs_updated_at_idx" ON "import_jobs" USING btree ("updated_at");
  CREATE INDEX "import_jobs_created_at_idx" ON "import_jobs" USING btree ("created_at");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_vehicle_makes_id_idx" ON "payload_locked_documents_rels" USING btree ("vehicle_makes_id");
  CREATE INDEX "payload_locked_documents_rels_vehicle_models_id_idx" ON "payload_locked_documents_rels" USING btree ("vehicle_models_id");
  CREATE INDEX "payload_locked_documents_rels_vehicles_id_idx" ON "payload_locked_documents_rels" USING btree ("vehicles_id");
  CREATE INDEX "payload_locked_documents_rels_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("categories_id");
  CREATE INDEX "payload_locked_documents_rels_brands_id_idx" ON "payload_locked_documents_rels" USING btree ("brands_id");
  CREATE INDEX "payload_locked_documents_rels_parts_id_idx" ON "payload_locked_documents_rels" USING btree ("parts_id");
  CREATE INDEX "payload_locked_documents_rels_part_number_aliases_id_idx" ON "payload_locked_documents_rels" USING btree ("part_number_aliases_id");
  CREATE INDEX "payload_locked_documents_rels_fitment_id_idx" ON "payload_locked_documents_rels" USING btree ("fitment_id");
  CREATE INDEX "payload_locked_documents_rels_customers_id_idx" ON "payload_locked_documents_rels" USING btree ("customers_id");
  CREATE INDEX "payload_locked_documents_rels_garage_vehicles_id_idx" ON "payload_locked_documents_rels" USING btree ("garage_vehicles_id");
  CREATE INDEX "payload_locked_documents_rels_addresses_id_idx" ON "payload_locked_documents_rels" USING btree ("addresses_id");
  CREATE INDEX "payload_locked_documents_rels_orders_id_idx" ON "payload_locked_documents_rels" USING btree ("orders_id");
  CREATE INDEX "payload_locked_documents_rels_payments_id_idx" ON "payload_locked_documents_rels" USING btree ("payments_id");
  CREATE INDEX "payload_locked_documents_rels_shipments_id_idx" ON "payload_locked_documents_rels" USING btree ("shipments_id");
  CREATE INDEX "payload_locked_documents_rels_return_requests_id_idx" ON "payload_locked_documents_rels" USING btree ("return_requests_id");
  CREATE INDEX "payload_locked_documents_rels_wholesale_accounts_id_idx" ON "payload_locked_documents_rels" USING btree ("wholesale_accounts_id");
  CREATE INDEX "payload_locked_documents_rels_price_tiers_id_idx" ON "payload_locked_documents_rels" USING btree ("price_tiers_id");
  CREATE INDEX "payload_locked_documents_rels_search_logs_id_idx" ON "payload_locked_documents_rels" USING btree ("search_logs_id");
  CREATE INDEX "payload_locked_documents_rels_part_requests_id_idx" ON "payload_locked_documents_rels" USING btree ("part_requests_id");
  CREATE INDEX "payload_locked_documents_rels_import_jobs_id_idx" ON "payload_locked_documents_rels" USING btree ("import_jobs_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "vehicle_makes" CASCADE;
  DROP TABLE "vehicle_models" CASCADE;
  DROP TABLE "vehicles" CASCADE;
  DROP TABLE "categories" CASCADE;
  DROP TABLE "brands" CASCADE;
  DROP TABLE "parts_photos" CASCADE;
  DROP TABLE "parts" CASCADE;
  DROP TABLE "part_number_aliases" CASCADE;
  DROP TABLE "fitment" CASCADE;
  DROP TABLE "customers" CASCADE;
  DROP TABLE "garage_vehicles" CASCADE;
  DROP TABLE "addresses" CASCADE;
  DROP TABLE "orders_items" CASCADE;
  DROP TABLE "orders" CASCADE;
  DROP TABLE "payments" CASCADE;
  DROP TABLE "shipments" CASCADE;
  DROP TABLE "return_requests" CASCADE;
  DROP TABLE "wholesale_accounts" CASCADE;
  DROP TABLE "price_tiers" CASCADE;
  DROP TABLE "search_logs" CASCADE;
  DROP TABLE "part_requests" CASCADE;
  DROP TABLE "import_jobs" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "settings" CASCADE;
  DROP TYPE "public"."enum_users_role";
  DROP TYPE "public"."enum_vehicles_fuel";
  DROP TYPE "public"."enum_parts_condition";
  DROP TYPE "public"."enum_parts_status";
  DROP TYPE "public"."enum_part_number_aliases_type";
  DROP TYPE "public"."enum_customers_type";
  DROP TYPE "public"."enum_orders_items_fit_status_at_order";
  DROP TYPE "public"."enum_orders_status";
  DROP TYPE "public"."enum_orders_payment_method";
  DROP TYPE "public"."enum_orders_payment_status";
  DROP TYPE "public"."enum_payments_method";
  DROP TYPE "public"."enum_payments_status";
  DROP TYPE "public"."enum_shipments_status";
  DROP TYPE "public"."enum_return_requests_status";
  DROP TYPE "public"."enum_wholesale_accounts_status";
  DROP TYPE "public"."enum_part_requests_status";
  DROP TYPE "public"."enum_import_jobs_file_type";
  DROP TYPE "public"."enum_import_jobs_status";`)
}
